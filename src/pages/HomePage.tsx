import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ChevronDown, Check, Loader2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { ProjectItem, ServiceItem, TestimonialItem } from '../types/models';

const HERO_IMAGE = '/src/assets/images/hero_agency_studio_1795845056836.jpg';
const ABOUT_IMAGE = '/src/assets/images/about_team_strategy_1795845057452.jpg';

const HOME_FAQS = [
  {
    q: 'What types of businesses does NEEVEX work with?',
    a: 'We partner with startups, small and medium-sized businesses, e-commerce brands, local service providers, and personal brands looking to build measurable online traction.',
  },
  {
    q: 'How soon can we launch after the free consultation?',
    a: 'Following discovery and scope alignment, marketing audits and campaign architectures typically begin within 5 business days, while custom website sprints kick off immediately with wireframing.',
  },
  {
    q: 'Do you offer standalone services or full-funnel retainers?',
    a: 'Both. You can engage NEEVEX for a single discipline such as Website Development or SEO, or combine paid acquisition, content, and web conversion optimization into one unified roadmap.',
  },
  {
    q: 'Will we own our website code, ad accounts, and analytics?',
    a: 'Yes. Every client retains full ownership of their domain, website repository, Google Ads, Meta Business Manager, and Google Analytics accounts.',
  },
];

const AUDIENCE_SEGMENTS = [
  { label: 'Startups', detail: 'Go-to-market positioning & launch funnels' },
  { label: 'E-Commerce', detail: 'Storefront UX, Meta Ads & Shopping ROI' },
  { label: 'SMBs', detail: 'Search authority & consistent lead flow' },
  { label: 'Local Businesses', detail: 'Local SEO, maps visibility & WhatsApp leads' },
  { label: 'Personal Brands', detail: 'Editorial websites & audience growth' },
];

