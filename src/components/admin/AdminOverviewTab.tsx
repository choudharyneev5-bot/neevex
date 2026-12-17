import { AdminOverviewData } from '../../types/models';

interface AdminOverviewTabProps {
  data: AdminOverviewData | null;
  loading: boolean;
  onNavigateTab: (tab: string) => void;
}

export function AdminOverviewTab({
  data,
  loading,
  onNavigateTab,
}: AdminOverviewTabProps) {
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const maxMonthly = Math.max(1, ...data.monthlyAnalytics.map((m) => m.inquiries));

  const kpis = [
    { label: 'Total Leads', value: data.totalLeads, tab: 'leads' },
    { label: 'New Inquiries', value: data.newLeads, tab: 'leads' },
    { label: 'Contacted', value: data.contactedLeads, tab: 'leads' },
    { label: 'Converted Clients', value: data.convertedLeads, tab: 'leads' },
    { label: 'Lost Leads', value: data.lostLeads, tab: 'leads' },
    { label: 'Portfolio Projects', value: data.totalProjects, tab: 'projects' },
    { label: 'Blog Articles', value: data.totalBlogPosts, tab: 'blog' },
    { label: 'Published Services', value: data.totalServices, tab: 'services' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigateTab(kpi.tab)}
            className="text-left p-5 bg-white border border-slate-200 rounded-xl hover:border-[#4263EB]/60 transition-colors"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#10172A] tabular-nums">
              {kpi.value}
            </p>
          </button>
        ))}
      </div>

      {/* Monthly Inquiry Analytics Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#10172A]">
              Monthly Inquiry Volume
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lead submissions recorded in PostgreSQL over the last 6 months
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Total: {data.totalLeads}
          </span>
        </div>

        <div className="h-52 flex items-end gap-4 pt-6 border-b border-slate-200 pb-2">
          {data.monthlyAnalytics.map((item) => {
            const pct = Math.round((item.inquiries / maxMonthly) * 100);
            return (
              <div key={item.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="font-mono text-xs font-semibold text-[#10172A] tabular-nums">
                  {item.inquiries}
                </span>
                <div className="w-full max-w-[48px] bg-[#F5F7FB] rounded-t-md h-36 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#4263EB] rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.max(item.inquiries > 0 ? 12 : 4, pct)}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 whitespace-nowrap">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Leads Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#10172A]">
            Recent Inquiries
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('leads')}
            className="text-xs font-semibold text-[#4263EB] hover:text-[#3651C9]"
          >
            Manage all leads
          </button>
        </div>

        {data.recentLeads.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No inquiries submitted yet. Inquiries submitted on the public site will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Budget</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F5F7FB]/60">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#10172A]">{lead.fullName}</p>
                      <p className="text-xs text-slate-500">{lead.email}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{lead.service}</td>
                    <td className="px-5 py-3 text-slate-600">{lead.budget}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#4263EB]">
                      {lead.status}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
