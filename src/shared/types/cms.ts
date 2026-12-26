// Frontmatter attribute shapes for Sveltia CMS content files in src/content/

export interface TeamMemberAttributes {
  slug: string;
  name: string;
  role: string; // shown as badge, maps to BandMember.instrument
  image: string;
  bio: string; // maps to BandMember.description
  sortOrder: number;
  active: boolean;
}

export interface PressAttributes {
  slug: string;
  title: string; // headline, maps to Press.desc
  date: string;
  source: string;
  author: string;
  nr: string; // press image number -> /images/presse/<nr>.png
  quote?: string;
  link?: string; // external article link
  fileExtension?: string; // fallback article file type (pdf, ...)
}

export interface WandertheaterAttributes {
  title: string;
  image: string;
  contactTitle: string;
  contactPerson: string;
  contactEmail: string;
  // markdown body = intro paragraphs
}

export interface SchuelerauffuehrungenAttributes {
  title: string;
  image: string;
  contactTitle: string;
  contactPerson: string;
  contactEmail: string;
  // markdown body = intro paragraphs
}

export interface UeberUnsAttributes {
  videoId: string;
  historyTitle: string;
  // markdown body = history paragraphs
  memorialImage: string;
  memorialOpening: string;
  memorialTributes: string[];
  memorialThanks: string;
  memorialFuture: string;
  memorialLinkUrl: string;
  memorialLinkLabel: string;
  contactItems: Array<{ icon: string; title: string; email: string }>;
  instagramUrl: string;
}

export interface SponsorEntry {
  name: string;
  url: string;
  image: string;
  sizeClass: string; // sponsor-xs | sponsor-sm | sponsor-md | sponsor-lg | sponsor-xl
  sortOrder: number;
}

export interface SponsorenAttributes {
  intro: string;
  sponsors: SponsorEntry[];
}
