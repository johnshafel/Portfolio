import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Company, Content, Project, Route, SpixiTerm } from '../types';
import { findTerm, matchFaq, mentions, shortMeaning, suggestFaq, termsIn, withoutPlaceholders } from './knowledge';
import { looksLikeQuestion, normalize, skillMatches, skillQuestion, smallTalk } from './understand';
import { formatDate } from '../lib/hooks';

/**
 * Spixi: intent router + enquiry state machine.
 * Answers come, in order, from: the owner's written FAQ and glossary (content/spixi/),
 * the portfolio content itself, and finally the AI fallback (api/chat.php) when it's switched on.
 * Replies are written for non-technical visitors first: tool names get a short plain-English meaning.
 */

export type Enquiry = { name: string; email: string; company: string; need: string; details: string };
export type Msg = { id: number; from: 'bot' | 'user'; text: string; kind?: 'summary' | 'error' };
type Step = 'idle' | 'name' | 'email' | 'company' | 'need' | 'details' | 'confirm' | 'sending' | 'done';

const DEFAULT_CHIPS = ['Show work experience', 'Skills', 'AI tools', 'Hobbies', 'Start an enquiry'];
const DEFAULT_NEEDS = ['BI dashboard build', 'AI-assisted tool or agent', 'Full-time role', 'Something else'];
const ENQUIRY_RE = /\b(hire|hiring|enquir|inquir|contact|quote|price|pricing|consult|work together|collaborat|freelance)/i;
const EMAIL_RE = /\S+@\S+\.\S+/;
const EXPLAIN_CHIP = 'What do these mean?';
const EXPLAIN_RE = /^(what do (these|those|they) mean\??|explain (that|these|it)( simply| in simple words)?|in simple words\??|i don'?t understand)$/i;

type Opts = {
  content: Content | null;
  navigate: (r: Route) => void;
  /** called when Spixi changes the page (phone sheet auto-closes) */
  onNavigate?: () => void;
};

let idSeq = 1;

export function useChatEngine({ content, navigate, onNavigate }: Opts) {
  const ownerName = (content?.profile.name || '').split(/\s+/)[0] || 'the owner';
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chips, setChips] = useState<string[]>(DEFAULT_CHIPS);
  const [typing, setTyping] = useState(false);
  const [talking, setTalking] = useState(false);
  const [step, setStep] = useState<Step>('idle');
  const [enquiry, setEnquiry] = useState<Enquiry>({ name: '', email: '', company: '', need: '', details: '' });
  const [lastBotAt, setLastBotAt] = useState(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const lastTerms = useRef<SpixiTerm[]>([]);
  const aiOff = useRef(false);
  /** set when Spixi has just offered to pass a question on, so a plain "yes" starts the enquiry */
  const offeredEnquiry = useRef(false);
  const faq = content?.spixi?.faq ?? [];
  const glossary = content?.spixi?.glossary ?? [];
  const talkTimer = useRef<number>();

  const go = useCallback(
    (r: Route) => {
      navigate(r);
      onNavigate?.();
    },
    [navigate, onNavigate],
  );

  /** Queue a bot reply with a typing delay. */
  const say = useCallback((text: string, opts: { chips?: string[]; kind?: Msg['kind']; then?: () => void } = {}) => {
    queue.current = queue.current.then(
      () =>
        new Promise<void>((resolve) => {
          setTyping(true);
          setTalking(true);
          window.clearTimeout(talkTimer.current);
          const delay = Math.min(1100, 380 + text.length * 6);
          window.setTimeout(() => {
            setTyping(false);
            setMessages((m) => [...m, { id: idSeq++, from: 'bot', text, kind: opts.kind }]);
            if (opts.chips) setChips(opts.chips);
            setLastBotAt(Date.now());
            talkTimer.current = window.setTimeout(() => setTalking(false), 1300);
            opts.then?.();
            resolve();
          }, delay);
        }),
    );
  }, []);

  /** Reply, and offer "What do these mean?" when the reply names tools a non-technical reader may not know. */
  const sayPlain = (text: string, chips: string[] = DEFAULT_CHIPS) => {
    const terms = termsIn(text, glossary).filter((g) => !['Dashboard', 'Solutions Engineer'].includes(g.term));
    lastTerms.current = terms;
    say(text, { chips: terms.length ? [EXPLAIN_CHIP, ...chips.filter((c) => c !== EXPLAIN_CHIP)].slice(0, 5) : chips });
  };

  /** "Power BI (a Microsoft tool for building interactive dashboards)" when the glossary knows the word. */
  const withMeaning = (name: string) => {
    const g = findTerm(name, glossary);
    return g ? `${name} (${lowerFirst(shortMeaning(g.meaning))})` : name;
  };

  /** FAQ "open:" targets → navigation */
  const openTarget = (open: string) => {
    const [kind, rest = ''] = open.split(':').map((x) => x.trim());
    if (kind === 'company' && content?.companies.some((c) => c.id === rest)) go({ view: 'company', companyId: rest });
    else if (kind === 'project') {
      const [cid, pid] = rest.split('/');
      if (cid && pid) go({ view: 'company', companyId: cid, projectId: pid });
    } else if (kind === 'ai') go({ view: 'ai' });
    else if (kind === 'hobbies') go({ view: 'hobbies' });
    else if (kind === 'overview') go({ view: 'overview' });
  };

  // Opening line
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !content) return;
    opened.current = true;
    say(`Hey! I'm Spixi, ${ownerName}'s assistant. Ask me anything about ${ownerName}'s work, skills or projects, in your own words. I'll keep it simple, and I can pass a message on to ${ownerName} too.`, {
      chips: DEFAULT_CHIPS,
    });
  }, [content, ownerName, say]);

  const allProjects = useMemo(
    () => (content?.companies ?? []).flatMap((c) => c.projects.map((p) => ({ c, p }))),
    [content],
  );
  const coreSkills = useMemo(() => {
    const count = new Map<string, number>();
    content?.companies.forEach((c) => [...c.skills, ...c.projects.flatMap((p) => p.skillsUsed)].forEach((s) => count.set(s, (count.get(s) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  }, [content]);

  const knownSkills = useMemo(() => {
    const out: { name: string; group: string; where: string[] }[] = [];
    const add = (name: string, group: string, where?: string) => {
      const hit = out.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (hit) {
        if (where && !hit.where.includes(where)) hit.where.push(where);
        if (!hit.group && group) hit.group = group;
      } else out.push({ name, group, where: where ? [where] : [] });
    };
    content?.profile.skillGroups?.forEach((g) => g.items.forEach((i) => add(i, g.name)));
    content?.companies.forEach((c) => {
      c.skills.forEach((x) => add(x, '', c.name));
      c.projects.forEach((p) => p.skillsUsed.forEach((x) => add(x, '', c.name)));
    });
    content?.profile.certifications?.forEach((c) => add(c.name, 'Certification'));
    return out;
  }, [content]);

  const companyChips = (c: Company) => [
    ...c.projects.slice(0, 2).map((p) => `Tell me about ${p.name}`),
    'Start an enquiry',
    'Show work experience',
  ];

  const findCompany = (t: string): Company | undefined =>
    content?.companies.find((c) => {
      const n = c.name.toLowerCase();
      const first = n.split(/[\s(]/)[0] ?? '';
      return t.includes(n) || t.includes(c.id.replace(/-/g, ' ')) || (first.length >= 4 && new RegExp(`\\b${escapeRe(first)}\\b`).test(t));
    });
  const findProject = (t: string): { c: Company; p: Project } | undefined =>
    allProjects.find(({ p }) => t.includes(p.name.toLowerCase())) ??
    allProjects.find(({ p }) => {
      const words = p.name.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
      return words.length > 0 && words.filter((w) => t.includes(w)).length >= Math.min(2, words.length);
    });

  /* ───── enquiry flow ───── */
  const startEnquiry = useCallback(() => {
    setStep('name');
    setEnquiry({ name: '', email: '', company: '', need: '', details: '' });
    say("Great — let's get it started. What's your name?", { chips: ['Cancel'] });
  }, [ownerName, say]);

  const summaryText = (e: Enquiry) => JSON.stringify(e);

  const handleEnquiry = (text: string): boolean => {
    const t = text.trim();
    if (step === 'idle' || step === 'done' || step === 'sending') return false;
    if (/^(cancel|stop|never ?mind)$/i.test(t)) {
      setStep('idle');
      say('No problem — enquiry cancelled. Anything else?', { chips: DEFAULT_CHIPS });
      return true;
    }
    // A question typed mid-form (instead of a name/email/company) pauses the enquiry and gets answered
    if ((step === 'name' || step === 'email' || step === 'company') && looksLikeQuestion(t)) {
      setStep('idle');
      say("Let me answer that first. (I've paused the enquiry; tap \"Start an enquiry\" whenever you're ready.)");
      return false;
    }
    switch (step) {
      case 'name':
        setEnquiry((e) => ({ ...e, name: t.slice(0, 100) }));
        setStep('email');
        say(`Thanks, ${t.split(' ')[0]}! What email should ${ownerName} reply to?`, { chips: ['Cancel'] });
        return true;
      case 'email': {
        const m = t.match(EMAIL_RE);
        if (!m) {
          say("Hmm, that doesn't look like an email address. Try again?", { chips: ['Cancel'] });
          return true;
        }
        setEnquiry((e) => ({ ...e, email: m[0] }));
        setStep('company');
        say('Which company are you with? (Type "skip" if it is personal.)', { chips: ['skip', 'Cancel'] });
        return true;
      }
      case 'company':
        setEnquiry((e) => ({ ...e, company: /^skip/i.test(t) ? 'Personal' : t.slice(0, 150) }));
        setStep('need');
        say('What do you need help with?', { chips: [...(content?.profile.enquiryNeeds?.length ? content.profile.enquiryNeeds : DEFAULT_NEEDS), 'Cancel'] });
        return true;
      case 'need':
        setEnquiry((e) => ({ ...e, need: t.slice(0, 100) }));
        setStep('details');
        say('Anything else — timeline, budget or links?', { chips: ["No, that's all"] });
        return true;
      case 'details': {
        const details = /^no,? that'?s all$/i.test(t) ? '' : t.slice(0, 4000);
        const next = { ...enquiry, details };
        setEnquiry(next);
        say(summaryText(next), { kind: 'summary', chips: [] });
        say('Here is what I will send. Look right?', { chips: ['Send enquiry', 'Start over'] });
        setStep('confirm');
        return true;
      }
      case 'confirm':
        if (/^send/i.test(t)) void submitEnquiry();
        else if (/^start over/i.test(t)) startEnquiry();
        else say('Tap Send enquiry to send it, or Start over to change something.', { chips: ['Send enquiry', 'Start over'] });
        return true;
    }
    return false;
  };

  const submitEnquiry = async () => {
    setStep('sending');
    try {
      const r = await fetch('/api/enquiry.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...enquiry, website: '' }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error || 'Something went wrong sending that.');
      setStep('done');
      say(`Sent! ${ownerName} will reply to ${enquiry.email} within [X] business days. Anything else?`, { chips: DEFAULT_CHIPS });
    } catch (e) {
      setStep('confirm');
      const fallback = content?.profile.email ? ` You can also email ${content.profile.email}.` : '';
      say(`${(e as Error).message}${fallback}`, { kind: 'error', chips: ['Send enquiry', 'Start over'] });
    }
  };

  /* ───── intent router (priority order from spec §7.4) ───── */
  const route = (raw: string) => {
    const t = normalize(raw);
    if (!content) return say('Give me a second — still loading the portfolio.');
    const wasOffered = offeredEnquiry.current;
    offeredEnquiry.current = false;

    if (/^start an enquiry$/i.test(raw)) return startEnquiry();
    if (ENQUIRY_RE.test(t)) {
      // "I want to hire him" → straight to the form; "Is he available for freelance?" → answer, then offer
      if (!looksLikeQuestion(raw)) return startEnquiry();
      const qaHire = matchFaq(raw, faq);
      if (qaHire && qaHire.score >= 0.75) {
        answerFaq(qaHire.entry);
        if (qaHire.entry.open !== 'enquiry') say('Want me to start an enquiry so you can tell Shafel more?'.replace('Shafel', ownerName), { chips: ['Start an enquiry', 'Show work experience'] });
        offeredEnquiry.current = true;
        return;
      }
      offeredEnquiry.current = true;
      const avail = content.profile.availability;
      return say(
        `${avail ? `${avail}.` : `${ownerName} is happy to hear about roles and projects.`} Want me to start an enquiry? I'll ask a few quick questions and pass it straight to ${ownerName}.`,
        { chips: ['Start an enquiry', 'Show work experience', 'Skills'] },
      );
    }

    // "What do these mean?" → explain the tool names from the last reply
    if (raw === EXPLAIN_CHIP || EXPLAIN_RE.test(raw.trim())) {
      const terms = lastTerms.current;
      lastTerms.current = [];
      if (!terms.length) return say('Ask me about any word you saw, for example "What is Power BI?", and I\'ll explain it simply.', { chips: DEFAULT_CHIPS });
      return say(terms.slice(0, 5).map((g) => `• ${g.term}: ${g.meaning}`).join('\n\n'), { chips: DEFAULT_CHIPS });
    }

    // Quick-reply buttons go straight to their page; only typed questions use the written answers
    const isChip = DEFAULT_CHIPS.includes(raw) || /^(show|tell me about) /i.test(raw) || raw === 'Which tool fits my project?';

    // Small talk: greetings, thanks, "test", "who are you", "yes" after an offer…
    const chat = isChip ? null : smallTalk(raw, ownerName);
    if (chat?.kind === 'yes') {
      if (wasOffered) return startEnquiry();
      return say('Great! What would you like to know?', { chips: DEFAULT_CHIPS });
    }
    if (chat?.kind === 'no') return say(`No problem. Is there anything else about ${ownerName}'s work I can help with?`, { chips: DEFAULT_CHIPS });
    if (chat) {
      if (chat.chips === 'enquiry') offeredEnquiry.current = true;
      return say(chat.reply, { chips: chat.chips === 'enquiry' ? ['Start an enquiry', ...DEFAULT_CHIPS.slice(0, 3)] : DEFAULT_CHIPS });
    }

    // "What is DAX?" → plain-English meaning from the glossary
    const term = isChip ? null : findTerm(raw, glossary);
    if (term) {
      lastTerms.current = [];
      return say(`${term.term}: ${term.meaning}`, { chips: ['Skills', 'Show work experience', 'Start an enquiry'] });
    }

    // "Does he know SQL?" → yes, from the skills list (a "no" waits until the written answers had a chance)
    const askedSkill = isChip ? null : skillQuestion(raw);
    const skillHits = askedSkill && askedSkill.toLowerCase() !== ownerName.toLowerCase() ? knownSkills.filter((k) => skillMatches(askedSkill, k.name)) : [];
    if (skillHits.length) {
      // Prefer the exact name; combine where it was used across all matching entries
      const exact = skillHits.find((k) => k.name.toLowerCase() === askedSkill!.toLowerCase()) ?? skillHits[0]!;
      const where = [...new Set(skillHits.flatMap((k) => k.where))];
      const group = exact.group || skillHits.find((k) => k.group && k.group !== 'Certification')?.group || '';
      return answerSkill({ ...exact, where, group: exact.group === 'Certification' ? 'Certification' : group });
    }

    // The owner's written answers win when they clearly match
    const qa = isChip ? null : matchFaq(raw, faq);
    if (qa && qa.score >= 0.75) return answerFaq(qa.entry);

    if (askedSkill && askedSkill.toLowerCase() !== ownerName.toLowerCase() && !findCompany(t)) {
      const meaning = findTerm(askedSkill, glossary);
      offeredEnquiry.current = true;
      return say(
        `${cap(askedSkill)} isn't on ${ownerName}'s skills list on this site${meaning ? ` (it's ${lowerFirst(shortMeaning(meaning.meaning))})` : ''}. ${ownerName} may still have used it, so want me to pass the question on?`,
        { chips: ['Start an enquiry', 'Skills', 'Show work experience'] },
      );
    }

    // Profile facts straight from the content (stay correct when profile.md changes)
    const p = content.profile;
    if (!isChip && p.certifications.length && mentions(t, 'certification')) {
      go({ view: 'overview' });
      return sayPlain(
        `${ownerName}'s certifications:\n${p.certifications.map((c) => `• ${c.name}${c.issuer ? `, ${c.issuer}` : ''}${c.date ? ` (${c.date})` : ''}`).join('\n')}`,
      );
    }
    if (!isChip && p.education && mentions(t, 'education')) return sayPlain(`${ownerName} studied ${p.education}.`);
    if (!isChip && p.basedIn && (mentions(t, 'based') || /\bwhere (is|does) (he|she|they|shafel)\b/.test(t)) && !/\bwork/.test(t)) return sayPlain(`${ownerName} is based in ${p.basedIn}.`);
    if (!isChip && p.cvUrl && mentions(t, 'resume')) {
      return say(`You can download ${ownerName}'s resume with the "Download Resume" button at the top of the page (or in the menu on a phone).`, { chips: DEFAULT_CHIPS });
    }
    if (!isChip && /\b(current(ly)?|now|today|present)\b/.test(t) && /\b(role|job|work|working|doing|company|position)\b/.test(t) && p.currentRole) {
      const cur = content.companies.find((c) => c.end === 'Present');
      if (cur) go({ view: 'company', companyId: cur.id });
      return sayPlain(`Right now ${ownerName} is ${p.currentRole}.${p.focus ? ` Focus: ${p.focus}.` : ''}`);
    }

    const proj = /tell me about|what is|what's|explain|more about/.test(t) ? findProject(t) : undefined;
    const company = findCompany(t);
    if (company && !proj) {
      go({ view: 'company', companyId: company.id });
      const dates = [formatDate(company.start), formatDate(company.end)].filter(Boolean).join(' – ');
      const duties = company.responsibilities.slice(0, 3).map((r) => `• ${r}`).join('\n');
      const n = company.projects.length;
      return sayPlain(
        [
          `${company.name}${company.role && !company.role.startsWith('[') ? `: ${ownerName} ${company.end === 'Present' ? 'works' : 'worked'} there as ${company.role}` : `: ${ownerName} ${company.end === 'Present' ? 'works' : 'worked'} there`}${dates ? ` (${dates})` : ''}.`,
          company.about,
          duties && `Day to day:\n${duties}`,
          n ? `There ${n === 1 ? 'is 1 project' : `are ${n} projects`} on this page. Pick one, or ask me about it.` : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        companyChips(company),
      );
    }

    if (proj || /tell me about/.test(t)) {
      const hit = proj ?? findProject(t);
      if (hit) {
        go({ view: 'company', companyId: hit.c.id, projectId: hit.p.id });
        const bits = [
          `${hit.p.name} (${hit.c.name}${hit.p.year ? `, ${hit.p.year}` : ''}).`,
          hit.p.oneLiner,
          hit.p.problem && `The problem: ${firstSentence(hit.p.problem)}`,
          hit.p.built && `What ${ownerName} did: ${firstSentence(hit.p.built)}`,
          hit.p.skillsUsed.length ? `Tools used: ${hit.p.skillsUsed.join(', ')}.` : '',
        ].filter((b): b is string => !!b && !/^\[/.test(b.replace(/^[^:]+:\s*/, '')));
        return sayPlain(bits.join('\n\n'), ['Start an enquiry', `Show ${hit.c.name}`, 'Show work experience']);
      }
    }

    if (/which tool|what tool|best tool|recommend/.test(t)) {
      go({ view: 'ai' });
      const tools = content.aiTools.slice(0, 3).map((x) => `${x.name} (${x.category})`).join(', ');
      return say(
        `It depends on the job! Day to day ${ownerName} reaches for ${tools || 'a handful of tools'}. Tell me what you're trying to do — or start an enquiry and get a proper recommendation.`,
        { chips: ['Start an enquiry', 'Show work experience'] },
      );
    }

    if (/\b(ai|tool|tools|agent|agents|automat|llm|gpt|claude)\b/.test(t)) {
      go({ view: 'ai' });
      return say(`Here are the AI tools ${ownerName} uses — ${content.aiTools.length} of them, with how each one fits in.`, {
        chips: ['Which tool fits my project?', 'Start an enquiry', 'Hobbies'],
      });
    }

    if (/hobb|game|anime|playground|fun|free time/.test(t)) {
      go({ view: 'hobbies' });
      const labels = content.hobbies.map((h) => h.label.replace(/^[A-Z][a-z]/, (m) => m.toLowerCase()));
      return say(`Here are my hobbies — they branch into ${listJoin(labels)}. Tap a leaf — or hit Shuffle.`, { chips: ['Show work experience', 'Skills', 'AI tools'] });
    }

    if (/skill|stack|tech|tools? (do|does)|good at|expert|strength/.test(t)) {
      const groups = content.profile.skillGroups;
      if (groups.length) {
        go({ view: 'overview' });
        const lines = groups.map((g) => `• ${g.name}: ${g.items.slice(0, 6).join(', ')}`).join('\n');
        return sayPlain(
          `${ownerName}'s skills, grouped (the full list is on the Overview page):\n${lines}\n\nAsk me about any one, e.g. "Does ${ownerName} know DAX?"`,
          [EXPLAIN_CHIP, ...content.companies.slice(0, 2).map((c) => `Show ${c.name}`), 'Start an enquiry'],
        );
      }
      const top = coreSkills.slice(0, 6);
      const lines = top.map((sk) => `• ${withMeaning(sk)}`).join('\n');
      lastTerms.current = [];
      return say(`${ownerName}'s main skills, in plain words:\n${lines}\n\nEach company page shows which skills were used there.`, {
        chips: [...content.companies.slice(0, 3).map((c) => `Show ${c.name}`), 'Start an enquiry'],
      });
    }

    if (/project|work|portfolio|compan|experience|career|background|previous|before|employ|show/.test(t)) {
      const first = content.companies[0];
      if (first) {
        go({ view: 'company', companyId: first.id });
        const lines = content.companies
          .map((c) => {
            const dates = [formatDate(c.start), formatDate(c.end)].filter(Boolean).join(' – ');
            return `• ${c.name}${c.role && !c.role.startsWith('[') ? `: ${c.role}` : ''}${dates ? ` (${dates})` : ''}`;
          })
          .join('\n');
        return sayPlain(
          `${ownerName}'s work experience (${content.stats.yearsExperience}+ years):\n${lines}\n\nI've opened ${first.name}. Tap another company, or ask me about any of them.`,
          [...content.companies.map((c) => `Show ${c.name}`).slice(0, 3), 'Start an enquiry'],
        );
      }
    }

    if (/^(hi|hey|hello|yo|hiya)\b/.test(t)) return say(`Hi there! Ask me anything about ${ownerName}'s work, or tap one of these:`, { chips: DEFAULT_CHIPS });

    if (qa && qa.score >= 0.5) return answerFaq(qa.entry);

    return askAI(raw);
  };

  const answerSkill = (k: { name: string; group: string; where: string[] }) => {
    const meaning = findTerm(k.name, glossary);
    const plain = meaning ? ` (${lowerFirst(shortMeaning(meaning.meaning))})` : '';
    if (k.group === 'Certification') {
      const c = content?.profile.certifications.find((x) => x.name === k.name);
      return sayPlain(`Yes: ${ownerName} holds the ${k.name} certification${c?.issuer ? ` from ${c.issuer}` : ''}${c?.date ? ` (${c.date})` : ''}.`);
    }
    const where = k.where.length ? ` ${ownerName} has used it at ${listJoin(k.where)}.` : '';
    const group = k.group ? ` It's part of ${ownerName}'s ${k.group} skills.` : '';
    return sayPlain(`Yes, ${k.name}${plain} is one of ${ownerName}'s skills.${group}${where}`, ['Skills', 'Show work experience', 'Start an enquiry']);
  };

  const answerFaq = (entry: { answer: string; open: string }) => {
    const answer = withoutPlaceholders(entry.answer);
    if (!answer) {
      offeredEnquiry.current = true;
      return say(`That's one ${ownerName} hasn't added to the site yet. Want me to pass your question on?`, { chips: ['Start an enquiry', ...DEFAULT_CHIPS.slice(0, 3)] });
    }
    if (entry.open === 'enquiry') {
      offeredEnquiry.current = true;
      return sayPlain(answer, ['Start an enquiry', 'Show work experience']);
    }
    if (entry.open) openTarget(entry.open);
    sayPlain(answer);
  };

  const scriptedFallback = (text = '') => {
    offeredEnquiry.current = true;
    const ideas = suggestFaq(text, faq, 3).map((e) => e.q);
    if (ideas.length) {
      return say(`I'm not completely sure what you mean. Did you want to know one of these? Or I can pass your question to ${ownerName}.`, {
        chips: [...ideas, 'Start an enquiry'],
      });
    }
    return say(
      `I don't have an answer for that yet. I'm still learning! I can tell you about ${ownerName}'s work experience, skills, projects, certifications or hobbies, explain tech words simply, or pass your question to ${ownerName}.`,
      { chips: [...DEFAULT_CHIPS.slice(0, 4), 'Start an enquiry'] },
    );
  };

  /** AI fallback via api/chat.php. Switched off (or failing) → the scripted fallback. */
  const askAI = (text: string) => {
    if (aiOff.current) return scriptedFallback(text);
    const history = messages
      .filter((m) => !m.kind)
      .slice(-8)
      .map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', text: m.text }));
    queue.current = queue.current.then(async () => {
      setTyping(true);
      setTalking(true);
      try {
        const r = await fetch('/api/chat.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history }),
        });
        const j = (await r.json().catch(() => ({}))) as AIReply;
        setTyping(false);
        if (!j.ok || !j.reply) {
          if (j.error === 'ai_off') aiOff.current = true;
          if (j.error && j.error !== 'ai_off') say(j.error, { chips: DEFAULT_CHIPS });
          else scriptedFallback(text);
          return;
        }
        applyAction(j.action);
        if (j.action?.type === 'start_enquiry') say(j.reply, { chips: ['Start an enquiry', 'Show work experience'] });
        else sayPlain(j.reply);
      } catch {
        setTyping(false);
        scriptedFallback(text);
      }
    });
  };

  const applyAction = (a: AIReply['action']) => {
    if (!a || !content) return;
    if (a.type === 'open_company' && content.companies.some((c) => c.id === a.companyId)) go({ view: 'company', companyId: a.companyId });
    else if (a.type === 'open_project') {
      const c = content.companies.find((x) => x.id === a.companyId);
      if (c?.projects.some((p) => p.id === a.projectId)) go({ view: 'company', companyId: c.id, projectId: a.projectId });
    } else if (a.type === 'open_view' && (a.view === 'ai' || a.view === 'hobbies' || a.view === 'overview')) go({ view: a.view });
  };

  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setMessages((m) => [...m, { id: idSeq++, from: 'user', text: t }]);
    if (step === 'confirm' && /^(send enquiry|start over)$/i.test(t)) {
      if (/^send/i.test(t)) void submitEnquiry();
      else startEnquiry();
      return;
    }
    if (handleEnquiry(t)) return;
    route(t);
  };

  const askAbout = (p: Project) => send(`Tell me about ${p.name}`);

  return { messages, chips, typing, talking, step, enquiry, lastBotAt, send, startEnquiry, askAbout, submitEnquiry, restart: startEnquiry };
}

export type ChatEngine = ReturnType<typeof useChatEngine>;

type AIReply = {
  ok?: boolean;
  reply?: string;
  error?: string;
  action?: { type: 'none' | 'open_company' | 'open_project' | 'open_view' | 'start_enquiry'; companyId: string; projectId: string; view: string };
};

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const lowerFirst = (s: string) => (/^[A-Z](?![A-Z])/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const firstSentence = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim();
const listJoin = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
