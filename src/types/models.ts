export interface ProcessStep {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  slug: string;
  shortSummary: string;
  description: string;
  benefits: string[];
  deliverables: string[];
  processSteps: ProcessStep[];
  faqs: FaqItem[];
  image: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  description: string;
  challenge: string;
  solution: string;
  image: string;
  projectUrl: string;
  results: string;
  isDemo: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialItem {
  id: number;
  clientName: string;
  designation: string;
  company: string;
  review: string;
  rating: number;
  image: string;
  isDemo: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface BlogPostItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  status: 'draft' | 'published';
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus = 'New' | 'Contacted' | 'In Progress' | 'Converted' | 'Lost';

export interface LeadItem {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  service: string;
  budget: string;
  projectDescription: string;
  status: LeadStatus;
  source: string;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface SiteSettingsMap {
  agencyName?: string;
  logoText?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  phoneNumber?: string;
  address?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
  twitterUrl?: string;
  defaultSeoTitle?: string;
  defaultSeoDescription?: string;
  gaMeasurementId?: string;
  [key: string]: string | undefined;
}

export interface AdminUser {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyMetric {
  month: string;
  label: string;
  inquiries: number;
}

export interface AdminOverviewData {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  inProgressLeads: number;
  convertedLeads: number;
  lostLeads: number;
  totalProjects: number;
  totalBlogPosts: number;
  totalServices: number;
  totalMessages: number;
  recentLeads: LeadItem[];
  monthlyAnalytics: MonthlyMetric[];
}
