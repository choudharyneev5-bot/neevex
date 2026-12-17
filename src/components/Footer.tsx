import { Link } from 'react-router-dom';
import { useSiteSettings } from '../context/SiteSettingsContext';

export function Footer() {
  const { settings } = useSiteSettings();
  const brandName = settings.agencyName || 'NEEVEX';
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#10172A] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link
              to="/"
              className="font-display text-xl font-bold tracking-tight text-white"
            >
              {brandName}
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400 max-w-xs">
              Strategic digital marketing and high-performance web development engineered for sustainable business growth.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/portfolio" className="hover:text-white transition-colors">
                  Portfolio
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-white transition-colors">
                  Insights & Blog
                </Link>
              </li>
              <li>
                <Link to="/labs" className="hover:text-white transition-colors">
                  Interactive Labs
                </Link>
              </li>
              <li>
                <Link to="/json-studio" className="hover:text-white transition-colors">
                  File-to-JSON Studio
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Core Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services/seo" className="hover:text-white transition-colors">
                  Search Engine Optimization
                </Link>
              </li>
              <li>
                <Link to="/services/website-development" className="hover:text-white transition-colors">
                  Website Development
                </Link>
              </li>
              <li>
                <Link to="/services/google-ads" className="hover:text-white transition-colors">
                  Google Ads Management
                </Link>
              </li>
              <li>
                <Link to="/services/meta-ads" className="hover:text-white transition-colors">
                  Meta Ads Acquisition
                </Link>
              </li>
              <li>
                <Link to="/services/social-media-marketing" className="hover:text-white transition-colors">
                  Social Media Marketing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Contact & Channels
            </h3>
            <div className="space-y-2.5 text-sm text-slate-400">
              {settings.contactEmail && (
                <p>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="hover:text-white transition-colors"
                  >
                    {settings.contactEmail}
                  </a>
                </p>
              )}

              {settings.phoneNumber && <p>{settings.phoneNumber}</p>}
              {settings.address && <p>{settings.address}</p>}

              {!settings.contactEmail && !settings.phoneNumber && (
                <p>
                  <Link to="/contact" className="text-slate-300 hover:text-white transition-colors">
                    Schedule a Free Strategy Call →
                  </Link>
                </p>
              )}

              <div className="flex items-center gap-4 pt-2">
                {settings.linkedinUrl && (
                  <a
                    href={settings.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    LinkedIn
                  </a>
                )}
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {settings.twitterUrl && (
                  <a
                    href={settings.twitterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    X / Twitter
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {year} {brandName}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </a>
            <Link to="/admin/login" className="hover:text-white transition-colors">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
