import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { formatPrice } from '../utils/format.js';
import { useLang } from './LangContext.jsx';

// İşletme ayarları (/api/config): işletme adı, para birimi, saat dilimi, demo hesaplar.

const ConfigContext = createContext(null);

const FALLBACK = {
  businessName: 'Randevu',
  currency: 'TRY',
  timezone: 'Europe/Istanbul',
  slotStepMin: 30,
  maxDaysAhead: 60,
  demoMode: false,
  demoAccounts: [],
};

export function ConfigProvider({ children }) {
  const { locale, applyDefaultLang } = useLang();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { data } = await api('/config');
      setConfig({ ...FALLBACK, ...data });
      applyDefaultLang(data.defaultLang);
    } catch (err) {
      setError(err);
    }
  }, [applyDefaultLang]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (config?.businessName) document.title = config.businessName;
  }, [config?.businessName]);

  const value = useMemo(() => {
    const cfg = config ?? FALLBACK;
    return {
      ...cfg,
      ready: Boolean(config),
      error,
      reload: load,
      price: (value) => formatPrice(value, cfg.currency, locale),
    };
  }, [config, error, load, locale]);

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig, ConfigProvider içinde kullanılmalı');
  return ctx;
}
