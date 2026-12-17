import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LeadItem, LeadStatus } from '../../types/models';

const STATUSES: ('All' | LeadStatus)[] = [
  'All',
  'New',
  'Contacted',
  'In Progress',
  'Converted',
  'Lost',
];

const STATUS_BADGE: Record<LeadStatus, string> = {
  New: 'text-[#4263EB]',
  Contacted: 'text-amber-700',
  'In Progress': 'text-[#805AD5]',
  Converted: 'text-[#16A34A]',
  Lost: 'text-red-600',
};

export function AdminLeadsTab({ onChanged }: { onChanged: () => void }) {
  const { token } = useAuth();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LeadStatus>('All');
  const [selected, setSelected] = useState<LeadItem | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<LeadStatus>('New');
  const [saving, setSaving] = useState(false);

  async function fetchLeads() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/leads', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load leads');
      setLeads(data.leads || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch leads');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLeads();
  }, [token]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const statusOk = statusFilter === 'All' || l.status === statusFilter;
      const queryOk =
        !q ||
        l.fullName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.businessName.toLowerCase().includes(q) ||
        l.service.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [leads, search, statusFilter]);

  function openLead(lead: LeadItem) {
    setSelected(lead);
    setStatusDraft(lead.status);
    setNotesDraft(lead.internalNotes || '');
  }

  async function handleSaveLead() {
    if (!selected || !token) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/leads/${selected.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: statusDraft,
          internalNotes: notesDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update lead');
      setLeads((prev) => prev.map((l) => (l.id === selected.id ? data.lead : l)));
      setSelected(data.lead);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setLeads((prev) => prev.filter((l) => l.id !== id));
      if (selected?.id === id) setSelected(null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete lead');
    }
  }

  async function handleExportCsv() {
    if (!token) return;
    const res = await fetch('/api/admin/leads/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neevex-leads.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#10172A] text-white'
                  : 'text-slate-600 hover:bg-[#F5F7FB]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, service..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#10172A] bg-white border border-slate-200 hover:bg-[#F5F7FB] rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading leads...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No leads match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Lead</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Budget</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#10172A]">{lead.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {lead.email}
                        {lead.businessName ? ` · ${lead.businessName}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                      {lead.phone}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{lead.service}</td>
                    <td className="px-5 py-3.5 text-slate-600">{lead.budget}</td>
                    <td className={`px-5 py-3.5 text-xs font-semibold ${STATUS_BADGE[lead.status]}`}>
                      {lead.status}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openLead(lead)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#4263EB] hover:bg-[#F5F7FB] rounded-lg"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(lead.id)}
                        aria-label={`Delete lead ${lead.fullName}`}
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

      {/* Lead Inspector Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-slate-200 p-6 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#10172A]">
                    {selected.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Submitted {new Date(selected.createdAt).toLocaleString()} · Source: {selected.source}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="font-medium text-[#10172A] break-all">{selected.email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="font-mono text-xs font-medium text-[#10172A] tabular-nums">
                    {selected.phone}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Business</p>
                  <p className="font-medium text-[#10172A]">
                    {selected.businessName || 'Not specified'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Budget</p>
                  <p className="font-medium text-[#10172A]">{selected.budget}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Service Requested</p>
                <p className="text-sm font-semibold text-[#4263EB]">{selected.service}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Project Brief</p>
                <div className="p-4 rounded-lg bg-[#F5F7FB] border border-slate-200 text-sm text-[#202938] whitespace-pre-wrap">
                  {selected.projectDescription}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202938] mb-1.5">
                  Pipeline Status
                </label>
                <select
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as LeadStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {STATUSES.filter((s) => s !== 'All').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202938] mb-1.5">
                  Internal Team Notes
                </label>
                <textarea
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Call summary, proposal links, follow-up reminders..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveLead}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-60 rounded-lg"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
