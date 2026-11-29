/**
 * Everyday-language helpers for Spixi (no AI): tidy up how people actually type,
 * recognise small talk, and pull the tool name out of "does he know X?" questions.
 */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwhat'?s\b/g, 'what is'],
  [/\bwho'?s\b/g, 'who is'],
  [/\bwhere'?s\b/g, 'where is'],
  [/\bhow'?s\b/g, 'how is'],
  [/\bhe'?s\b/g, 'he is'],
  [/\bshe'?s\b/g, 'she is'],
  [/\bit'?s\b/g, 'it is'],
  [/\bcan'?t\b/g, 'cannot'],
  [/\bdon'?t\b/g, 'do not'],
  [/\bdoesn'?t\b/g, 'does not'],
  [/\bi'?m\b/g, 'i am'],
  [/\byou'?re\b/g, 'you are'],
  [/\bu\b/g, 'you'],
  [/\bur\b/g, 'your'],
  [/\br\b/g, 'are'],
  [/\bpl[sz]\b/g, 'please'],
  [/\bthx\b|\bty\b|\btnx\b/g, 'thanks'],
  [/\bwanna\b/g, 'want to'],
  [/\bgonna\b/g, 'going to'],
  [/\bexp\b/g, 'experience'],
  [/\bcv\b/g, 'resume'],
  [/\bpbi\b|\bpowerbi\b/g, 'power bi'],
];

/** Lower-case, expand common shorthand, drop emoji and repeated punctuation. */
export function normalize(text: string): string {
  let t = text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/([!?.])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  return t;
}

/** "Is he available?", "what about SQL", "can I hire him?" → true; "Priya Sharma", "me@x.com" → false */
export function looksLikeQuestion(raw: string): boolean {
  const t = normalize(raw);
  if (/\S+@\S+\.\S+/.test(t)) return false;
  return /\?\s*$/.test(t) || /^(what|how|why|who|whom|where|when|which|does|do|did|is|are|was|were|can|could|would|will|should|has|have|tell me|show me|explain)\b/.test(t);
}

export type SmallTalk ={ reply: string; chips?: 'default' | 'enquiry' | 'none'; kind?: 'yes' | 'no' };

/**
 * Casual messages that aren't questions about the portfolio.
 * `owner` is the portfolio owner's first name.
 */
export function smallTalk(raw: string, owner: string): SmallTalk | null {
  const t = normalize(raw).replace(/[.!?,]+$/g, '').trim();
  if (!t) return null;
  const words = t.split(' ');
  const short = words.length <= 6;
  const is = (re: RegExp) => re.test(t);

  if (is(/^(yes|yeah|yep|yup|sure|ok(ay)?|ofc|of course|please( do)?|go ahead|sounds good|alright)( please| thanks)?$/)) return { reply: '', kind: 'yes' };
  if (is(/^(no|nope|nah|no thanks|not now|maybe later|later)$/)) return { reply: '', kind: 'no' };

  if (short && is(/^(hi|hii+|hey+|hello+|helo|hola|namaste|yo|hiya|sup|good (morning|afternoon|evening))( (there|spixi|bot|buddy))?$/)) {
    return { reply: `Hi! I'm Spixi, ${owner}'s assistant. Ask me anything about ${owner}'s work, in your own words: experience, skills, projects or how to get in touch.`, chips: 'default' };
  }
  if (is(/^(test|testing|test test|checking|just checking|just testing|is this working|are you (there|working|alive|online)|anyone there|ping)$/)) {
    return { reply: `Yes, I'm here and working! Try asking something like "What does ${owner} do?", "Does ${owner} know SQL?" or "How can I contact ${owner}?"`, chips: 'default' };
  }
  if (short && is(/\b(how are you|how r you|how is it going|how are things|how do you do|what is up|wassup)\b/)) {
    return { reply: `I'm doing great, thanks for asking! I'm here to help you get to know ${owner}'s work. What would you like to know?`, chips: 'default' };
  }
  if (is(/^(thanks|thank you|thank u|many thanks|thanks a lot|cheers|appreciate it|great thanks|ok thanks|okay thanks)/)) {
    return { reply: `You're welcome! Anything else you'd like to know about ${owner}?`, chips: 'default' };
  }
  if (short && is(/^(bye|goodbye|see you|see ya|cya|good night|take care|that is all|that is it|done)$/)) {
    return { reply: `Thanks for stopping by! If you'd like to talk to ${owner}, leave a message any time.`, chips: 'enquiry' };
  }
  if (is(/\b(who|what) (are|r) you\b|\bare you (a )?(bot|robot|ai|human|real|person|chatgpt|gpt)\b|\byour name\b|\bintroduce yourself\b/) && !is(/\b(he|his|shafel)\b/)) {
    return {
      reply: `I'm Spixi, a small pixel-art assistant ${owner} built for this portfolio. I'm not a person: I answer from what ${owner} has written about their work, so I'm still learning and won't know everything. For anything important, ${owner} can reply to you directly.`,
      chips: 'default',
    };
  }
  if (is(/\b(who (made|built|created|designed) you|who is your (creator|maker|owner))\b/)) {
    return { reply: `${owner} built me, as part of this portfolio, to show what AI-assisted tools can look like next to dashboards.`, chips: 'default' };
  }
  if (is(/^(help|menu|options|what can you do|what can i ask|what should i ask|how does this work|commands)$/) || is(/\bwhat can (you|i) (do|ask)\b/)) {
    return {
      reply: `I can tell you about ${owner}'s work experience and day-to-day work, projects, skills ("Does ${owner} know DAX?"), certifications, education and location, explain tech words in plain English ("What is Power BI?"), or pass a message to ${owner}.`,
      chips: 'default',
    };
  }
  if (short && is(/^(ok|okay|k|cool|nice|great|awesome|wow|interesting|got it|i see|alright|fine|good|perfect|amazing|neat)$/)) {
    return { reply: 'Glad that helps! What else would you like to know?', chips: 'default' };
  }
  if (is(/\b(nice|great|cool|beautiful|awesome|love|lovely|amazing) (site|website|portfolio|page|design|work|bot|chatbot)\b|\byou are (cute|cool|nice|great|awesome)\b/)) {
    return { reply: `Thank you! I'll pass that on to ${owner}. Want to see the projects behind it?`, chips: 'default' };
  }
  if (is(/^(haha+|lol+|lmao|hehe+|:\)|:d)$/)) return { reply: 'Ha! 😄 Anything you want to know about the portfolio?', chips: 'default' };
  if (is(/^(what|huh|hmm+|eh|\?+|sorry|i do not understand|confused|what do you mean)$/)) {
    return { reply: `Sorry, let me be clearer. You can ask in your own words, for example "What does ${owner} do day to day?" or "Has ${owner} worked with Power BI Service?", or tap a button below.`, chips: 'default' };
  }
  if (is(/\b(joke|funny)\b/)) {
    return { reply: "Why did the dashboard go to therapy? It had too many unresolved issues… in its filters. 😄 Want to see the real dashboards?", chips: 'default' };
  }
  if (is(/\b(stupid|dumb|useless|idiot|shut up|hate you|you suck)\b/)) {
    return { reply: `Sorry I didn't get that right. I'm still learning! Try rephrasing, or leave a message and ${owner} will answer personally.`, chips: 'enquiry' };
  }
  return null;
}

/**
 * "Does he know SQL?", "Can she use Tableau", "any experience with Python?", "is he good at DAX"
 * → the tool or topic asked about, or null if the message isn't that kind of question.
 */
export function skillQuestion(raw: string): string | null {
  const t = normalize(raw).replace(/[?!.]+$/g, '').trim();
  const m =
    t.match(/\b(?:know|knows|use|uses|used|work(?:s|ed|ing)? (?:with|on|in)|experience (?:with|in|on|using)|familiar with|good (?:at|with|in)|skilled (?:at|in|with)|proficient (?:in|with|at)|expert (?:in|at|with)|worked with|any experience (?:with|in|on))\s+(.{2,40})$/) ??
    t.match(/^(?:what about|and|how about)\s+(.{2,40})$/);
  if (!m) return null;
  let topic = m[1]!
    .replace(/\b(at all|too|as well|also|before|much|well|tools?|skills?|experience|projects?)\b/g, ' ')
    .replace(/^(the|a|an|his|her|their|your|my|about)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!topic || topic.split(' ').length > 4 || /^(it|that|this|them|him|her|his|you|me|anything|something|everything|more|what|how|why|where|when|who)\b/.test(topic)) return null;
  return topic;
}

/** Compare skill names loosely: "row level security" ≈ "Row-Level Security (RLS)", "rls" ≈ "(RLS)". */
export function skillMatches(asked: string, skill: string): boolean {
  const a = asked.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
  const s = skill.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
  if (!a || !s) return false;
  if (a === s) return true;
  const abbrev = skill.match(/\(([^)]+)\)/)?.[1]?.toLowerCase();
  if (abbrev && a === abbrev) return true;
  const plain = s.replace(/\s*\b(desktop|service)\b/, '').trim();
  if (a === plain) return true;
  return a.length >= 3 && (` ${s} `.includes(` ${a} `) || (s.length >= 3 && ` ${a} `.includes(` ${s} `)));
}
