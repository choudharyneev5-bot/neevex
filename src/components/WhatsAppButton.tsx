import { MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSiteSettings } from '../context/SiteSettingsContext';

export function buildWhatsAppUrl(rawNumber?: string, message?: string): string | null {
  const digits = (rawNumber || '').replace(/[^\d]/g, '');
  if (!digits || digits.length < 8) return null;
  const text = encodeURIComponent(
    message || 'Hello NEEVEX, I would like to discuss a digital growth project.'
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export function WhatsAppButton() {
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const whatsappHref = buildWhatsAppUrl(settings.whatsappNumber);

  if (whatsappHref) {
    return (
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm shadow-lg transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
      >
        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp Us</span>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => navigate('/contact')}
      aria-label="Contact NEEVEX for consultation"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#10172A] hover:bg-[#1E293B] text-white font-semibold text-sm shadow-lg transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4263EB]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline whitespace-nowrap">Book Consultation</span>
    </button>
  );
}
