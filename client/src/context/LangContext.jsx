import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dictionaries } from '../i18n.js';

const LangContext = createContext(null);
const STORAGE_KEY = 'randevu.lang';
const LOCALES = { tr: 'tr-TR', en: 'en-US' };

/** Ziyaretçinin daha önce TR/EN düğmesiyle seçtiği dil (yoksa null). */
function savedLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {
    /* depolama kapalı */
  }
  return null;
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

export function LangProvider({ children }) {
  // Varsayılan Türkçe; sunucudaki işletme dili (/api/config) gelince ona göre ayarlanır.
  // Ziyaretçi TR/EN düğmesiyle seçim yaptıysa her zaman onun seçimi kullanılır.
  const [lang, setLangState] = useState(() => savedLang() ?? 'tr');

  const setLang = useCallback((next) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* depolama kapalı */
    }
  }, []);

  /** İşletmenin varsayılan dilini uygular; ziyaretçinin kendi seçimini ezmez. */
  const applyDefaultLang = useCallback((value) => {
    if ((value === 'tr' || value === 'en') && !savedLang()) setLangState(value);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      const text = lookup(dictionaries[lang], key) ?? lookup(dictionaries.tr, key) ?? key;
      if (!vars || typeof text !== 'string') return text;
      return text.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
    },
    [lang]
  );

  /** API hatasını kullanıcıya gösterilecek metne çevirir. */
  const errorText = useCallback(
    (err) => {
      if (!err) return '';
      if (err.code === 'VALIDATION_ERROR' && lang === 'tr' && err.details?.length) {
        return err.details.map((d) => d.message).join(' ');
      }
      const known = lookup(dictionaries[lang], `errors.${err.code}`);
      return known || err.message || t('common.loadError');
    },
    [lang, t]
  );

  const value = useMemo(
    () => ({ lang, setLang, applyDefaultLang, t, errorText, locale: LOCALES[lang] }),
    [lang, setLang, applyDefaultLang, t, errorText]
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang, LangProvider içinde kullanılmalı');
  return ctx;
}
