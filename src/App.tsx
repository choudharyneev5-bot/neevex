import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { BlogPage } from './pages/BlogPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { ContactPage } from './pages/ContactPage';
import { LabsHubPage } from './pages/LabsHubPage';
import { AiLabPage } from './pages/AiLabPage';
import { JsonStudioPage } from './pages/JsonStudioPage';
import { Showcase3DPage } from './pages/Showcase3DPage';
import { ArcadeGamePage } from './pages/ArcadeGamePage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-[#10172A]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Please refresh the page to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] rounded-lg"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  return (
    <ErrorBoundary>
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 w-full bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-950 flex items-center justify-between gap-4"
        >
          <span>
            Demo Google Maps API key quota reached or unavailable. Set your own Google Maps API key in Settings &gt; Secrets to restore interactive Maps.
          </span>
          <button
            type="button"
            onClick={() => setGmpQuotaExceeded(false)}
            className="shrink-0 text-xs font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}
      <AuthProvider>
        <SiteSettingsProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:slug" element={<ServiceDetailPage />} />
              <Route path="/portfolio" element={<PortfolioPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/labs" element={<LabsHubPage />} />
              <Route path="/ai-lab" element={<AiLabPage />} />
              <Route path="/json-studio" element={<JsonStudioPage />} />
              <Route path="/showcase-3d" element={<Showcase3DPage />} />
              <Route path="/arcade" element={<ArcadeGamePage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </SiteSettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