export function HomePage() {
  const { settings } = useSiteSettings();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterFeedback, setNewsletterFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/services').then((r) => r.json()),
      fetch('/api/projects').then((r) => r.json()),
      fetch('/api/testimonials').then((r) => r.json()),
    ])
      .then(([sData, pData, tData]) => {
        if (!active) return;
        setServices(sData.services || []);
        setProjects((pData.projects || []).slice(0, 3));
        setTestimonials((tData.testimonials || []).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleNewsletterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNewsletterFeedback(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      setNewsletterFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    setNewsletterBusy(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not subscribe.');
      setNewsletterFeedback({ type: 'success', text: data.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Subscription failed.',
      });
    } finally {
      setNewsletterBusy(false);
    }
  }

  return (
    <PublicLayout>
      <SeoHead
        title={
          settings.defaultSeoTitle ||
          'NEEVEX — Digital Marketing & Web Development Agency'
        }
        description={
          settings.defaultSeoDescription ||
          'From strategic digital marketing to powerful website experiences, Neevex helps businesses build their online presence and achieve sustainable growth.'
        }
        canonicalPath="/"
      />

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-[#4263EB] tracking-wide mb-4">
                Digital Marketing & Web Development Agency
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#10172A]">
                Grow Your Business. Dominate The Digital World.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                From strategic digital marketing to powerful website experiences, Neevex helps businesses build their online presence and achieve sustainable growth.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg transition-colors whitespace-nowrap"
                >
                  Get Free Consultation
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap"
                >
                  Explore Our Services
                </Link>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] lg:min-h-[440px] rounded-xl overflow-hidden border border-slate-200 bg-[#F5F7FB]">
                <SafeImage
                  src={HERO_IMAGE}
                  alt="NEEVEX digital marketing and web architecture studio team"
                  className="w-full h-full object-cover"
                  fallbackLabel="NEEVEX Studio"
                  fallbackCategory="Digital Growth & Web Engineering"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Trusted Introduction Strip */}
      <section className="bg-[#F5F7FB] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {AUDIENCE_SEGMENTS.map((seg) => (
              <div key={seg.label} className="border-t border-slate-300/80 pt-3">
                <p className="font-display text-sm font-bold text-[#10172A]">{seg.label}</p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{seg.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Services Overview */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#4263EB] mb-2">Core Capabilities</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
                Full-funnel marketing and engineering under one roof
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4263EB] hover:text-[#3651C9] whitespace-nowrap"
            >
              View all services
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-48 rounded-xl border border-slate-200 bg-[#F5F7FB] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service, idx) => (
                <Link
                  key={service.id}
                  to={`/services/${service.slug}`}
                  className={`group flex flex-col justify-between p-7 rounded-xl border border-slate-200 bg-white hover:border-[#4263EB]/60 transition-colors ${
                    idx === 0 ? 'md:col-span-2 lg:col-span-2 bg-[#F5F7FB]/60' : ''
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs font-medium text-slate-500 tabular-nums mb-3">
                      {String(idx + 1).padStart(2, '0')}. Service Discipline
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#10172A] group-hover:text-[#4263EB] transition-colors">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {service.shortSummary || service.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-[#10172A] group-hover:text-[#4263EB]">
                    <span>Explore deliverables</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. About Neevex & 4. Why Choose Us */}
      <section className="py-20 bg-[#F5F7FB] border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-white">
                <SafeImage
                  src={ABOUT_IMAGE}
                  alt="NEEVEX strategists collaborating on client digital growth blueprints"
                  className="w-full h-full object-cover"
                  fallbackLabel="Strategy & Execution"
                  fallbackCategory="About NEEVEX"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#4263EB] mb-2">About NEEVEX</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
                Built for measurable customer acquisition, never vanity metrics
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Many agencies separate brand design, web engineering, and paid advertising into disconnected silos. NEEVEX unites technical website speed, search architecture, and performance marketing into one accountable growth system.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    title: 'Conversion-First Engineering',
                    desc: 'Fast, responsive landing experiences built to capture leads and WhatsApp inquiries cleanly.',
                  },
                  {
                    title: 'Accountable Execution',
                    desc: 'Direct communication, clear deliverables, and full ownership of your ad accounts and assets.',
                  },
                  {
                    title: 'Search & Paid Alignment',
                    desc: 'Organic SEO structure and paid campaigns reinforce each other to lower acquisition costs.',
                  },
                  {
                    title: 'Tailored to Your Stage',
                    desc: 'Focused roadmaps designed for startups, local operators, and scaling e-commerce teams.',
                  },
                ].map((item) => (
                  <div key={item.title} className="pt-4 border-t border-slate-300/80">
                    <h3 className="font-display text-base font-bold text-[#10172A] flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#4263EB] shrink-0" />
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#10172A] hover:text-[#4263EB]"
                >
                  Read our mission and approach
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Our Working Process */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#4263EB] mb-2">How We Work</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
              A disciplined four-step growth workflow
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                title: 'Discovery & Audit',
                text: 'We evaluate your current website, search footprint, competitors, and unit economics before proposing tactics.',
              },
              {
                step: '02',
                title: 'Strategy Architecture',
                text: 'You receive a clear channel roadmap covering messaging, landing pages, SEO structure, and ad budgets.',
              },
              {
                step: '03',
                title: 'Build & Launch',
                text: 'Our design, engineering, and media teams ship fast pages, creative assets, and clean tracking instrumentation.',
              },
              {
                step: '04',
                title: 'Optimize & Scale',
                text: 'We prune wasted spend, test landing headlines, and scale campaigns based on qualified pipeline.',
              },
            ].map((item) => (
              <div key={item.step} className="border-t-2 border-[#10172A] pt-5">
                <span className="font-mono text-xs font-semibold text-[#4263EB] tabular-nums">
                  {item.step}.
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-[#10172A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Featured Projects */}
      <section className="py-20 bg-[#F5F7FB] border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#4263EB] mb-2">Selected Work</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
                Featured digital builds and growth systems
              </h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4263EB] hover:text-[#3651C9] whitespace-nowrap"
            >
              Explore full portfolio
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {projects.map((project) => (
              <article
                key={project.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={project.image}
                    alt={project.title}
                    fallbackLabel={project.title}
                    fallbackCategory={project.category}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-[#4263EB]">{project.category}</span>
                      {project.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Illustrative Demo Showcase</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#10172A] leading-snug">
                      {project.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {project.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <Link
                      to="/portfolio"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#10172A] hover:text-[#4263EB]"
                    >
                      Inspect project details
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Client Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#4263EB] mb-2">Client Perspectives</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
              Structured around client outcomes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="p-7 rounded-xl border border-slate-200 bg-white flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500 mb-4 flex items-center gap-2">
                    <span className="font-mono tabular-nums font-medium text-[#10172A]">
                      {t.rating}.0 / 5.0
                    </span>
                    {t.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Sample Format</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-[#202938] leading-relaxed">“{t.review}”</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="font-display text-sm font-bold text-[#10172A]">
                    {t.clientName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.designation}
                    {t.company ? ` · ${t.company}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ Section */}
      <section className="py-20 bg-[#F5F7FB] border-y border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-sm font-semibold text-[#4263EB] mb-2">Common Questions</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#10172A]">
              Frequently asked questions
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl px-6">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left font-display text-base font-semibold text-[#10172A]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Strong Conversion CTA + Newsletter */}
      <section className="py-20 bg-[#10172A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Ready to turn your website and campaigns into a predictable growth engine?
              </h2>
              <p className="mt-4 text-base text-slate-300 max-w-2xl leading-relaxed">
                Book a free consultation to review your current website, search visibility, and paid acquisition roadmap with our team.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg transition-colors whitespace-nowrap"
                >
                  Get Free Consultation
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center px-6 py-3.5 text-sm font-semibold text-white border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  View Portfolio
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#162038] border border-slate-700/80 rounded-xl p-6 sm:p-8">
              <h3 className="font-display text-lg font-bold text-white">
                Digital Growth Dispatch
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Receive practical SEO, paid acquisition, and web conversion notes from NEEVEX.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-[#10172A] border border-slate-700 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                />
                <button
                  type="submit"
                  disabled={newsletterBusy}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  {newsletterBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Subscribe
                </button>
              </form>
              {newsletterFeedback && (
                <p
                  className={`mt-3 text-xs ${
                    newsletterFeedback.type === 'success' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {newsletterFeedback.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
