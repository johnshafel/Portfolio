// JSON contract returned by /api/content.php (see docs/ARCHITECTURE.md §4)

export type Media = { src: string; thumb: string };
export type LinkItem = { label: string; href: string };

export type Video = { kind: 'file' | 'embed'; src: string; poster?: string | null; title?: string; duration?: string };

export type Project = {
  id: string;
  name: string;
  type: string;
  year: string;
  oneLiner: string;
  cover: Media | null;
  screenshots: Media[];
  /** first video (kept for older code); all videos are in `videos` */
  video: Video | null;
  videos?: Video[];
  problem: string;
  built: string;
  result: string;
  skillsUsed: string[];
  links: LinkItem[];
  docs: LinkItem[];
  incomplete: boolean;
  draft: boolean;
  mtime: number;
};

export type Company = {
  id: string;
  name: string;
  initial: string;
  color: string;
  logo: Media | null;
  role: string;
  start: string;
  end: string;
  location: string;
  about: string;
  skills: string[];
  /** day-to-day roles & responsibilities, shown before the projects */
  responsibilities: string[];
  projects: Project[];
  incomplete: boolean;
};

export type Profile = {
  name: string;
  role: string;
  tagline: string;
  yearsExperience: number;
  currentRole: string;
  basedIn: string;
  focus: string;
  education: string;
  availability: string;
  email: string;
  accent: string;
  /** chips for Spixi's enquiry "need" step (profile.md enquiryNeeds) */
  enquiryNeeds: string[];
  cvUrl: string | null;
  /** file name used when the resume is downloaded, e.g. "Power BI Developer Resume_Shafel.pdf" */
  resumeFileName: string;
  /** "About" paragraph(s): the body of profile.md */
  about: string;
  certifications: { name: string; issuer: string; date: string }[];
  /** from profile/skills.md */
  skillGroups: { name: string; items: string[] }[];
  avatar: Media | null;
  socials: LinkItem[];
  extra: { label: string; value: string }[];
};

export type AITool = { id: string; name: string; category: string; howIUse: string; icon: Media | null };

export type HobbyItem = {
  id: string;
  name: string;
  note: string;
  /** longer write-up from the item.md body (shown in the brief card) */
  brief: string;
  media: { kind: 'image' | 'video'; src: string; thumb?: string | null } | null;
};
export type HobbyBranch = { id: string; label: string; color: string; items: HobbyItem[] };

/** Spixi's knowledge from content/spixi/faq.md and glossary.md */
export type SpixiFaq = { q: string; also: string[]; answer: string; open: string };
export type SpixiTerm = { term: string; also: string[]; meaning: string };
export type SpixiKnowledge = { faq: SpixiFaq[]; glossary: SpixiTerm[] };

export type Content = {
  profile: Profile;
  companies: Company[];
  aiTools: AITool[];
  hobbies: HobbyBranch[];
  spixi?: SpixiKnowledge;
  stats: { companies: number; yearsExperience: number };
  generatedAt: string;
  issueCount: number;
};

export type Route =
  | { view: 'overview' }
  | { view: 'company'; companyId: string; projectId?: string }
  | { view: 'ai' }
  | { view: 'hobbies' };
