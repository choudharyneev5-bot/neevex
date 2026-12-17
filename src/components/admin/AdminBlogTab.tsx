import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BlogPostItem } from '../../types/models';
import { ImageUploadField } from './ImageUploadField';

const BLOG_CATEGORIES = [
  'SEO',
  'Website Development',
  'Performance Marketing',
  'Social Media',
  'Branding',
  'Content Marketing',
];

export function AdminBlogTab({ onChanged }: { onChanged: () => void }) {
  const { token } = useAuth();
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<BlogPostItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadPosts() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setPosts(data.posts || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, [token]);

  function openForm(item?: BlogPostItem) {
    setError(null);
    setEditing(
      item
        ? { ...item }
        : {
            title: '',
            slug: '',
            category: BLOG_CATEGORIES[0],
            excerpt: '',
            content: '',
            featuredImage: '',
            metaTitle: '',
            metaDescription: '',
            status: 'draft',
          }
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !token) return;
    setSaving(true);
    setError(null);
    try {
      const isEdit = Boolean(editing.id);
      const res = await fetch(
        isEdit ? `/api/admin/blog/${editing.id}` : '/api/admin/blog',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: editing.title || '',
            slug: editing.slug || editing.title || '',
            category: editing.category || BLOG_CATEGORIES[0],
            excerpt: editing.excerpt || '',
            content: editing.content || '',
            featuredImage: editing.featuredImage || '',
            metaTitle: editing.metaTitle || '',
            metaDescription: editing.metaDescription || '',
            status: editing.status || 'draft',
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save article.');
      await loadPosts();
      setEditing(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(post: BlogPostItem) {
    if (!token) return;
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/admin/blog/${post.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadPosts();
      onChanged();
    }
  }

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/blog/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      onChanged();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Write SEO-structured articles, configure meta tags, and control draft/published state.
        </p>
        <button
          type="button"
          onClick={() => openForm()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Article
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading articles...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#10172A]">{post.title}</p>
                      <p className="font-mono text-xs text-slate-500">/blog/{post.slug}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{post.category}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStatus(post)}
                        className={`text-xs font-semibold capitalize ${
                          post.status === 'published' ? 'text-[#16A34A]' : 'text-amber-600'
                        }`}
                      >
                        {post.status}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openForm(post)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#4263EB] hover:bg-[#F5F7FB] rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-lg font-bold text-[#10172A]">
                {editing.id ? 'Edit Article' : 'Create Blog Article'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Article Title *</label>
                <input
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SEO Slug</label>
                <input
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="auto-generated-from-title"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  value={editing.category || BLOG_CATEGORIES[0]}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {BLOG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={editing.status || 'draft'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as 'draft' | 'published' })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Excerpt *</label>
              <textarea
                required
                rows={2}
                value={editing.excerpt || ''}
                onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Article Content *</label>
              <textarea
                required
                rows={8}
                value={editing.content || ''}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <ImageUploadField
              label="Featured Image"
              value={editing.featuredImage || ''}
              onChange={(url) => setEditing({ ...editing, featuredImage: url })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-semibold mb-1">SEO Meta Title</label>
                <input
                  value={editing.metaTitle || ''}
                  onChange={(e) => setEditing({ ...editing, metaTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SEO Meta Description</label>
                <input
                  value={editing.metaDescription || ''}
                  onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Article
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
