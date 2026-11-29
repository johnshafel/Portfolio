// DEV ONLY. Node mirror of server/api/lib/scanner.php so `npm run dev` works without PHP.
// Production always uses the PHP scanner. Keep the two in step when changing the convention.
import fs from 'node:fs';
import path from 'node:path';

const IMG = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
const VID = ['mp4', 'webm'];
const PALETTE = ['#6C5CE7', '#D4532F', '#1F8A66', '#C93274', '#2D7FF9', '#B7791F', '#0F766E', '#7C3AED'];
const BRANCH_COLORS = { 'ai-tools': '#6C5CE7', games: '#D4532F', anime: '#C93274', 'other-hobbies': '#1F8A66' };

export function parseFrontMatter(text) {
  text = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const data = {}, errors = [];
  let body = text;
  const m = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
  if (m) {
    body = m[2];
    let listKey = null;
    m[1].split('\n').forEach((raw, i) => {
      const line = raw.trimEnd(), no = i + 2;
      if (!line.trim() || /^\s*#/.test(line)) return;
      let lm;
      if ((lm = line.match(/^\s*-\s+(.*)$/))) {
        if (!listKey) return errors.push([no, `List item "${lm[1].trim()}" has no key above it`]);
        data[listKey].push(scalar(lm[1]));
        return;
      }
      const km = line.match(/^([A-Za-z][\w-]*)\s*:\s*(.*)$/);
      if (!km) return errors.push([no, `Could not read line: "${line.trim()}" (expected "key: value")`]);
      const [, key, v0] = km, v = v0.trim();
      if (v === '') { data[key] = []; listKey = key; return; }
      listKey = null;
      if (v[0] === '[') {
        if (!v.endsWith(']')) return errors.push([no, `List for "${key}" is missing a closing ]`]);
        data[key] = v.slice(1, -1).split(/,(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/).map((s) => scalar(s)).filter(Boolean);
      } else data[key] = scalar(v);
    });
  } else if (text.startsWith('---')) errors.push([1, 'Front matter starts with --- but is never closed with a second ---']);
  return { data, body: body.trim(), sections: sections(body), errors };
}
const scalar = (v) => { v = v.trim(); return /^(["']).*\1$/.test(v) && v.length >= 2 ? v.slice(1, -1) : v; };
function sections(body) {
  const out = {}; let cur = '', buf = [];
  for (const line of body.split('\n')) {
    const h = line.match(/^#{1,3}\s+(.+?)\s*#*\s*$/);
    if (h) { out[cur] = buf.join('\n').trim(); cur = h[1].trim().toLowerCase(); buf = []; } else buf.push(line);
  }
  out[cur] = buf.join('\n').trim();
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}
function link(s) {
  const parts = String(s).split('|').map((p) => p.trim());
  let label, href;
  if (parts.length >= 2) [label, href] = [parts[0], parts.slice(1).join('|')];
  else { href = parts[0]; try { label = new URL(href).host; } catch { label = href; } }
  return /^(https?:\/\/|mailto:)/i.test(href) ? { label, href } : null;
}
const titleFromSlug = (s) => s.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase());
const labelize = (s) => { s = s.replace(/[-_]+/g, ' ').trim().toLowerCase(); s = s[0].toUpperCase() + s.slice(1); return s.replace(/\bai\b/gi, 'AI'); };
const list = (v) => (typeof v === 'string' ? (v ? v.split(',') : []) : v || []).map((s) => String(s).trim()).filter(Boolean);
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
function dateToTs(d) {
  const m = String(d).trim().match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (!m) return null;
  const mo = m[2] ? +m[2] : 1;
  return mo < 1 || mo > 12 ? null : Date.UTC(+m[1], mo - 1, 1);
}
function embedUrl(url) {
  let m;
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/))) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return `https://player.vimeo.com/video/${m[1]}`;
  if ((m = url.match(/loom\.com\/(?:share|embed)\/([\w-]+)/))) return `https://www.loom.com/embed/${m[1]}`;
  return null;
}

export function parseQA(text) {
  const { body } = parseFrontMatter(text);
  const out = [];
  let cur = null;
  for (const line of body.replace(/\r/g, '').split('\n')) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { if (cur) out.push(cur); cur = { title: h[1].trim(), also: [], open: '', lines: [] }; continue; }
    if (!cur) continue;
    let m;
    if (!cur.lines.length && (m = line.match(/^\s*also\s*:\s*(.+)$/i))) { cur.also = m[1].split(',').map((s) => s.trim()).filter(Boolean); continue; }
    if (!cur.lines.length && (m = line.match(/^\s*open\s*:\s*(.+)$/i))) { cur.open = m[1].trim(); continue; }
    cur.lines.push(line);
  }
  if (cur) out.push(cur);
  return out.map(({ lines, ...e }) => ({ ...e, text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() }));
}

export function scanContent(root) {
  root = fs.realpathSync(root);
  const issues = [];
  const issue = (level, where, message) => issues.push({ level, where, message });
  const url = (abs) => '/content/' + path.relative(root, abs).split(path.sep).map(encodeURIComponent).join('/');
  const media = (abs) => ({ src: url(abs), thumb: url(abs) });
  const entries = (dir) => {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).flatMap((name) => {
      if (name.startsWith('.') || name.startsWith('_')) return [];
      const abs = path.join(dir, name), st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) return [];
      const isDir = st.isDirectory(), ext = isDir ? '' : path.extname(name).slice(1).toLowerCase();
      if (!isDir && ![...IMG, ...VID, 'pdf', 'md', 'txt'].includes(ext)) return [];
      const m = name.match(/^(\d+)[-_ ](.+)$/);
      return [{ name, abs, dir: isDir, ext, order: m ? +m[1] : Infinity, slug: (m ? m[2] : name).replace(/\s+/g, '-').toLowerCase(), mtime: st.mtimeMs / 1000 | 0 }];
    }).sort((a, b) => a.order - b.order || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  };
  const firstFile = (dir, exts, base) => entries(dir).find((e) => !e.dir && exts.includes(e.ext) && (base == null || path.parse(e.name).name.toLowerCase() === base))?.abs ?? null;
  const readMd = (abs, where) => {
    if (!fs.existsSync(abs)) return null;
    const p = parseFrontMatter(fs.readFileSync(abs, 'utf8'));
    p.errors.forEach(([l, msg]) => issue('error', where, `Line ${l}: ${msg}`));
    return p;
  };
  const sub = (n) => (fs.existsSync(path.join(root, n)) ? path.join(root, n) : null);

  // profile
  const pdir = sub('profile');
  const pmd = pdir && readMd(path.join(pdir, 'profile.md'), 'profile/profile.md');
  const d = pmd?.data ?? {};
  const known = ['name', 'role', 'tagline', 'yearsExperience', 'currentRole', 'basedIn', 'focus', 'education', 'availability', 'email', 'socials', 'accent', 'enquiryNeeds', 'certifications', 'resumeFileName'];
  const avatar = pdir && firstFile(pdir, IMG, 'avatar');
  const cv = pdir && entries(pdir).find((e) => e.ext === 'pdf');
  const certifications = list(d.certifications).map((c) => {
    const [name, issuer = '', date = ''] = c.split('|').map((x) => x.trim());
    return { name, issuer, date };
  });
  const skillGroups = [];
  if (pdir && fs.existsSync(path.join(pdir, 'skills.md'))) {
    for (const g of parseQA(fs.readFileSync(path.join(pdir, 'skills.md'), 'utf8'))) {
      const items = g.text.replace(/^\s*[-*]\s+/gm, '').split(/\s*(?:,|\n|·|•)\s*/).map((x) => x.trim()).filter(Boolean);
      if (items.length) skillGroups.push({ name: g.title, items });
    }
  }
  let resumeFileName = String(d.resumeFileName ?? '').trim() || `Resume_${d.name || 'Portfolio'}`;
  resumeFileName = resumeFileName.replace(/[\\/:*?"<>|]+/g, '').trim();
  if (!/\.pdf$/i.test(resumeFileName)) resumeFileName += '.pdf';
  const profile = {
    name: d.name ?? '', role: d.role ?? '', tagline: d.tagline ?? '',
    about: pmd?.body ?? '', certifications, skillGroups, resumeFileName,
    yearsExperience: /^\d+$/.test(d.yearsExperience ?? '') ? +d.yearsExperience : null,
    currentRole: d.currentRole ?? '', basedIn: d.basedIn ?? '', focus: d.focus ?? '', education: d.education ?? '',
    availability: d.availability ?? '', email: d.email ?? '', accent: isHex(d.accent) ? d.accent : '#6C5CE7',
    enquiryNeeds: list(d.enquiryNeeds),
    socials: list(d.socials).map(link).filter(Boolean),
    extra: Object.entries(d).filter(([k, v]) => !known.includes(k) && typeof v === 'string' && v).map(([k, v]) => ({ label: labelize(k.replace(/([a-z])([A-Z])/g, '$1 $2')), value: v })),
    avatar: avatar ? media(avatar) : null, cvUrl: cv ? url(cv.abs) : null,
  };

  // companies
  const companies = entries(sub('companies') ?? '').filter((e) => e.dir).map((e, i) => {
    const where = `companies/${e.name}`;
    const md = readMd(path.join(e.abs, 'company.md'), `${where}/company.md`);
    const c = md?.data ?? {};
    const name = c.name ?? titleFromSlug(e.slug);
    if (!md) issue('warn', where, `Missing company.md — showing the folder name "${name}".`);
    let end = c.end ?? 'Present';
    if (/^present$/i.test(end)) end = 'Present';
    if (c.start && dateToTs(c.start) == null) issue('error', `${where}/company.md`, `start "${c.start}" should look like 2023-04.`);
    const logo = firstFile(e.abs, IMG, 'logo');
    const projects = entries(path.join(e.abs, 'projects')).filter((p) => p.dir).map((p) => {
      const pw = `${where}/projects/${p.name}`;
      let pm = readMd(path.join(p.abs, 'project.md'), `${pw}/project.md`), draft = false;
      if (!pm && fs.existsSync(path.join(p.abs, 'project.draft.md'))) { pm = readMd(path.join(p.abs, 'project.draft.md'), pw); draft = !!pm; }
      const pd = pm?.data ?? {}, s = pm?.sections ?? {};
      const shots = entries(path.join(p.abs, 'screenshots')).filter((f) => IMG.includes(f.ext)).map((f) => media(f.abs));
      const coverAbs = firstFile(p.abs, IMG, 'cover');
      const cover = coverAbs ? media(coverAbs) : shots[0] ?? null;
      // Videos (same rules as PHP Scanner::videos): videos/ folder first, then legacy video.mp4 / video.txt
      const duration = pd.videoDuration ?? '';
      const videos = [];
      const addLinks = (file) => {
        for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#')) continue;
          const [title, u] = line.includes('|') ? line.split('|').map((x) => x.trim()) : ['', line];
          if (!/^https?:\/\//i.test(u)) continue;
          const em = embedUrl(u);
          if (em) videos.push({ kind: 'embed', src: em, poster: null, title, duration });
        }
      };
      const vdir = path.join(p.abs, 'videos');
      const vEntries = entries(vdir);
      for (const f of vEntries) {
        if (f.dir) continue;
        if (VID.includes(f.ext)) {
          const stem = path.parse(f.name).name.toLowerCase();
          const imgs = vEntries.filter((g) => !g.dir && IMG.includes(g.ext));
          const poster = imgs.find((g) => path.parse(g.name).name.toLowerCase() === stem) ?? imgs.find((g) => path.parse(g.name).name.toLowerCase() === 'poster');
          videos.push({ kind: 'file', src: url(f.abs), poster: poster ? url(poster.abs) : cover?.src ?? null, title: titleFromSlug(path.parse(f.slug).name), duration });
        } else if (f.ext === 'txt') addLinks(f.abs);
      }
      const vid = firstFile(p.abs, VID, 'video');
      if (vid) { const poster = firstFile(p.abs, IMG, 'poster'); videos.push({ kind: 'file', src: url(vid), poster: poster ? url(poster) : cover?.src ?? null, title: '', duration }); }
      else if (fs.existsSync(path.join(p.abs, 'video.txt'))) addLinks(path.join(p.abs, 'video.txt'));
      videos.splice(6);
      const video = videos[0] ?? null;
      const docs = [path.join(p.abs, 'docs'), p.abs].flatMap((dd) => entries(dd).filter((f) => f.ext === 'pdf').map((f) => ({ label: titleFromSlug(path.parse(f.slug).name), href: url(f.abs) })));
      const mtime = Math.max(...entries(p.abs).map((f) => f.mtime), 0);
      return {
        id: p.slug, name: pd.name ?? titleFromSlug(p.slug), type: pd.type ?? 'Project', year: String(pd.year ?? ''),
        oneLiner: pd.oneLiner ?? '', cover, screenshots: shots, video, videos,
        problem: pd.problem ?? s['the problem'] ?? s.problem ?? '', built: pd.built ?? s['what i built'] ?? s.built ?? '', result: pd.result ?? s['the result'] ?? s.result ?? '',
        skillsUsed: list(pd.skills ?? pd.skillsUsed), links: list(pd.links).map(link).filter(Boolean), docs, incomplete: !pm, draft, mtime,
      };
    });
    return {
      id: e.slug, name, initial: c.initial ?? name[0]?.toUpperCase() ?? '?', color: isHex(c.color) ? c.color : PALETTE[i % PALETTE.length],
      logo: logo ? media(logo) : null, role: c.role ?? '', start: c.start ?? '', end, location: c.location ?? '',
      about: c.about ?? md?.sections[''] ?? '', skills: list(c.skills),
      responsibilities: list(c.responsibilities).length
        ? list(c.responsibilities)
        : (md?.sections['roles & responsibilities'] ?? md?.sections['roles and responsibilities'] ?? md?.sections.responsibilities ?? '')
            .split('\n').map((l) => l.match(/^\s*[-*]\s+(.+)$/)?.[1]?.trim()).filter(Boolean),
      projects, incomplete: !md,
    };
  });

  const aiTools = entries(sub('ai-tools') ?? '').filter((e) => e.dir).map((e) => {
    const md = readMd(path.join(e.abs, 'tool.md'), `ai-tools/${e.name}/tool.md`); const t = md?.data ?? {};
    const icon = firstFile(e.abs, IMG, 'icon');
    return { id: e.slug, name: t.name ?? titleFromSlug(e.slug), category: t.category ?? 'Tool', howIUse: t.howIUse ?? t.how ?? md?.sections[''] ?? '', icon: icon ? media(icon) : null };
  });

  const hobbies = entries(sub('hobbies') ?? '').filter((e) => e.dir).map((e, i) => {
    const bmd = readMd(path.join(e.abs, 'branch.md'), `hobbies/${e.name}/branch.md`); const b = bmd?.data ?? {};
    const items = entries(e.abs).filter((it) => it.dir).map((it) => {
      const imd = readMd(path.join(it.abs, 'item.md'), `hobbies/${e.name}/${it.name}/item.md`); const x = imd?.data ?? {};
      const img = firstFile(it.abs, IMG, null), vid = firstFile(it.abs, VID, null);
      const m = vid ? { kind: 'video', src: url(vid), thumb: img ? url(img) : null } : img ? { kind: 'image', src: url(img), thumb: url(img) } : null;
      return { id: it.slug, name: x.name ?? titleFromSlug(it.slug), note: x.note ?? imd?.sections[''] ?? '', brief: x.note != null ? imd?.body ?? '' : '', media: m };
    });
    return { id: e.slug, label: b.label ?? labelize(e.slug), color: isHex(b.color) ? b.color : BRANCH_COLORS[e.slug] ?? PALETTE[i % PALETTE.length], items };
  });

  let years = profile.yearsExperience;
  if (years == null) {
    const starts = companies.map((c) => dateToTs(c.start)).filter((t) => t != null);
    years = starts.length ? Math.max(0, Math.floor((Date.now() - Math.min(...starts)) / (365.25 * 864e5))) : 0;
    profile.yearsExperience = years;
  }
  if (!profile.currentRole) { const cur = companies.find((c) => c.end === 'Present'); if (cur) profile.currentRole = `${cur.role} at ${cur.name}`.trim(); }

  // Spixi knowledge (same format as PHP Scanner::parseQA)
  const spixi = { faq: [], glossary: [] };
  const sdir = sub('spixi');
  if (sdir) {
    for (const [key, file] of [['faq', 'faq.md'], ['glossary', 'glossary.md']]) {
      const abs = path.join(sdir, file);
      if (!fs.existsSync(abs)) continue;
      const entries = parseQA(fs.readFileSync(abs, 'utf8')).filter((e) => e.text);
      spixi[key] = key === 'faq'
        ? entries.map((e) => ({ q: e.title, also: e.also, answer: e.text, open: e.open }))
        : entries.map((e) => ({ term: e.title, also: e.also, meaning: e.text }));
    }
  }

  return {
    profile, companies, aiTools, hobbies, spixi,
    stats: { companies: companies.length, yearsExperience: years },
    generatedAt: new Date().toISOString(),
    issueCount: issues.filter((x) => x.level !== 'ok').length,
  };
}
