import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TestimonialItem } from '../../types/models';

export function AdminTestimonialsTab() {
  const { token } = useAuth();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<TestimonialItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadTestimonials() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/testimonials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setItems(data.testimonials || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTestimonials();
  }, [token]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !token) return;
    setSaving(true);
    setError(null);
    try {
      const isEdit = Boolean(editing.id);
      const res = await fetch(
        isEdit ? `/api/admin/testimonials/${editing.id}` : '/api/admin/testimonials',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            clientName: editing.clientName || '',
            designation: editing.designation || '',
            company: editing.company || '',
            review: editing.review || '',
            rating: Number(editing.rating ?? 5),
            image: editing.image || '',
            isDemo: Boolean(editing.isDemo),
            isPublished: editing.isPublished ?? true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save testimonial.');
      await loadTestimonials();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(t: TestimonialItem) {
    if (!token) return;
    const res = await fetch(`/api/admin/testimonials/${t.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isPublished: !t.isPublished }),
    });
    if (res.ok) loadTestimonials();
  }

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/testimonials/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setItems((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Manage real, attributable client testimonials displayed on the NEEVEX homepage.
        </p>
        <button
          type="button"
          onClick={() =>
            setEditing({
              clientName: '',
              designation: '',
              company: '',
              review: '',
              rating: 5,
              isDemo: false,
              isPublished: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Testimonial
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading testimonials...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Review</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#10172A]">{t.clientName}</p>
                      <p className="text-xs text-slate-500">
                        {t.designation}
                        {t.company ? ` · ${t.company}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 max-w-md truncate">{t.review}</td>
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums">{t.rating}/5</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(t)}
                        className={`text-xs font-semibold ${
                          t.isPublished ? 'text-[#16A34A]' : 'text-slate-400'
                        }`}
                      >
                        {t.isPublished ? 'Published' : 'Unpublished'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...t })}
                        className="px-3 py-1.5 text-xs font-semibold text-[#4263EB] hover:bg-[#F5F7FB] rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id)}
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
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-lg font-bold text-[#10172A]">
                {editing.id ? 'Edit Testimonial' : 'Add Testimonial'}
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

            <div>
              <label className="block text-xs font-semibold mb-1">Client Name *</label>
              <input
                required
                value={editing.clientName || ''}
                onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Role / Designation *</label>
                <input
                  required
                  value={editing.designation || ''}
                  onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Company</label>
                <input
                  value={editing.company || ''}
                  onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Review Quote *</label>
              <textarea
                required
                rows={4}
                value={editing.review || ''}
                onChange={(e) => setEditing({ ...editing, review: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1">Rating (1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={editing.rating ?? 5}
                  onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-sm pt-5">
                <input
                  type="checkbox"
                  checked={editing.isPublished ?? true}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                Published
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.isDemo ?? false}
                onChange={(e) => setEditing({ ...editing, isDemo: e.target.checked })}
              />
              Label as sample format
            </label>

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
                Save Testimonial
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
