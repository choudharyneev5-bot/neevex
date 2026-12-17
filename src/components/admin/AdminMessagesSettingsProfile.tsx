import React, { useEffect, useState } from 'react';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { ContactMessageItem, SiteSettingsMap } from '../../types/models';

export function AdminMessagesTab() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch('/api/admin/messages', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setMessages(d.messages || []))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/messages/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading messages...</div>
      ) : messages.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No general contact messages received yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {messages.map((m) => (
            <div key={m.id} className="p-6 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-[#10172A]">{m.name}</span>
                  <span>·</span>
                  <span>{m.email}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="font-display text-base font-bold text-[#10172A]">{m.subject}</p>
                <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{m.message}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(m.id)}
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface SubscriberRow {
  id: number;
  email: string;
  createdAt: string;
}

export function AdminSubscribersTab() {
  const { token } = useAuth();
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch('/api/admin/subscribers', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setSubscribers(d.subscribers || []))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleDelete(id: number) {
    if (!token) return;
    const res = await fetch(`/api/admin/subscribers/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setSubscribers((prev) => prev.filter((s) => s.id !== id));
  }

  function handleExportCsv() {
    const safeCell = (val: unknown) => {
      const s = String(val ?? '');
      const neutralized = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };
    const header = 'ID,Email,Subscribed At';
    const rows = subscribers.map(
      (s) => `${s.id},${safeCell(s.email)},${safeCell(new Date(s.createdAt).toISOString())}`
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neevex-subscribers.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Newsletter subscribers collected from the NEEVEX footer and growth dispatch.
        </p>
        {subscribers.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#10172A] bg-white border border-slate-200 hover:bg-[#F5F7FB] rounded-lg"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading subscribers...</div>
        ) : subscribers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No newsletter subscribers yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Email Address</th>
                <th className="px-5 py-3">Subscribed On</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscribers.map((s) => (
                <tr key={s.id} className="hover:bg-[#F5F7FB]/60">
                  <td className="px-5 py-3 font-medium text-[#10172A]">{s.email}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      aria-label={`Remove ${s.email}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsTab() {
  const { token } = useAuth();
  const { settings, refreshSettings } = useSiteSettings();
  const [form, setForm] = useState<SiteSettingsMap>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload: Record<string, string> = {};
      for (const [k, v] of Object.entries(form)) {
        payload[k] = v ?? '';
      }
      const res = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Could not save settings.');
      await refreshSettings();
      setNotice('Website settings saved and applied live.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 max-w-3xl"
    >
      <div>
        <h2 className="font-display text-xl font-bold text-[#10172A]">Website Settings</h2>
        <p className="text-xs text-slate-500 mt-1">
          Configure agency branding, WhatsApp number, contact channels, and default SEO tags.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-slate-200 text-sm text-[#10172A]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Agency Name</label>
          <input
            value={form.agencyName || ''}
            onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Logo Wordmark Text</label>
          <input
            value={form.logoText || ''}
            onChange={(e) => setForm({ ...form, logoText: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Contact Email (receives inquiries)</label>
          <input
            type="email"
            value={form.contactEmail || ''}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            placeholder="agency@yourdomain.com"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            WhatsApp Number (country code + digits, e.g. 91XXXXXXXXXX)
          </label>
          <input
            value={form.whatsappNumber || ''}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            placeholder="91XXXXXXXXXX"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Display Phone Number</label>
          <input
            value={form.phoneNumber || ''}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">GA4 Measurement ID</label>
          <input
            value={form.gaMeasurementId || ''}
            onChange={(e) => setForm({ ...form, gaMeasurementId: e.target.value })}
            placeholder="G-XXXXXXXXXX"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Office Address</label>
        <input
          value={form.address || ''}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">LinkedIn URL</label>
          <input
            value={form.linkedinUrl || ''}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Instagram URL</label>
          <input
            value={form.instagramUrl || ''}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">X / Twitter URL</label>
          <input
            value={form.twitterUrl || ''}
            onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-4 pt-2 border-t border-slate-200">
        <div>
          <label className="block text-xs font-semibold mb-1">Default SEO Title</label>
          <input
            value={form.defaultSeoTitle || ''}
            onChange={(e) => setForm({ ...form, defaultSeoTitle: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Default SEO Meta Description</label>
          <textarea
            rows={2}
            value={form.defaultSeoDescription || ''}
            onChange={(e) => setForm({ ...form, defaultSeoDescription: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save Settings
      </button>
    </form>
  );
}

export function AdminProfileTab() {
  const { dbUser, token, refreshSession, signOut } = useAuth();
  const [name, setName] = useState(dbUser?.name || '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (dbUser?.name) setName(dbUser.name);
  }, [dbUser?.name]);

  async function handleUpdateName(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update profile.');
      await refreshSession();
      setNotice('Display name updated.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#10172A]">Admin Profile</h2>
        <p className="text-xs text-slate-500 mt-1">
          Authentication is secured via Google Sign-In and Firebase Auth.
        </p>
      </div>

      <div className="space-y-3 text-sm border-y border-slate-100 py-4">
        <div className="flex justify-between">
          <span className="text-slate-500">Email</span>
          <span className="font-medium text-[#10172A]">{dbUser?.email}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Role</span>
          <span className="font-semibold text-[#4263EB] capitalize">{dbUser?.role}</span>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-[#F5F7FB] border border-slate-200 text-xs text-[#10172A]">
          {notice}
        </div>
      )}

      <form onSubmit={handleUpdateName} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Display Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Update Name
          </button>
          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg"
          >
            Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
