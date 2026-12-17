import 'dotenv/config';
import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  createBlogPost,
  createContactMessage,
  createLead,
  createProject,
  createService,
  createTestimonial,
  deleteBlogPost,
  deleteContactMessage,
  deleteLead,
  deleteNewsletterSubscriber,
  deleteProject,
  deleteService,
  deleteTestimonial,
  getAdminOverview,
  getAllSiteSettings,
  getBlogPostBySlug,
  getServiceBySlug,
  getSitemapData,
  listBlogPosts,
  listContactMessages,
  listLeads,
  listNewsletterSubscribers,
  listProjects,
  listServices,
  listTestimonials,
  subscribeNewsletter,
  updateBlogPost,
  updateLead,
  updateProject,
  updateService,
  updateTestimonial,
  updateUserName,
  upsertSiteSettings,
} from './src/db/queries.ts';
import { AuthRequest, requireAdmin, requireAuth } from './src/middleware/auth.ts';
import { createRateLimiter } from './src/middleware/rateLimit.ts';
import { dispatchLeadNotificationEmails } from './src/services/email.ts';
import { runAgencyAiChat } from './src/services/gemini.ts';
import { buildProjectFilesJson } from './src/services/projectExport.ts';
import { processImageUpload } from './src/services/upload.ts';
import { z } from 'zod';
import {
  blogPostUpsertSchema,
  contactMessageSchema,
  leadCreateSchema,
  leadUpdateSchema,
  newsletterSchema,
  projectUpsertSchema,
  sanitizeImageUrl,
  serviceUpsertSchema,
  siteSettingsSchema,
  slugify,
  testimonialUpsertSchema,
} from './src/utils/validation.ts';

const rawPort = process.env.PORT?.trim();
const PORT: number | string =
  rawPort && /^\d+$/.test(rawPort) ? Number(rawPort) : rawPort || 3000;
const app = express();

app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const origin = req.headers.origin;
  if (origin && allowedOrigins.length > 0 && (allowedOrigins.includes('*') || allowedOrigins.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
  }
  next();
});

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'healthy',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

const uploadDir = path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const publicFormLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many submissions received. Please try again in a few minutes.',
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
});

function parseIdParam(raw: string | string[]): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

