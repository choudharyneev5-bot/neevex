import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  FileJson,
  Gamepad2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';

const LAB_MODULES = [
  {
    title: 'AI Strategy & Brand Audio Lab',
    description:
      'Consult the Gemini growth strategist with optional live Google Search grounding citations, plus compose and export royalty-free Web Audio brand loops as WAV.',
    to: '/ai-lab',
    cta: 'Open AI & Audio Lab',
    icon: Sparkles,
    accent: 'bg-[#4263EB]/10 text-[#4263EB]',
  },
  {
    title: 'Universal File-to-JSON Studio',
    description:
      'Convert CSV, TSV, JSONL, XML, INI/ENV, Markdown, code, or any uploaded files into structured JSON, or export NEEVEX workspace catalogs cleanly.',
    to: '/json-studio',
    cta: 'Open JSON Studio',
    icon: FileJson,
    accent: 'bg-emerald-500/10 text-emerald-700',
  },
  {
    title: 'Kinetic Growth Pavilion (3D)',
    description:
      'Inspect an interactive 8-part architectural WebGL sculpture with PBR finishes, explode kinematics, camera presets, and PNG snapshot export.',
    to: '/showcase-3d',
    cta: 'Launch 3D Showcase',
    icon: Box,
    accent: 'bg-[#805AD5]/10 text-[#805AD5]',
  },
  {
    title: 'Signal Runner (3D Arcade)',
    description:
      'Pilot a composite WebGL craft across 5 telemetry waves with procedural SFX, Shield Pulse defense, and Firestore score history.',
    to: '/arcade',
    cta: 'Play Signal Runner',
    icon: Gamepad2,
    accent: 'bg-sky-500/10 text-sky-700',
  },
  {
    title: 'Google Maps Regional Explorer',
    description:
      'Search regional service areas with Google Places Autocomplete and interactive Map markers integrated right into our Contact workflow.',
    to: '/contact#regional-map',
    cta: 'Explore Service Map',
    icon: MapPin,
    accent: 'bg-amber-500/10 text-amber-700',
  },
];

export function LabsHubPage() {
  return (
    <PublicLayout>
      <SeoHead
        title="NEEVEX Interactive Labs — AI, 3D WebGL, Audio, JSON & Maps"
        description="Explore NEEVEX interactive tools including our Gemini Strategy Chat, Universal File-to-JSON Studio, 3D Architectural Pavilion, Signal Runner Game, and Regional Explorer."
      />

      <section className="bg-[#10172A] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            NEEVEX Engineering & Creative Suite
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            Interactive Labs & Digital Utilities
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Built directly into the NEEVEX platform to help founders plan campaigns, convert data files to JSON, prototype brand audio, and experience real-time 3D web engineering.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F5F7FB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LAB_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h2 className="mt-5 font-display text-xl font-bold text-[#10172A]">
                      {item.title}
                    </h2>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <Link
                      to={item.to}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#4263EB] hover:text-[#3651C9] transition-colors"
                    >
                      {item.cta}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
