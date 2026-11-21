/**
 * "Drop a PDF, get a project" — turns a case-study PDF into a draft project.md.
 * Runs in the owner's browser on /api/health.php. No AI and no server libraries:
 * the PDF is read with Mozilla pdf.js and its headings are mapped to the project fields.
 *
 *   const lines = await PdfDraft.extract('/content/…/docs/case-study.pdf');
 *   const markdown = PdfDraft.toProject(lines, { fileName: 'case-study.pdf' });
 */
(function () {
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS + 'pdf.min.js';
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = () => reject(new Error('Could not load the PDF reader (check your internet connection).'));
      document.head.appendChild(s);
    });
  }

  /** PDF → [{text, size, page}] one entry per visual line */
  async function extract(url) {
    const pdfjs = await loadPdfJs();
    const doc = await pdfjs.getDocument({ url }).promise;
    const lines = [];
    for (let p = 1; p <= Math.min(doc.numPages, 20); p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      let cur = null;
      for (const it of tc.items) {
        if (!('str' in it)) continue;
        const y = Math.round(it.transform[5]);
        const size = Math.round(Math.abs(it.transform[0]) || it.height || 0);
        if (!cur || Math.abs(cur.y - y) > 2) {
          if (cur && cur.text.trim()) lines.push(cur);
          cur = { text: '', size: 0, page: p, y };
        }
        cur.text += it.str;
        cur.size = Math.max(cur.size, size);
        if (it.hasEOL) {
          if (cur.text.trim()) lines.push(cur);
          cur = null;
        }
      }
      if (cur && cur.text.trim()) lines.push(cur);
    }
    return lines.map((l) => ({ text: l.text.replace(/\s+/g, ' ').trim(), size: l.size, page: l.page })).filter((l) => l.text);
  }

  const SECTIONS = [
    ['problem', /^(the\s+)?(problem|challenge|challenges|background|context|the brief|brief|situation|objective|goal)s?\b/i],
    ['built', /^(what\s+(i|we)\s+(built|did|made|delivered)|solution|the solution|approach|my role|role|implementation|what i built|work done|deliverables?)\b/i],
    ['result', /^(the\s+)?(result|results|outcome|outcomes|impact|benefits?|value delivered)\b/i],
    ['skills', /^(skills|skills used|tools|tools used|tech|technologies|tech stack|stack)\b/i],
    ['links', /^(links?|live demo|demo)\b/i],
  ];
  const FIELDS = [
    ['name', /^(project\s*name|project\s*title|project|title)\s*[:\-–]\s*(.+)$/i],
    ['type', /^(project\s*type|type|category)\s*[:\-–]\s*(.+)$/i],
    ['year', /^(year|date|when)\s*[:\-–]\s*(.+)$/i],
    ['oneLiner', /^(one[\s-]?liner|summary|overview|tl;?dr|in short)\s*[:\-–]\s*(.*)$/i],
    ['company', /^(company|client|organi[sz]ation)\s*[:\-–]\s*(.+)$/i],
  ];
  const KNOWN_SKILLS = ['Power BI Desktop', 'Power BI Service', 'Power BI', 'Power Query', 'DAX', 'SQL', 'Excel', 'Apache Superset', 'Superset',
    'Power Platform', 'Power Apps', 'Power Automate', 'Row-level security', 'RLS', 'Data modeling', 'Data modelling', 'Star schema', 'Python',
    'Figma', 'Adobe XD', 'Wireframing', 'Prototyping', 'User research', 'Salesforce', 'Tableau', 'Looker'];

  const isHeading = (text) => text.split(/\s+/).length <= 6 && !/[.!?]$/.test(text);
  const sentence = (s) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim();
  const clean = (s) => s.replace(/"/g, "'").replace(/\s+/g, ' ').trim();
  const quote = (s) => (/[:#\[\]{},&*!|>'%@`]/.test(s) || /^[-?]/.test(s) ? `"${clean(s)}"` : clean(s));
  const titleFromFile = (f) => f.replace(/\.pdf$/i, '').replace(/^\d+[-_ ]/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  /** lines → project.md text (front matter + the three sections) */
  function toProject(lines, opts = {}) {
    const f = { name: '', type: '', year: '', oneLiner: '', company: '' };
    const sec = { problem: [], built: [], result: [], skills: [], links: [], intro: [] };
    let current = 'intro';
    let pendingField = null; // a label with its text on the next line(s), e.g. "Summary:" ⏎ text

    for (const { text } of lines) {
      const field = FIELDS.find(([, re]) => re.test(text));
      if (field) {
        const value = text.match(field[1])[2].trim();
        if (value) f[field[0]] = f[field[0]] || value;
        else pendingField = field[0];
        continue;
      }
      if (pendingField) {
        f[pendingField] = text;
        pendingField = null;
        continue;
      }
      const s = SECTIONS.find(([, re]) => re.test(text));
      if (s && (isHeading(text) || /^[^:]{2,40}:\s/.test(text))) {
        current = s[0];
        const rest = text.replace(s[1], '').replace(/^\s*[:\-–]\s*/, '').trim();
        if (rest) sec[current].push(rest);
        continue;
      }
      sec[current].push(text);
    }

    const all = lines.map((l) => l.text).join(' ');
    // Name: labelled, else the biggest text on page 1, else the file name
    if (!f.name) {
      const p1 = lines.filter((l) => l.page === 1 && l.text.length <= 90);
      const biggest = p1.reduce((a, b) => (b.size > (a?.size ?? 0) ? b : a), null);
      f.name = biggest && biggest.size > Math.min(...p1.map((l) => l.size)) ? biggest.text : opts.fileName ? titleFromFile(opts.fileName) : (p1[0]?.text ?? 'New project');
      sec.intro = sec.intro.filter((t) => t !== f.name);
    }
    const yearMatch = (f.year || all).match(/\b(20[1-3]\d)\b/);
    const year = yearMatch ? yearMatch[1] : '';
    const lower = all.toLowerCase();
    const type = f.type || (lower.includes('superset') ? 'Superset dashboard' : lower.includes('power bi') && lower.includes('dashboard') ? 'Power BI dashboard'
      : /\b(figma|ui\/ux|ux design|wireframe)\b/.test(lower) ? 'UI/UX design' : lower.includes('dashboard') ? 'Dashboard' : 'Project');

    let skills = sec.skills.join(', ').split(/[,;•·|]|\s{2,}/).map((x) => x.replace(/^[-–\s]+/, '').trim()).filter((x) => x && x.length <= 40);
    if (!skills.length) skills = KNOWN_SKILLS.filter((k, i, arr) => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(all) && !arr.slice(0, i).some((p) => p.includes(k) || k.includes(p)));
    skills = [...new Set(skills)].slice(0, 10);

    const validUrl = (u) => { try { return new URL(u).hostname.includes('.'); } catch { return false; } };
    const urls = [...new Set((sec.links.join(' ') + ' ' + all).match(/https?:\/\/[^\s)>\]"'…]+/g) || [])]
      .map((u) => u.replace(/[.,;:]+$/, ''))
      .filter(validUrl)
      .slice(0, 4);
    const para = (arr) => arr.join(' ').replace(/\s+/g, ' ').replace(/\s*•\s*/g, '\n- ').trim();

    let problem = para(sec.problem);
    let built = para(sec.built);
    const result = para(sec.result);
    const intro = para(sec.intro.filter((t) => !/^https?:\/\//.test(t)));
    const oneLiner = f.oneLiner || sentence(problem || built || intro).slice(0, 200);
    if (!problem && !built && !result && intro) built = intro.slice(0, 1500) + (intro.length > 1500 ? '…' : '') + ' [review: copied from the PDF]';
    else if (!problem && intro) problem = intro.slice(0, 800);

    const today = new Date().toISOString().slice(0, 10);
    return [
      '---',
      `# Draft made from ${opts.fileName || 'a PDF'} on ${today}. Check every line, then click Publish.`,
      `name: ${quote(f.name)}`,
      `type: ${quote(type)}`,
      `year: ${year || '"[add year]"'}`,
      `oneLiner: ${oneLiner ? quote(oneLiner) : '"[add one sentence: the problem → the outcome]"'}`,
      `skills: [${skills.map((x) => x.replace(/[,\[\]"]/g, ' ').trim()).join(', ')}]`,
      ...(urls.length ? ['links:', ...urls.map((u) => `  - ${(() => { try { return new URL(u).host; } catch { return 'Link'; } })()} | ${u}`)] : []),
      '---',
      '## The problem',
      problem || '[What was wrong or missing, and for whom?]',
      '',
      '## What I built',
      built || '[What you did; say "contributed to" if it was a team effort.]',
      '',
      '## The result',
      result || '[What changed: only verified numbers or feedback.]',
      '',
    ].join('\n');
  }

  window.PdfDraft = { extract, toProject };
})();