// ---------- SEO Endpoints ----------
app.get('/robots.txt', (req, res) => {
  const baseUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl =
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      `${req.protocol}://${req.get('host')}`;
    const data = await getSitemapData();

    const staticPaths = ['/', '/about', '/services', '/portfolio', '/blog', '/contact', '/labs', '/ai-lab', '/json-studio', '/showcase-3d', '/arcade'];
    const urls = [
      ...staticPaths.map((p) => ({
        loc: `${baseUrl}${p}`,
        lastmod: new Date().toISOString(),
      })),
      ...data.services.map((s) => ({
        loc: `${baseUrl}/services/${s.slug}`,
        lastmod: new Date(s.updatedAt).toISOString(),
      })),
      ...data.posts.map((p) => ({
        loc: `${baseUrl}/blog/${p.slug}`,
        lastmod: new Date(p.updatedAt).toISOString(),
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  } catch (error) {
    console.error('Failed to build sitemap.xml:', error);
    res.status(500).type('text/plain').send('Error generating sitemap');
  }
});

// ---------- Public Content Routes ----------
app.get('/api/site-settings', async (_req, res) => {
  try {
    const settings = await getAllSiteSettings();
    const envWhatsapp = process.env.VITE_WHATSAPP_NUMBER || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';
    if (!settings.whatsappNumber && envWhatsapp) {
      settings.whatsappNumber = envWhatsapp;
    }
    res.json({ settings });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load settings' });
  }
});

app.get('/api/services', async (_req, res) => {
  try {
    const items = await listServices(true);
    res.json({ services: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load services' });
  }
});

app.get('/api/services/:slug', async (req, res) => {
  try {
    const item = await getServiceBySlug(req.params.slug, false);
    if (!item) return res.status(404).json({ error: 'Service not found' });
    res.json({ service: item });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load service' });
  }
});

app.get('/api/projects', async (_req, res) => {
  try {
    const items = await listProjects(true);
    res.json({ projects: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load projects' });
  }
});

app.get('/api/testimonials', async (_req, res) => {
  try {
    const items = await listTestimonials(true);
    res.json({ testimonials: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load testimonials' });
  }
});

app.get('/api/blog', async (_req, res) => {
  try {
    const items = await listBlogPosts(true);
    res.json({ posts: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load blog posts' });
  }
});

app.get('/api/blog/:slug', async (req, res) => {
  try {
    const post = await getBlogPostBySlug(req.params.slug, false);
    if (!post) return res.status(404).json({ error: 'Article not found' });
    res.json({ post });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load article' });
  }
});

// Public Agency Catalog JSON Export
app.get('/api/public/catalog-json', async (_req, res) => {
  try {
    const [settings, services, projects, testimonials, posts] = await Promise.all([
      getAllSiteSettings(),
      listServices(true),
      listProjects(true),
      listTestimonials(true),
      listBlogPosts(true),
    ]);
    res.setHeader('Content-Disposition', 'attachment; filename="neevex-agency-catalog.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      agency: settings.agencyName || 'NEEVEX',
      services,
      projects,
      testimonials,
      blogPosts: posts,
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to export agency JSON' });
  }
});

// Server-side Gemini AI Strategist & Google Search Grounding
const aiChatRequestSchema = z.object({
  model: z.enum(['gemini-4-hydrogen', 'gemini-3.1-flash-lite']).optional(),
  useSearch: z.boolean().optional(),
  message: z.string().trim().min(1, 'Message is required.').max(6000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().max(6000),
      })
    )
    .max(24)
    .default([]),
});

app.post('/api/ai/chat', publicFormLimiter, async (req, res) => {
  try {
    const parsed = aiChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid chat request.',
      });
    }
    const result = await runAgencyAiChat(parsed.data);
    res.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'AI request failed.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

// ---------- Public Lead & Form Submissions ----------
app.post('/api/leads', publicFormLimiter, async (req, res) => {
  try {
    const parsed = leadCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid inquiry submission.',
        issues: parsed.error.issues,
      });
    }

    // Honeypot check against automated bots
    if (parsed.data.websiteUrl && parsed.data.websiteUrl.trim().length > 0) {
      return res.status(201).json({
        success: true,
        message: 'Inquiry received.',
      });
    }

    const created = await createLead({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      businessName: parsed.data.businessName,
      service: parsed.data.service,
      budget: parsed.data.budget,
      projectDescription: parsed.data.projectDescription,
      source: parsed.data.source,
      status: 'New',
    });

    const settings = await getAllSiteSettings();
    const emailResult = await dispatchLeadNotificationEmails(
      {
        fullName: created.fullName,
        email: created.email,
        phone: created.phone,
        businessName: created.businessName,
        service: created.service,
        budget: created.budget,
        projectDescription: created.projectDescription,
      },
      settings.agencyName || 'NEEVEX',
      settings.contactEmail
    );

    res.status(201).json({
      success: true,
      lead: { id: created.id, createdAt: created.createdAt },
      emailStatus: emailResult,
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to submit inquiry' });
  }
});

app.post('/api/contact', publicFormLimiter, async (req, res) => {
  try {
    const parsed = contactMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid contact message.',
      });
    }

    if (parsed.data.websiteUrl && parsed.data.websiteUrl.trim().length > 0) {
      return res.status(201).json({ success: true });
    }

    const created = await createContactMessage({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    res.status(201).json({ success: true, id: created.id });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to send message' });
  }
});

app.post('/api/newsletter', publicFormLimiter, async (req, res) => {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
      });
    }

    const result = await subscribeNewsletter(parsed.data.email.toLowerCase());
    res.status(201).json({
      success: true,
      alreadySubscribed: result.alreadySubscribed,
      message: result.alreadySubscribed
        ? 'You are already subscribed to NEEVEX updates.'
        : 'Thank you for subscribing to NEEVEX insights.',
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Subscription failed' });
  }
});

// ---------- Auth Session Route ----------
app.get('/api/auth/session', authLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  res.json({
    user: req.dbUser,
  });
});

app.patch('/api/admin/profile', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({ error: 'Name must be between 2 and 120 characters.' });
    }
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const updated = await updateUserName(req.user.uid, name);
    res.json({ user: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update profile' });
  }
});

// ---------- Admin Dashboard Routes ----------
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load overview' });
  }
});

// Leads Management
app.get('/api/admin/leads', requireAdmin, async (_req, res) => {
  try {
    const items = await listLeads();
    res.json({ leads: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load leads' });
  }
});

app.get('/api/admin/leads/export', requireAdmin, async (_req, res) => {
  try {
    const items = await listLeads();
    const header = [
      'ID',
      'Full Name',
      'Email',
      'Phone',
      'Business Name',
      'Service',
      'Budget',
      'Status',
      'Source',
      'Project Description',
      'Internal Notes',
      'Created At',
    ].join(',');

    const lines = items.map((l) =>
      [
        csvCell(l.id),
        csvCell(l.fullName),
        csvCell(l.email),
        csvCell(l.phone),
        csvCell(l.businessName),
        csvCell(l.service),
        csvCell(l.budget),
        csvCell(l.status),
        csvCell(l.source),
        csvCell(l.projectDescription),
        csvCell(l.internalNotes),
        csvCell(new Date(l.createdAt).toISOString()),
      ].join(',')
    );

    const csv = [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="neevex-leads.csv"');
    res.send(csv);
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to export CSV' });
  }
});

app.patch('/api/admin/leads/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid lead ID' });

    const parsed = leadUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid lead update' });
    }

    const updated = await updateLead(id, parsed.data);
    if (!updated) return res.status(404).json({ error: 'Lead not found' });
    res.json({ lead: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update lead' });
  }
});

app.delete('/api/admin/leads/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid lead ID' });
    const deleted = await deleteLead(id);
    if (!deleted) return res.status(404).json({ error: 'Lead not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete lead' });
  }
});

