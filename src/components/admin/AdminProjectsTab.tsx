import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ProjectItem } from '../../types/models';
import { ImageUploadField } from './ImageUploadField';

const CATEGORIES = [
  'Website Development',
  'SEO',
  'Social Media',
  'Branding',
  'Performance Marketing',
];

export function AdminProjectsTab({ onChanged }: { onChanged: () => void }) {
  const { token } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<ProjectItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadProjects() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setProjects(data.projects || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, [token]);

  function openForm(item?: ProjectItem) {
    setError(null);
    setEditing(
      item
        ? { ...item }
        : {
            title: '',
            slug: '',
            category: CATEGORIES[0],
            description: '',
            challenge: '',
            solution: '',
            image: '',
            projectUrl: '',
            results: '',
            isDemo: false,
            isPublished: true,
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
        isEdit ? `/api/admin/projects/${editing.id}` : '/api/admin/projects',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: editing.title || '',
            slug: editing.slug || editing.title || '',
            category: editing.category || CATEGORIES[0],
            description: editing.description || '',
            challenge: editing.challenge || '',
            solution: editing.solution || '',
            image: editing.image || '',
            projectUrl: editing.projectUrl || '',
            results: editing.results || '',
            isDemo: Boolean(editing.isDemo),
            isPublished: editing.isPublished ?? true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save project.');
      await loadProjects();
      setEditing(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p: ProjectItem) {
    if (!token) return;
    const res = await fetch(`/api/admin/projects/${p.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isPublished: !p.isPublished }),
    });
    if (res.ok) {
      await loadProjects();
      onChanged();
    }
  }

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      onChanged();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Add, categorize, and publish verified client case studies or showcase builds.
        </p>
        <button
          type="button"
          onClick={() => openForm()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading portfolio...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Project Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Label</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3.5 font-semibold text-[#10172A]">{p.title}</td>
                    <td className="px-5 py-3.5 text-slate-600">{p.category}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {p.isDemo ? 'Demo Showcase' : 'Client Project'}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(p)}
                        className={`text-xs font-semibold ${
                          p.isPublished ? 'text-[#16A34A]' : 'text-slate-400'
                        }`}
                      >
                        {p.isPublished ? 'Published' : 'Unpublished'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openForm(p)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#4263EB] hover:bg-[#F5F7FB] rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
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
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-lg font-bold text-[#10172A]">
                {editing.id ? 'Edit Project' : 'Add Portfolio Project'}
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
                <label className="block text-xs font-semibold mb-1">Project Title *</label>
                <input
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  value={editing.category || CATEGORIES[0]}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                required
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Challenge</label>
                <textarea
                  rows={3}
                  value={editing.challenge || ''}
                  onChange={(e) => setEditing({ ...editing, challenge: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Solution</label>
                <textarea
                  rows={3}
                  value={editing.solution || ''}
                  onChange={(e) => setEditing({ ...editing, solution: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Verified Results / Outcome</label>
                <input
                  value={editing.results || ''}
                  onChange={(e) => setEditing({ ...editing, results: e.target.value })}
                  placeholder="e.g. +120% qualified inquiries over 6 months"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Live Project URL</label>
                <input
                  value={editing.projectUrl || ''}
                  onChange={(e) => setEditing({ ...editing, projectUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <ImageUploadField
              label="Thumbnail Image"
              value={editing.image || ''}
              onChange={(url) => setEditing({ ...editing, image: url })}
            />

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editing.isPublished ?? true}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                Published
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editing.isDemo ?? false}
                  onChange={(e) => setEditing({ ...editing, isDemo: e.target.checked })}
                />
                Mark as Illustrative Demo Showcase
              </label>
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
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
