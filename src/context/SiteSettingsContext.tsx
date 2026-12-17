import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SiteSettingsMap } from '../types/models';

interface SiteSettingsContextValue {
  settings: SiteSettingsMap;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS: SiteSettingsMap = {
  agencyName: 'NEEVEX',
  logoText: 'NEEVEX',
  contactEmail: '',
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '',
  phoneNumber: '',
  address: '',
  linkedinUrl: '',
  instagramUrl: '',
  twitterUrl: '',
  defaultSeoTitle: 'NEEVEX — Digital Marketing & Web Development Agency',
  defaultSeoDescription:
    'From strategic digital marketing to powerful website experiences, Neevex helps businesses build their online presence and achieve sustainable growth.',
  gaMeasurementId: '',
};

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettingsMap>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/site-settings');
      if (res.ok) {
        const data = await res.json();
        setSettings((prev) => ({ ...prev, ...(data.settings || {}) }));
      }
    } catch {
      // Keep default settings if network fetch fails
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  // Inject Google Analytics 4 only if a valid Measurement ID (G-...) is configured
  useEffect(() => {
    const gaId = settings.gaMeasurementId?.trim();
    if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;

    const existing = document.getElementById('neevex-ga4-script');
    if (existing) return;

    const script = document.createElement('script');
    script.id = 'neevex-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    const inline = document.createElement('script');
    inline.id = 'neevex-ga4-init';
    inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`;
    document.head.appendChild(inline);
  }, [settings.gaMeasurementId]);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) throw new Error('useSiteSettings must be used inside SiteSettingsProvider');
  return ctx;
}
