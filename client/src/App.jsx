import { Link, Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { useConfig } from './context/ConfigContext.jsx';
import { useLang } from './context/LangContext.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminAppointments from './pages/admin/Appointments.jsx';
import Hours from './pages/admin/Hours.jsx';
import Overview from './pages/admin/Overview.jsx';
import Services from './pages/admin/Services.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Book from './pages/Book.jsx';
import Home from './pages/Home.jsx';
import MyAppointments from './pages/MyAppointments.jsx';

function NotFound() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-xl px-4 py-20 sm:px-6">
      <p className="tnum text-6xl font-bold text-navy/20">404</p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">{t('common.notFoundTitle')}</h1>
      <p className="mt-2 text-muted">{t('common.notFoundLead')}</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-navy underline underline-offset-4">
        {t('common.goHome')}
      </Link>
    </div>
  );
}

function Footer() {
  const { t } = useLang();
  const { businessName, demoMode } = useConfig();
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          © {new Date().getFullYear()} {businessName}. {t('common.footer')}
        </p>
        {demoMode && <p>{t('common.demoBanner')}</p>}
      </div>
    </footer>
  );
}

export default function App() {
  const { error, reload } = useConfig();
  const { errorText, t } = useLang();

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        {t('common.skip')}
      </a>
      <Header />
      {error && (
        <div role="alert" className="bg-coral text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-sm sm:px-6">
            <span>{errorText(error)}</span>
            <button type="button" onClick={reload} className="font-semibold underline">
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}
      <div id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/book" element={<Book />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/my-appointments"
            element={
              <RequireAuth>
                <MyAppointments />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth role="admin">
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Overview />} />
            <Route path="appointments" element={<AdminAppointments />} />
            <Route path="services" element={<Services />} />
            <Route path="hours" element={<Hours />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
