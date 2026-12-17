import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  MailCheck,
  Menu,
  MessageSquareQuote,
  Settings,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SeoHead } from '../../components/SeoHead';
import { AdminOverviewData } from '../../types/models';
import { AdminOverviewTab } from '../../components/admin/AdminOverviewTab';
import { AdminLeadsTab } from '../../components/admin/AdminLeadsTab';
import { AdminServicesTab } from '../../components/admin/AdminServicesTab';
import { AdminProjectsTab } from '../../components/admin/AdminProjectsTab';
import { AdminBlogTab } from '../../components/admin/AdminBlogTab';
import { AdminTestimonialsTab } from '../../components/admin/AdminTestimonialsTab';
import {
  AdminMessagesTab,
  AdminProfileTab,
  AdminSettingsTab,
  AdminSubscribersTab,
} from '../../components/admin/AdminMessagesSettingsProfile';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads & CRM', icon: Users },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'projects', label: 'Portfolio', icon: FolderKanban },
  { id: 'blog', label: 'Blog Posts', icon: FileText },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'subscribers', label: 'Subscribers', icon: MailCheck },
  { id: 'settings', label: 'Site Settings', icon: Settings },
  { id: 'profile', label: 'Profile', icon: UserCircle },
];

export function AdminDashboardPage() {
  const { dbUser, token, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setOverviewLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (dbUser?.role === 'admin' && token) {
      loadOverview();
    }
  }, [dbUser, token, loadOverview]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center text-sm text-slate-600">
        Verifying administrator session...
      </div>
    );
  }

  if (!dbUser || dbUser.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  const activeLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex">
      <SeoHead
        title={`${activeLabel} — NEEVEX Admin`}
        description="NEEVEX administration dashboard."
      />

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#10172A] text-slate-300 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
            <Link to="/" className="font-display text-lg font-bold text-white tracking-tight">
              NEEVEX
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#4263EB] text-white'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-white truncate">{dbUser.name}</p>
            <p className="text-xs text-slate-400 truncate">{dbUser.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2">
              <span>Admin</span>
              <span>/</span>
              <span className="font-semibold text-[#10172A]">{activeLabel}</span>
            </div>
          </div>

          <Link
            to="/"
            className="px-3.5 py-1.5 text-xs font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            View Live Site
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverviewTab
              data={overview}
              loading={overviewLoading}
              onNavigateTab={setActiveTab}
            />
          )}
          {activeTab === 'leads' && <AdminLeadsTab onChanged={loadOverview} />}
          {activeTab === 'services' && <AdminServicesTab onChanged={loadOverview} />}
          {activeTab === 'projects' && <AdminProjectsTab onChanged={loadOverview} />}
          {activeTab === 'blog' && <AdminBlogTab onChanged={loadOverview} />}
          {activeTab === 'testimonials' && <AdminTestimonialsTab />}
          {activeTab === 'messages' && <AdminMessagesTab />}
          {activeTab === 'subscribers' && <AdminSubscribersTab />}
          {activeTab === 'settings' && <AdminSettingsTab />}
          {activeTab === 'profile' && <AdminProfileTab />}
        </main>
      </div>
    </div>
  );
}
