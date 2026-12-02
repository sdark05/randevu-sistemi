import { NavLink, Outlet } from 'react-router-dom';
import { useLang } from '../../context/LangContext.jsx';

export default function AdminLayout() {
  const { t } = useLang();
  const items = [
    { to: '/admin', label: t('admin.overview'), end: true },
    { to: '/admin/appointments', label: t('admin.appointments') },
    { to: '/admin/services', label: t('admin.services') },
    { to: '/admin/hours', label: t('admin.hours') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
      <nav aria-label={t('admin.title')} className="mb-6 lg:mb-0">
        <p className="mb-3 hidden text-sm font-medium text-muted lg:block">{t('admin.title')}</p>
        <ul className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {items.map((item) => (
            <li key={item.to} className="shrink-0">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-[15px] ${isActive ? 'bg-navy font-semibold text-white' : 'text-ink hover:bg-white'}`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className="min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