// Services Management
app.get('/api/admin/services', requireAdmin, async (_req, res) => {
  try {
    const items = await listServices(false);
    res.json({ services: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load services' });
  }
});

app.post('/api/admin/services', requireAdmin, async (req, res) => {
  try {
    const parsed = serviceUpsertSchema.safeParse({
      ...req.body,
      slug: slugify(req.body?.slug || req.body?.title || ''),
    });
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data' });
    }
    const created = await createService({
      ...parsed.data,
      image: sanitizeImageUrl(parsed.data.image),
    });
    res.status(201).json({ service: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create service' });
  }
});

app.patch('/api/admin/services/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid service ID' });
    const parsed = serviceUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update' });
    }
    const payload = { ...parsed.data };
    if (payload.slug) payload.slug = slugify(payload.slug);
    if (payload.image !== undefined) payload.image = sanitizeImageUrl(payload.image);
    const updated = await updateService(id, payload);
    if (!updated) return res.status(404).json({ error: 'Service not found' });
    res.json({ service: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update service' });
  }
});

app.delete('/api/admin/services/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid service ID' });
    const deleted = await deleteService(id);
    if (!deleted) return res.status(404).json({ error: 'Service not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete service' });
  }
});

// Portfolio Management
app.get('/api/admin/projects', requireAdmin, async (_req, res) => {
  try {
    const items = await listProjects(false);
    res.json({ projects: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load projects' });
  }
});

app.post('/api/admin/projects', requireAdmin, async (req, res) => {
  try {
    const parsed = projectUpsertSchema.safeParse({
      ...req.body,
      slug: slugify(req.body?.slug || req.body?.title || ''),
    });
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
    }
    const created = await createProject({
      ...parsed.data,
      image: sanitizeImageUrl(parsed.data.image),
      projectUrl: sanitizeImageUrl(parsed.data.projectUrl),
    });
    res.status(201).json({ project: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create project' });
  }
});

app.patch('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid project ID' });
    const parsed = projectUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project update' });
    }
    const payload = { ...parsed.data };
    if (payload.slug) payload.slug = slugify(payload.slug);
    if (payload.image !== undefined) payload.image = sanitizeImageUrl(payload.image);
    if (payload.projectUrl !== undefined) payload.projectUrl = sanitizeImageUrl(payload.projectUrl);
    const updated = await updateProject(id, payload);
    if (!updated) return res.status(404).json({ error: 'Project not found' });
    res.json({ project: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update project' });
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid project ID' });
    const deleted = await deleteProject(id);
    if (!deleted) return res.status(404).json({ error: 'Project not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete project' });
  }
});

