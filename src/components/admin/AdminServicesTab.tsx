import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ServiceItem } from '../../types/models';
import { ImageUploadField } from './ImageUploadField';

export function AdminServicesTab({ onChanged }: { onChanged: () => void }) {
  const { token } = useAuth();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<ServiceItem> | null>(null);
  const [benefitsText, setBenefitsText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadServices() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/services', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setServices(data.services || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, [token]);

  function openForm(item?: ServiceItem) {
    setError(null);
    if (item) {
      setEditing(item);
      setBenefitsText((item.benefits || []).join('\n'));
      setDeliverablesText((item.deliverables || []).join('\n'));
    } else {
      setEditing({
        title: '',
        slug: '',
        shortSummary: '',
        description: '',
        image: '',
        isPublished: true,
        sortOrder: services.length + 1,
        processSteps: [],
        faqs: [],
      });
      setBenefitsText('');
      setDeliverablesText('');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !token) return;
    setSaving(true);
    setError(null);

    const payload = {
      title: editing.title || '',
      slug: editing.slug || editing.title || '',
      shortSummary: editing.shortSummary || '',
      description: editing.description || '',
      benefits: benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
      deliverables: deliverablesText.split('\n').map((s) => s.trim()).filter(Boolean),
      processSteps: editing.processSteps || [],
      faqs: editing.faqs || [],
      image: editing.image || '',
      isPublished: editing.isPublished ?? true,
      sortOrder: Number(editing.sortOrder ?? 0),
    };

    try {
      const isEdit = Boolean(editing.id);
      const res = await fetch(
        isEdit ? `/api/admin/services/${editing.id}` : '/api/admin/services',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save service.');
      await loadServices();
      setEditing(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: ServiceItem) {
    if (!token) return;
    const res = await fetch(`/api/admin/services/${item.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isPublished: !item.isPublished }),
    });
    if (res.ok) {
      await loadServices();
      onChanged();
    }
  }

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/services/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      onChanged();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Manage published agency disciplines, deliverables, and service page media.
        </p>
        <button
          type="button"
          onClick={() => openForm()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading services...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Slug</th>
                  <th className="px-5 py-3">Visibility</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums">{s.sortOrder}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#10172A]">{s.title}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">/{s.slug}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => togglePublish(s)}
                        className={`text-xs font-semibold ${
                          s.isPublished ? 'text-[#16A34A]' : 'text-slate-400'
                        }`}
                      >
                        {s.isPublished ? 'Published' : 'Unpublished'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openForm(s)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#4263EB] hover:bg-[#F5F7FB] rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        aria-label={`Delete ${s.title}`}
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
                {editing.id ? 'Edit Service' : 'Add New Service'}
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
                <label className="block text-xs font-semibold mb-1">Title *</label>
                <input
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">URL Slug</label>
                <input
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="auto-generated-from-title"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Short Summary</label>
              <input
                value={editing.shortSummary || ''}
                onChange={(e) => setEditing({ ...editing, shortSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Full Description *</label>
              <textarea
                required
                rows={4}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Key Benefits (one per line)
                </label>
                <textarea
                  rows={4}
                  value={benefitsText}
                  onChange={(e) => setBenefitsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Deliverables (one per line)
                </label>
                <textarea
                  rows={4}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">Execution Process Steps</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      processSteps: [
                        ...(editing.processSteps || []),
                        { title: '', description: '' },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-[#4263EB] hover:underline"
                >
                  + Add Step
                </button>
              </div>
              {(editing.processSteps || []).map((step, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                  <input
                    placeholder="Step title"
                    value={step.title}
                    onChange={(e) => {
                      const next = [...(editing.processSteps || [])];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setEditing({ ...editing, processSteps: next });
                    }}
                    className="sm:col-span-4 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    placeholder="Step description"
                    value={step.description}
                    onChange={(e) => {
                      const next = [...(editing.processSteps || [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setEditing({ ...editing, processSteps: next });
                    }}
                    className="sm:col-span-7 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (editing.processSteps || []).filter((_, i) => i !== idx);
                      setEditing({ ...editing, processSteps: next });
                    }}
                    className="sm:col-span-1 p-1.5 text-slate-400 hover:text-red-600"
                    aria-label="Remove step"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">Service FAQs</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      faqs: [...(editing.faqs || []), { question: '', answer: '' }],
                    })
                  }
                  className="text-xs font-semibold text-[#4263EB] hover:underline"
                >
                  + Add FAQ
                </button>
              </div>
              {(editing.faqs || []).map((faq, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                  <input
                    placeholder="Question"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...(editing.faqs || [])];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setEditing({ ...editing, faqs: next });
                    }}
                    className="sm:col-span-5 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    placeholder="Answer"
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...(editing.faqs || [])];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setEditing({ ...editing, faqs: next });
                    }}
                    className="sm:col-span-6 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (editing.faqs || []).filter((_, i) => i !== idx);
                      setEditing({ ...editing, faqs: next });
                    }}
                    className="sm:col-span-1 p-1.5 text-slate-400 hover:text-red-600"
                    aria-label="Remove FAQ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <ImageUploadField
              label="Service Image"
              value={editing.image || ''}
              onChange={(url) => setEditing({ ...editing, image: url })}
            />

            <div className="grid grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1">Sort Order</label>
                <input
                  type="number"
                  value={editing.sortOrder ?? 0}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium pt-5">
                <input
                  type="checkbox"
                  checked={editing.isPublished ?? true}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                Published on public site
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
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
