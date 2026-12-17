import { z } from 'zod';

export const LEAD_STATUSES = ['New', 'Contacted', 'In Progress', 'Converted', 'Lost'] as const;
export const PROJECT_CATEGORIES = [
  'Website Development',
  'SEO',
  'Social Media',
  'Branding',
  'Performance Marketing',
] as const;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeUrl(url: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeImageUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

const safeUrlSchema = z
  .string()
  .max(500)
  .refine((val) => isSafeUrl(val), { message: 'URL must start with /, http://, or https://' });

export const leadCreateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(30)
    .regex(/^[+\d\s().-]+$/, 'Phone number contains invalid characters'),
  businessName: z.string().trim().max(160).optional().default(''),
  service: z.string().trim().min(2, 'Please select a service').max(120),
  budget: z.string().trim().min(2, 'Please select an estimated budget').max(80),
  projectDescription: z
    .string()
    .trim()
    .min(10, 'Please share a few details about your project (at least 10 characters)')
    .max(4000),
  source: z.string().trim().max(80).optional().default('website'),
  websiteUrl: z.string().max(200).optional().default(''),
});

export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  internalNotes: z.string().max(5000).optional(),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(2, 'Subject is required').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
  websiteUrl: z.string().max(200).optional().default(''),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
});

export const serviceUpsertSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160),
  shortSummary: z.string().trim().max(400).optional().default(''),
  description: z.string().trim().min(10).max(8000),
  benefits: z.array(z.string().trim().min(1).max(300)).default([]),
  deliverables: z.array(z.string().trim().min(1).max(300)).default([]),
  processSteps: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(1).max(500),
      })
    )
    .default([]),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        answer: z.string().trim().min(1).max(1000),
      })
    )
    .default([]),
  image: safeUrlSchema.optional().default(''),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const projectUpsertSchema = z.object({
  title: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(4000),
  challenge: z.string().trim().max(3000).optional().default(''),
  solution: z.string().trim().max(3000).optional().default(''),
  image: safeUrlSchema.optional().default(''),
  projectUrl: safeUrlSchema.optional().default(''),
  results: z.string().trim().max(500).optional().default(''),
  isDemo: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export const testimonialUpsertSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(120),
  company: z.string().trim().max(120).optional().default(''),
  review: z.string().trim().min(10).max(2000),
  rating: z.number().int().min(1).max(5).default(5),
  image: safeUrlSchema.optional().default(''),
  isDemo: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export const blogPostUpsertSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().min(2).max(200),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20).max(30000),
  featuredImage: safeUrlSchema.optional().default(''),
  category: z.string().trim().min(2).max(80),
  metaTitle: z.string().trim().max(160).optional().default(''),
  metaDescription: z.string().trim().max(320).optional().default(''),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const siteSettingsSchema = z.record(z.string().max(100), z.string().max(1000));