// Blog Management
app.get('/api/admin/blog', requireAdmin, async (_req, res) => {
  try {
    const items = await listBlogPosts(false);
    res.json({ posts: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load blog posts' });
  }
});

app.post('/api/admin/blog', requireAdmin, async (req, res) => {
  try {
    const parsed = blogPostUpsertSchema.safeParse({
      ...req.body,
      slug: slugify(req.body?.slug || req.body?.title || ''),
    });
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog post data' });
    }
    const created = await createBlogPost({
      ...parsed.data,
      featuredImage: sanitizeImageUrl(parsed.data.featuredImage),
      publishedAt: parsed.data.status === 'published' ? new Date() : null,
    });
    res.status(201).json({ post: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create blog post' });
  }
});

app.patch('/api/admin/blog/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid blog post ID' });
    const parsed = blogPostUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog update' });
    }
    const payload: Record<string, unknown> = { ...parsed.data };
    if (typeof payload.slug === 'string') payload.slug = slugify(payload.slug);
    if (typeof payload.featuredImage === 'string') {
      payload.featuredImage = sanitizeImageUrl(payload.featuredImage);
    }
    if (payload.status === 'published') {
      payload.publishedAt = new Date();
    }
    const updated = await updateBlogPost(id, payload);
    if (!updated) return res.status(404).json({ error: 'Blog post not found' });
    res.json({ post: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update blog post' });
  }
});

app.delete('/api/admin/blog/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid blog post ID' });
    const deleted = await deleteBlogPost(id);
    if (!deleted) return res.status(404).json({ error: 'Blog post not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete blog post' });
  }
});

// Testimonials Management
app.get('/api/admin/testimonials', requireAdmin, async (_req, res) => {
  try {
    const items = await listTestimonials(false);
    res.json({ testimonials: items });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load testimonials' });
  }
});

app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
  try {
    const parsed = testimonialUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial data' });
    }
    const created = await createTestimonial({
      ...parsed.data,
      image: sanitizeImageUrl(parsed.data.image),
    });
    res.status(201).json({ testimonial: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create testimonial' });
  }
});

app.patch('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid testimonial ID' });
    const parsed = testimonialUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial update' });
    }
    const payload = { ...parsed.data };
    if (payload.image !== undefined) payload.image = sanitizeImageUrl(payload.image);
    const updated = await updateTestimonial(id, payload);
    if (!updated) return res.status(404).json({ error: 'Testimonial not found' });
    res.json({ testimonial: updated });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update testimonial' });
  }
});

app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid testimonial ID' });
    const deleted = await deleteTestimonial(id);
    if (!deleted) return res.status(404).json({ error: 'Testimonial not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete testimonial' });
  }
});

// Contact Messages Management
app.get('/api/admin/messages', requireAdmin, async (_req, res) => {
  try {
    const messages = await listContactMessages();
    res.json({ messages });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load messages' });
  }
});

app.delete('/api/admin/messages/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid message ID' });
    const deleted = await deleteContactMessage(id);
    if (!deleted) return res.status(404).json({ error: 'Message not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete message' });
  }
});

// Newsletter Subscribers Management
app.get('/api/admin/subscribers', requireAdmin, async (_req, res) => {
  try {
    const subscribers = await listNewsletterSubscribers();
    res.json({ subscribers });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load subscribers' });
  }
});

app.delete('/api/admin/subscribers/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid subscriber ID' });
    const deleted = await deleteNewsletterSubscriber(id);
    if (!deleted) return res.status(404).json({ error: 'Subscriber not found' });
    res.json({ success: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete subscriber' });
  }
});

// Site Settings Management
app.put('/api/admin/site-settings', requireAdmin, async (req, res) => {
  try {
    const parsed = siteSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid settings format' });
    }
    const settings = await upsertSiteSettings(parsed.data);
    res.json({ settings });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save settings' });
  }
});

// Safe Image Upload
app.post('/api/admin/upload', requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided.' });
    }
    const result = await processImageUpload(req.file);
    res.status(201).json(result);
  } catch (error: unknown) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Image upload failed.',
    });
  }
});

// Admin Full Project Files + Database JSON Export
app.get('/api/admin/export-project-json', requireAdmin, async (_req, res) => {
  try {
    const bundle = buildProjectFilesJson(process.cwd());
    res.setHeader('Content-Disposition', 'attachment; filename="neevex-project-files.json"');
    res.json(bundle);
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to export project files JSON' });
  }
});

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distAssetsDir = path.join(distDir, 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use(
        '/assets',
        express.static(distAssetsDir, {
          maxAge: '1y',
          immutable: true,
        })
      );
    }
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const onListening = () => {
    console.log(`NEEVEX full-stack server listening on ${PORT}`);
  };

  const httpServer =
    typeof PORT === 'number'
      ? app.listen(PORT, '0.0.0.0', onListening)
      : app.listen(PORT, onListening);

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down NEEVEX server gracefully...`);
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
