
export interface Project {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  tags: string[];
  imageUrls: string[];
  videoUrl?: string;
  links: {
    github?: string;
    demo?: string;
  };
  role?: string;
  timeline?: string;
}

export interface Experience {
  company: string;
  role: string;
  period: string;
  description: string[];
}

export interface Skill {
  category: string;
  items: string[];
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export interface ContactSubmission {
  _id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  isBinned?: boolean;
  binnedAt?: string | null;
}

export interface SocialLinks {
  github: string;
  linkedin: string;
  behance: string;
  dribbble: string;
}

export interface ContactCategory {
  id: string;
  label: string;
  value: string;
}

export interface ProjectCategory {
  name: string;
  filterTag: string;
}

export interface AdminPanel {
  id: string;
  label: string;
  description?: string;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialUrl?: string;
  badgeUrl?: string;
}

export interface SectionVisibility {
  about: boolean;
  projects: boolean;
  experience: boolean;
  skills: boolean;
  certifications: boolean;
  contact: boolean;
}

export interface PortfolioData {
  name: string;
  title: string;
  about: string;
  aboutHeadline: string;
  adminPanelTitle?: string;
  adminPanelSubtitle?: string;
  adminPanels?: AdminPanel[];
  recoveryEmail?: string;
  profileImage: string;
  resumeUrl: string;
  yearsExperience: string;
  yearsExperienceLabel?: string;
  heroHeadline: string;
  heroSubtext?: string;
  heroFontSize?: number;
  availabilityStatus: string;
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
  projectCategories?: ProjectCategory[];
  contactCategories?: ContactCategory[];
  certifications?: Certification[];
  sectionVisibility?: SectionVisibility;
  email: string;
  phone: string;
  socials: SocialLinks;
}
