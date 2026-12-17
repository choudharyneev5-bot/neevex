import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { ServiceItem } from '../types/models';

export function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/services')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load services.');
        return res.json();
      })
      .then((data) => setServices(data.services || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load services.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <SeoHead
        title="Digital Marketing & Web Development Services | NEEVEX"
        description="Explore NEEVEX services: SEO, Social Media Marketing, Google Ads, Meta Ads, Website Development, Branding, and Content Marketing."
        canonicalPath="/services"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#4263EB] mb-2">Services</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A] max-w-3xl">
            Integrated capabilities designed to attract, convert, and retain customers.
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-2xl leading-relaxed">
            Select any discipline below to view deliverables, our execution workflow, and frequently asked questions.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-56 rounded-xl bg-[#F5F7FB] animate-pulse" />
              ))}
            </div>
          )}

          {error && (
            <div className="p-6 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && services.length === 0 && (
            <div className="p-10 text-center border border-slate-200 rounded-xl">
              <p className="text-sm text-slate-600">No published services are available yet.</p>
            </div>
          )}

          {!loading && !error && services.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {services.map((service, index) => (
                <article
                  key={service.id}
                  className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between"
                >
                  {service.image && (
                    <div className="aspect-[16/9] bg-slate-100 overflow-hidden border-b border-slate-200">
                      <SafeImage
                        src={service.image}
                        alt={service.title}
                        fallbackLabel={service.title}
                      />
                    </div>
                  )}
                  <div className="p-7 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="font-mono text-xs font-medium text-slate-500 tabular-nums mb-2">
                        {String(index + 1).padStart(2, '0')}. Capability
                      </p>
                      <h2 className="font-display text-2xl font-bold text-[#10172A]">
                        {service.title}
                      </h2>
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                        {service.shortSummary || service.description}
                      </p>
                      {service.deliverables?.length > 0 && (
                        <ul className="mt-5 space-y-1.5 text-xs text-slate-600">
                          {service.deliverables.slice(0, 3).map((d) => (
                            <li key={d} className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#4263EB]" />
                              {d}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                      <Link
                        to={`/services/${service.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4263EB] hover:text-[#3651C9]"
                      >
                        Service details
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/contact?service=${encodeURIComponent(service.title)}`}
                        className="text-sm font-medium text-[#10172A] hover:text-[#4263EB]"
                      >
                        Request quote
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
