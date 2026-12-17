import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';

const ABOUT_IMAGE = '/src/assets/images/about_team_strategy_1795845057452.jpg';

export function AboutPage() {
  return (
    <PublicLayout>
      <SeoHead
        title="About NEEVEX — Our Mission, Vision & Growth Approach"
        description="Learn how NEEVEX combines strategic digital marketing, technical SEO, and modern web development to help ambitious businesses scale sustainably."
        canonicalPath="/about"
      />

      <section className="bg-white border-b border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#4263EB] mb-3">About NEEVEX</p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A]">
                Strategy, engineering, and performance marketing built as one system.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed">
                NEEVEX was founded to solve a common bottleneck: businesses invest in ads before fixing their website conversion flow, or launch a website without an acquisition plan. We align brand positioning, fast web development, SEO, and paid media under a single accountable team.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200">
                <SafeImage
                  src={ABOUT_IMAGE}
                  alt="NEEVEX digital strategists reviewing architecture and brand deliverables"
                  className="w-full h-full object-cover"
                  fallbackLabel="NEEVEX Agency"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 bg-[#F5F7FB] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <p className="font-mono text-xs font-semibold text-[#4263EB] mb-2">01. Our Mission</p>
            <h2 className="font-display text-2xl font-bold text-[#10172A]">
              Give growing businesses agency execution with measurable clarity
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              We help startups, SMBs, e-commerce teams, and local businesses establish credible digital storefronts and acquire qualified leads without opaque retainers or inflated vanity reporting.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <p className="font-mono text-xs font-semibold text-[#4263EB] mb-2">02. Our Vision</p>
            <h2 className="font-display text-2xl font-bold text-[#10172A]">
              Become the long-term digital growth partner behind category leaders
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              By bridging technical web craftsmanship with disciplined performance marketing, we aim to help our clients compound organic authority while scaling paid acquisition profitably.
            </p>
          </div>
        </div>
      </section>

      {/* Core Values & Approach */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#4263EB] mb-2">Core Values & Approach</p>
            <h2 className="font-display text-3xl font-bold text-[#10172A]">
              How we operate on every client engagement
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                title: 'Clarity Over Buzzwords',
                desc: 'Plain-spoken strategy documents, honest forecasts, and deliverables tied directly to lead quality.',
              },
              {
                title: 'Speed & Technical Craft',
                desc: 'Every website we ship is tested for mobile responsiveness, semantic SEO, and fast page transitions.',
              },
              {
                title: 'Full Client Ownership',
                desc: 'Your domain, codebase, GA4 property, and ad accounts remain 100% under your business control.',
              },
              {
                title: 'Iterative Testing',
                desc: 'We treat creatives, landing copy, and keyword bids as continuous experiments guided by real data.',
              },
            ].map((val) => (
              <div key={val.title} className="border-t-2 border-slate-200 pt-5">
                <h3 className="font-display text-lg font-bold text-[#10172A] flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#4263EB] shrink-0" />
                  {val.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 bg-[#10172A] text-white rounded-xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                Want to discuss your growth roadmap with NEEVEX?
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Schedule a complimentary discovery consultation tailored to your business model.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Get Free Consultation
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
