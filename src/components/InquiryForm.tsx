import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { buildWhatsAppUrl } from './WhatsAppButton';

const SERVICE_OPTIONS = [
  'Search Engine Optimization (SEO)',
  'Social Media Marketing',
  'Google Ads',
  'Meta Ads',
  'Website Development',
  'Graphic Design and Branding',
  'Content Marketing',
  'Full-Funnel Growth Strategy',
];

const BUDGET_OPTIONS = [
  'Under $1,000 / ₹75k',
  '$1,000 – $3,000 / ₹75k – ₹2.5L',
  '$3,000 – $7,500 / ₹2.5L – ₹6L',
  '$7,500+ / ₹6L+',
  'Need Consultation to Scope',
];

interface InquiryFormProps {
  defaultService?: string;
  source?: string;
  title?: string;
  subtitle?: string;
}

export function InquiryForm({
  defaultService = '',
  source = 'website',
  title = 'Request Your Free Consultation',
  subtitle = 'Share your goals and timeline. Every inquiry is saved directly for our strategy team.',
}: InquiryFormProps) {
  const { settings } = useSiteSettings();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [service, setService] = useState(defaultService || SERVICE_OPTIONS[0]);
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [projectDescription, setProjectDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedState, setSubmittedState] = useState<{
    message: string;
    emailNotice?: string;
  } | null>(null);

  useEffect(() => {
    if (defaultService) {
      setService(defaultService);
    }
  }, [defaultService]);

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.agencyName || 'NEEVEX'}, I just submitted an inquiry for ${service}.`
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (projectDescription.trim().length < 10) {
      setError('Please include a brief description of your project (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          businessName: businessName.trim(),
          service,
          budget,
          projectDescription: projectDescription.trim(),
          source,
          websiteUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }

      setSubmittedState({
        message: 'Thank you. Your inquiry has been recorded and assigned to our team.',
        emailNotice: data.emailStatus?.message,
      });

      setFullName('');
      setEmail('');
      setPhone('');
      setBusinessName('');
      setProjectDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedState) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-7 h-7 text-[#16A34A] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-xl font-bold text-[#10172A]">
              Inquiry Received
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {submittedState.message}
            </p>
            {submittedState.emailNotice && (
              <p className="mt-2 text-xs text-slate-500">
                {submittedState.emailNotice}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSubmittedState(null)}
                className="px-4 py-2.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg transition-colors"
              >
                Submit Another Inquiry
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Continue on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="mb-6">
        <h3 className="font-display text-2xl font-bold text-[#10172A]">{title}</h3>
        <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="websiteUrl">Website URL</label>
        <input
          id="websiteUrl"
          name="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-[#202938] mb-1.5">
            Full Name *
          </label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Aarav Sharma"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-[#202938] mb-1.5">
            Work Email *
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-[#202938] mb-1.5">
            Phone Number *
          </label>
          <input
            id="phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98000 00000"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="businessName" className="block text-sm font-medium text-[#202938] mb-1.5">
            Business Name
          </label>
          <input
            id="businessName"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Your company or brand"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="service" className="block text-sm font-medium text-[#202938] mb-1.5">
            Service Required *
          </label>
          <select
            id="service"
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          >
            {SERVICE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="budget" className="block text-sm font-medium text-[#202938] mb-1.5">
            Estimated Budget *
          </label>
          <select
            id="budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
          >
            {BUDGET_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="projectDescription" className="block text-sm font-medium text-[#202938] mb-1.5">
          Project Details *
        </label>
        <textarea
          id="projectDescription"
          rows={4}
          required
          value={projectDescription}
          onChange={(e) => setProjectDescription(e.target.value)}
          placeholder="Tell us about your website, current marketing channels, and growth targets..."
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#202938] focus:outline-none focus:ring-2 focus:ring-[#4263EB] focus:border-transparent"
        />
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
        </button>

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#16A34A]" />
            Chat on WhatsApp
          </a>
        )}
      </div>
    </form>
  );
}
