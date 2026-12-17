import { desc, eq, asc, and, count, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blogPosts,
  contactMessages,
  leads,
  newsletterSubscribers,
  projects,
  services,
  siteSettings,
  testimonials,
  users,
} from './schema.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error(`Database operation failed (${context}). Please try again later.`, {
    cause: error,
  });
}

// ---------- Users ----------
export async function syncFirebaseUser(params: {
  uid: string;
  email: string;
  name: string;
  designatedAdminEmail: string;
}) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const adminCheck = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAdmin = Number(adminCheck[0]?.value ?? 0) > 0;
    const isDesignated =
      params.email.toLowerCase() === params.designatedAdminEmail.toLowerCase();

    const assignedRole = !hasAdmin || isDesignated ? 'admin' : 'viewer';

    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        name: params.name || params.email.split('@')[0] || 'Admin',
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    wrapDbError('syncFirebaseUser', error);
  }
}

export async function updateUserName(uid: string, name: string) {
  try {
    const result = await db
      .update(users)
      .set({ name, updatedAt: new Date() })
      .where(eq(users.uid, uid))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    wrapDbError('updateUserName', error);
  }
}

// ---------- Site Settings ----------
export async function getAllSiteSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch (error) {
    wrapDbError('getAllSiteSettings', error);
  }
}

export async function upsertSiteSettings(entries: Record<string, string>) {
  try {
    for (const [key, value] of Object.entries(entries)) {
      await db
        .insert(siteSettings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value, updatedAt: new Date() },
        });
    }
    return await getAllSiteSettings();
  } catch (error) {
    wrapDbError('upsertSiteSettings', error);
  }
}

// ---------- Services ----------
export async function listServices(onlyPublished = true) {
  try {
    if (onlyPublished) {
      return await db
        .select()
        .from(services)
        .where(eq(services.isPublished, true))
        .orderBy(asc(services.sortOrder), asc(services.id));
    }
    return await db
      .select()
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.id));
  } catch (error) {
    wrapDbError('listServices', error);
  }
}

export async function getServiceBySlug(slug: string, includeDraft = false) {
  try {
    const condition = includeDraft
      ? eq(services.slug, slug)
      : and(eq(services.slug, slug), eq(services.isPublished, true));
    const rows = await db.select().from(services).where(condition).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getServiceBySlug', error);
  }
}

export async function createService(data: typeof services.$inferInsert) {
  try {
    const rows = await db.insert(services).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createService', error);
  }
}

