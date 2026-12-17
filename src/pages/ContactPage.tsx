import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Mail, MapPin, MessageCircle, Phone, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InquiryForm } from '../components/InquiryForm';
import { AgencyLocatorMap } from '../components/maps/AgencyLocatorMap';
import { buildWhatsAppUrl } from '../components/WhatsAppButton';
import { useSiteSettings } from '../context/SiteSettingsContext';

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const defaultService = searchParams.get('service') || '';
  const { settings } = useSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber);

  const [mode, setMode] = useState<'inquiry' | 'message'>('inquiry');
  const [msgName, setMsgName] = useState('');
  const [msgEmail, setMsgEmail] = useState('');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgBusy, setMsgBusy] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [msgSent, setMsgSent] = useState(false);

  async function handleQuickMessage(e: React.FormEvent) {
    e.preventDefault();
    setMsgError(null);
    setMsgBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: msgName.trim(),
          email: msgEmail.trim(),
          subject: msgSubject.trim(),
          message: msgBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setMsgSent(true);
      setMsgName('');
      setMsgEmail('');
      setMsgSubject('');
      setMsgBody('');
    } catch (err) {
      setMsgError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setMsgBusy(false);
    }
  }

  return (
    <PublicLayout>
      <SeoHead
        title="Contact NEEVEX — Get a Free Digital Marketing Consultation"
        description="Contact NEEVEX for SEO, Google Ads, Meta Ads, social media marketing, branding, or custom website development inquiries."
        canonicalPath="/contact"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#4263EB] mb-2">Contact Us</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A] max-w-3xl">
            Let’s build your growth roadmap.
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-2xl">
            Submit a detailed project inquiry for a free consultation, send a quick message, or connect directly via WhatsApp.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <div className="mb-6 flex items-center gap-1 p-1 bg-[#F5F7FB] border border-slate-200 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setMode('inquiry')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  mode === 'inquiry'
                    ? 'bg-white text-[#10172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#10172A]'
                }`}
              >
                Project Inquiry Form
              </button>
              <button
                type="button"
                onClick={() => setMode('message')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  mode === 'message'
                    ? 'bg-white text-[#10172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#10172A]'
                }`}
              >
                General Message
              </button>
            </div>

            {mode === 'inquiry' ? (
              <InquiryForm defaultService={defaultService} source="contact-page" />
            ) : msgSent ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8">
                <CheckCircle2 className="w-7 h-7 text-[#16A34A] mb-3" />
                <h3 className="font-display text-xl font-bold text-[#10172A]">
                  Message Sent
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Thank you for reaching out. Your message has been saved for our team.
                </p>
                <button
                  type="button"
                  onClick={() => setMsgSent(false)}
                  className="mt-5 px-4 py-2.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] rounded-lg"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleQuickMessage}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4"
              >
                <h3 className="font-display text-2xl font-bold text-[#10172A]">
                  Send a General Message
                </h3>
                {msgError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {msgError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="msgName" className="block text-sm font-medium mb-1.5">
                      Your Name *
                    </label>
                    <input
                      id="msgName"
                      type="text"
                      required
                      value={msgName}
                      onChange={(e) => setMsgName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="msgEmail" className="block text-sm font-medium mb-1.5">
                      Email *
                    </label>
                    <input
                      id="msgEmail"
                      type="email"
                      required
                      value={msgEmail}
                      onChange={(e) => setMsgEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="msgSubject" className="block text-sm font-medium mb-1.5">
                    Subject *
                  </label>
                  <input
                    id="msgSubject"
                    type="text"
                    required
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                  />
                </div>
                <div>
                  <label htmlFor="msgBody" className="block text-sm font-medium mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="msgBody"
                    rows={4}
                    required
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={msgBusy}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-60 rounded-lg"
                >
                  {msgBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send Message
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="border border-slate-200 rounded-xl p-7 bg-[#F5F7FB]">
              <h2 className="font-display text-xl font-bold text-[#10172A]">
                Consultation & Availability
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Every inquiry is reviewed directly by our digital strategy team within one business day.
              </p>

              <div className="mt-6 space-y-4 text-sm">
                {settings.contactEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-[#4263EB] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#10172A]">Direct Email</p>
                      <a
                        href={`mailto:${settings.contactEmail}`}
                        className="text-slate-600 hover:text-[#4263EB]"
                      >
                        {settings.contactEmail}
                      </a>
                    </div>
                  </div>
                )}

                {settings.phoneNumber && (
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-[#4263EB] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#10172A]">Phone</p>
                      <p className="text-slate-600">{settings.phoneNumber}</p>
                    </div>
                  </div>
                )}

                {settings.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#4263EB] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#10172A]">Office</p>
                      <p className="text-slate-600">{settings.address}</p>
                    </div>
                  </div>
                )}

                {!settings.contactEmail && !settings.phoneNumber && !settings.address && (
                  <div className="space-y-3 text-slate-600">
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-[#4263EB] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#10172A]">Online Consultations</p>
                        <p>Monday – Saturday · Remote strategy sessions worldwide</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {whatsappUrl && (
                <div className="mt-7 pt-6 border-t border-slate-200">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Start WhatsApp Conversation
                  </a>
                </div>
              )}
            </div>

            {(settings.linkedinUrl || settings.instagramUrl || settings.twitterUrl) && (
              <div className="border border-slate-200 rounded-xl p-7 bg-white">
                <h3 className="font-display text-base font-bold text-[#10172A] mb-3">
                  Social Profiles
                </h3>
                <div className="flex flex-wrap gap-3 text-sm font-medium">
                  {settings.linkedinUrl && (
                    <a
                      href={settings.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] hover:bg-slate-200 text-[#10172A]"
                    >
                      LinkedIn
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] hover:bg-slate-200 text-[#10172A]"
                    >
                      Instagram
                    </a>
                  )}
                  {settings.twitterUrl && (
                    <a
                      href={settings.twitterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] hover:bg-slate-200 text-[#10172A]"
                    >
                      X / Twitter
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F5F7FB] border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="text-sm font-semibold text-[#4263EB] mb-1.5">
              Interactive Location & Market Explorer
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#10172A]">
              Explore NEEVEX Regional Hubs or Look Up Your Target Market
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Select a regional strategy desk or use Google Places search to inspect local markets for your upcoming SEO and performance campaigns.
            </p>
          </div>
          <AgencyLocatorMap />
        </div>
      </section>
    </PublicLayout>
  );
}
