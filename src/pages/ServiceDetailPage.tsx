import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronDown } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { InquiryForm } from '../components/InquiryForm';
import { ServiceItem } from '../types/models';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [service, setService] = useState<ServiceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/services/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error('Failed to load service');
        return res.json();
      })
      .then((data) => {
        if (data?.service) setService(data.service);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-5xl mx-auto px-4 py-20 space-y-6">
          <div className="h-10 w-2/3 bg-[#F5F7FB] rounded animate-pulse" />
          <div className="h-40 w-full bg-[#F5F7FB] rounded animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !service) {
    return (
      <PublicLayout>
        <SeoHead title="Service Not Found | NEEVEX" description="The requested service page could not be found." />
        <div className="max-w-3xl mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-3xl font-bold text-[#10172A]">Service not found</h1>
          <p className="mt-3 text-sm text-slate-600">
            This service page may have moved or is currently unpublished.
          </p>
          <Link
            to="/services"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to all services
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <SeoHead
        title={`${service.title} | NEEVEX`}
        description={service.shortSummary || service.description.slice(0, 155)}
        canonicalPath={`/services/${service.slug}`}
      />

      {/* Header */}
      <section className="bg-[#F5F7FB] border-b border-slate-200 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#10172A] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            All Services
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className={service.image ? 'lg:col-span-7' : 'lg:col-span-10'}>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A]">
                {service.title}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                {service.description}
              </p>
              <div className="mt-7">
                <a
                  href="#service-inquiry"
                  className="inline-flex items-center px-6 py-3 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg transition-colors"
                >
                  Inquire About {service.title}
                </a>
              </div>
            </div>

            {service.image && (
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white">
                  <SafeImage
                    src={service.image}
                    alt={service.title}
                    fallbackLabel={service.title}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Benefits & Deliverables */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="border border-slate-200 rounded-xl p-8">
            <h2 className="font-display text-2xl font-bold text-[#10172A] mb-5">
              Key Business Benefits
            </h2>
            <ul className="space-y-3.5">
              {(service.benefits || []).map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-[#202938]">
                  <CheckCircle2 className="w-5 h-5 text-[#4263EB] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-slate-200 rounded-xl p-8 bg-[#F5F7FB]/50">
            <h2 className="font-display text-2xl font-bold text-[#10172A] mb-5">
              Core Deliverables
            </h2>
            <ul className="space-y-3.5">
              {(service.deliverables || []).map((item, idx) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#202938]">
                  <span className="font-mono text-xs font-semibold text-[#4263EB] tabular-nums mt-0.5">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Our Process */}
      {service.processSteps && service.processSteps.length > 0 && (
        <section className="py-16 bg-[#F5F7FB] border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold text-[#10172A] mb-10">
              Our Execution Process
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {service.processSteps.map((step, i) => (
                <div key={step.title} className="border-t-2 border-[#10172A] pt-4">
                  <p className="font-mono text-xs font-semibold text-[#4263EB] tabular-nums">
                    Step {String(i + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-[#10172A]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQs */}
      {service.faqs && service.faqs.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10172A] mb-8">
              Service FAQs
            </h2>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {service.faqs.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={faq.question} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-display text-base font-semibold text-[#10172A]"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Service-specific Inquiry CTA */}
      <section id="service-inquiry" className="py-16 bg-[#F5F7FB] border-t border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <InquiryForm
            defaultService={service.title}
            source={`service:${service.slug}`}
            title={`Start a ${service.title} Project`}
            subtitle="Tell us about your current baseline and target goals to receive a tailored proposal."
          />
        </div>
      </section>
    </PublicLayout>
  );
}