export async function updateService(id: number, data: Partial<typeof services.$inferInsert>) {
  try {
    const rows = await db
      .update(services)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(services.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateService', error);
  }
}

export async function deleteService(id: number) {
  try {
    const rows = await db.delete(services).where(eq(services.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteService', error);
  }
}

// ---------- Projects ----------
export async function listProjects(onlyPublished = true) {
  try {
    if (onlyPublished) {
      return await db
        .select()
        .from(projects)
        .where(eq(projects.isPublished, true))
        .orderBy(desc(projects.createdAt));
    }
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  } catch (error) {
    wrapDbError('listProjects', error);
  }
}

export async function createProject(data: typeof projects.$inferInsert) {
  try {
    const rows = await db.insert(projects).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createProject', error);
  }
}

export async function updateProject(id: number, data: Partial<typeof projects.$inferInsert>) {
  try {
    const rows = await db
      .update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateProject', error);
  }
}

export async function deleteProject(id: number) {
  try {
    const rows = await db.delete(projects).where(eq(projects.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteProject', error);
  }
}

// ---------- Testimonials ----------
export async function listTestimonials(onlyPublished = true) {
  try {
    if (onlyPublished) {
      return await db
        .select()
        .from(testimonials)
        .where(eq(testimonials.isPublished, true))
        .orderBy(desc(testimonials.createdAt));
    }
    return await db.select().from(testimonials).orderBy(desc(testimonials.createdAt));
  } catch (error) {
    wrapDbError('listTestimonials', error);
  }
}

export async function createTestimonial(data: typeof testimonials.$inferInsert) {
  try {
    const rows = await db.insert(testimonials).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createTestimonial', error);
  }
}

export async function updateTestimonial(
  id: number,
  data: Partial<typeof testimonials.$inferInsert>
) {
  try {
    const rows = await db
      .update(testimonials)
      .set(data)
      .where(eq(testimonials.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateTestimonial', error);
  }
}

export async function deleteTestimonial(id: number) {
  try {
    const rows = await db.delete(testimonials).where(eq(testimonials.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteTestimonial', error);
  }
}

// ---------- Blog Posts ----------
export async function listBlogPosts(onlyPublished = true) {
  try {
    if (onlyPublished) {
      return await db
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.status, 'published'))
        .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt));
    }
    return await db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt));
  } catch (error) {
    wrapDbError('listBlogPosts', error);
  }
}

export async function getBlogPostBySlug(slug: string, includeDraft = false) {
  try {
    const condition = includeDraft
      ? eq(blogPosts.slug, slug)
      : and(eq(blogPosts.slug, slug), eq(blogPosts.status, 'published'));
    const rows = await db.select().from(blogPosts).where(condition).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getBlogPostBySlug', error);
  }
}

export async function createBlogPost(data: typeof blogPosts.$inferInsert) {
  try {
    const rows = await db.insert(blogPosts).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createBlogPost', error);
  }
}

export async function updateBlogPost(id: number, data: Partial<typeof blogPosts.$inferInsert>) {
  try {
    const rows = await db
      .update(blogPosts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(blogPosts.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateBlogPost', error);
  }
}

export async function deleteBlogPost(id: number) {
  try {
    const rows = await db.delete(blogPosts).where(eq(blogPosts.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteBlogPost', error);
  }
}

// ---------- Leads ----------
export async function createLead(data: typeof leads.$inferInsert) {
  try {
    const rows = await db.insert(leads).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createLead', error);
  }
}

export async function listLeads() {
  try {
    return await db.select().from(leads).orderBy(desc(leads.createdAt));
  } catch (error) {
    wrapDbError('listLeads', error);
  }
}

export async function updateLead(id: number, data: { status?: string; internalNotes?: string }) {
  try {
    const rows = await db
      .update(leads)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateLead', error);
  }
}

export async function deleteLead(id: number) {
  try {
    const rows = await db.delete(leads).where(eq(leads.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteLead', error);
  }
}

// ---------- Contact Messages & Newsletter ----------
export async function createContactMessage(data: typeof contactMessages.$inferInsert) {
  try {
    const rows = await db.insert(contactMessages).values(data).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('createContactMessage', error);
  }
}

export async function listContactMessages() {
  try {
    return await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  } catch (error) {
    wrapDbError('listContactMessages', error);
  }
}

export async function deleteContactMessage(id: number) {
  try {
    const rows = await db
      .delete(contactMessages)
      .where(eq(contactMessages.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteContactMessage', error);
  }
}

export async function subscribeNewsletter(email: string) {
  try {
    const rows = await db
      .insert(newsletterSubscribers)
      .values({ email })
      .onConflictDoNothing({ target: newsletterSubscribers.email })
      .returning();
    return { alreadySubscribed: rows.length === 0 };
  } catch (error) {
    wrapDbError('subscribeNewsletter', error);
  }
}

export async function listNewsletterSubscribers() {
  try {
    return await db
      .select()
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.createdAt));
  } catch (error) {
    wrapDbError('listNewsletterSubscribers', error);
  }
}

export async function deleteNewsletterSubscriber(id: number) {
  try {
    const rows = await db
      .delete(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deleteNewsletterSubscriber', error);
  }
}

// ---------- Admin Analytics Overview ----------
export async function getAdminOverview() {
  try {
    const allLeads = await db.select().from(leads).orderBy(desc(leads.createdAt));
    const [{ value: projectCount }] = await db.select({ value: count() }).from(projects);
    const [{ value: postCount }] = await db.select({ value: count() }).from(blogPosts);
    const [{ value: serviceCount }] = await db.select({ value: count() }).from(services);
    const [{ value: messageCount }] = await db.select({ value: count() }).from(contactMessages);

    const statusCounts = {
      New: 0,
      Contacted: 0,
      'In Progress': 0,
      Converted: 0,
      Lost: 0,
    };

    const monthBuckets = new Map<string, number>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthBuckets.set(key, 0);
    }

    for (const lead of allLeads) {
      if (lead.status in statusCounts) {
        statusCounts[lead.status as keyof typeof statusCounts] += 1;
      }
      const created = new Date(lead.createdAt);
      const monthKey = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      if (monthBuckets.has(monthKey)) {
        monthBuckets.set(monthKey, (monthBuckets.get(monthKey) ?? 0) + 1);
      }
    }

    const monthlyAnalytics = Array.from(monthBuckets.entries()).map(([month, inquiries]) => {
      const [y, m] = month.split('-');
      const label = new Date(Number(y), Number(m) - 1, 1).toLocaleString('en-US', {
        month: 'short',
        year: '2-digit',
      });
      return { month, label, inquiries };
    });

    return {
      totalLeads: allLeads.length,
      newLeads: statusCounts.New,
      contactedLeads: statusCounts.Contacted,
      inProgressLeads: statusCounts['In Progress'],
      convertedLeads: statusCounts.Converted,
      lostLeads: statusCounts.Lost,
      totalProjects: Number(projectCount ?? 0),
      totalBlogPosts: Number(postCount ?? 0),
      totalServices: Number(serviceCount ?? 0),
      totalMessages: Number(messageCount ?? 0),
      recentLeads: allLeads.slice(0, 6),
      monthlyAnalytics,
    };
  } catch (error) {
    wrapDbError('getAdminOverview', error);
  }
}

export async function getSitemapData() {
  try {
    const pubServices = await db
      .select({ slug: services.slug, updatedAt: services.updatedAt })
      .from(services)
      .where(eq(services.isPublished, true));
    const pubPosts = await db
      .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
      .from(blogPosts)
      .where(eq(blogPosts.status, 'published'));
    return { services: pubServices, posts: pubPosts };
  } catch (error) {
    wrapDbError('getSitemapData', error);
  }
}

export async function checkDbHealth() {
  try {
    await db.execute(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
}
