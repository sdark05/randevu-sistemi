import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function LogoMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#F4B23E" />
      <rect x="7" y="9" width="18" height="5" rx="2.5" fill="#1B2A4A" />
      <rect x="7" y="18" width="11" height="5" rx="2.5" fill="#1B2A4A" opacity=".55" />
    </svg>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t('nav.language')} className="flex rounded-lg bg-white/10 p-0.5 text-xs font-semibold">
      {['tr', 'en'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`rounded-md px-2 py-1 uppercase ${lang === code ? 'bg-white text-navy' : 'text-white/70 hover:text-white'}`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-[15px] ${isActive ? 'bg-white/12 text-white' : 'text-white/75 hover:text-white'}`;

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { businessName } = useConfig();
  const { t } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.info(t('auth.loggedOut'));
    navigate('/');
  };

  const links = (
    <>
      <NavLink to="/book" className={linkClass}>
        {t('nav.book')}
      </NavLink>
      {user && (
        <NavLink to="/my-appointments" className={linkClass}>
          {t('nav.myAppointments')}
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin" className={linkClass}>
          {t('nav.admin')}
        </NavLink>
      )}
    </>
  );

  const account = user ? (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-white/70 lg:inline">{user.name}</span>
      <button type="button" onClick={handleLogout} className="rounded-lg px-3 py-2 text-[15px] text-white/75 hover:text-white">
        {t('nav.logout')}
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-1">
      <NavLink to="/login" className={linkClass}>
        {t('nav.login')}
      </NavLink>
      <Link
        to="/register"
        className="rounded-lg bg-white px-3 py-2 text-[15px] font-semibold text-navy hover:bg-marigold"
      >
        {t('nav.register')}
      </Link>
    </div>
  );

  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <LogoMark />
          <span className="truncate text-lg font-semibold tracking-tight">{businessName}</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex">{links}</nav>
        <div className="ml-auto hidden items-center gap-3 md:flex">
          {account}
          <LangToggle />
        </div>

        <div className="ml-auto flex items-center gap-2 md:hidden">
          <LangToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="rounded-lg px-3 py-2 text-[15px] ring-1 ring-white/25"
          >
            {t('nav.menu')}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col">{links}</nav>
          <div className="mt-2 border-t border-white/10 pt-3">{account}</div>
        </div>
      )}
    </header>
  );
}
