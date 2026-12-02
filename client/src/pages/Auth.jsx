import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, DemoNotice, Field, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** Yalnızca site içi yönlendirmelere izin ver (açık yönlendirme açığını önler). */
function safeNext(value) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null;
}

function AuthLayout({ title, lead, children, aside }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[1fr_minmax(0,320px)]">
      <div className="max-w-md">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-[17px] text-muted">{lead}</p>
        <div className="mt-8">{children}</div>
      </div>
      {aside}
    </div>
  );
}

function DemoAccounts({ onUse, busy }) {
  const { t } = useLang();
  const { demoMode, demoAccounts } = useConfig();
  if (!demoMode || !demoAccounts?.length) return null;
  return (
    <aside className="h-fit rounded-2xl bg-white p-5 ring-1 ring-line">
      <h2 className="text-lg font-semibold">{t('auth.demoTitle')}</h2>
      <p className="mt-1 text-sm text-muted">{t('auth.demoLead')}</p>
      <ul className="mt-4 space-y-3">
        {demoAccounts.map((acc) => (
          <li key={acc.email} className="rounded-xl bg-paper p-3">
            <p className="text-sm font-semibold">{acc.role === 'admin' ? t('auth.demoAdmin') : t('auth.demoCustomer')}</p>
            <p className="tnum mt-0.5 break-all text-sm text-muted">
              {acc.email} / {acc.password}
            </p>
            <Button variant="dark" size="sm" className="mt-2.5" disabled={busy} onClick={() => onUse(acc)}>
              {t('auth.useAccount')}
            </Button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function Login() {
  const { t, errorText } = useLang();
  const { login, sessionExpired, clearSessionExpired } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const doLogin = async (mail, pass) => {
    setBusy(true);
    setError(null);
    try {
      const user = await login(mail, pass);
      clearSessionExpired();
      toast.success(t('auth.welcome', { name: user.name.split(' ')[0] }));
      navigate(next || (user.role === 'admin' ? '/admin' : '/my-appointments'), { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t('auth.loginTitle')}
      lead={t('auth.loginLead')}
      aside={<DemoAccounts busy={busy} onUse={(acc) => doLogin(acc.email, acc.password)} />}
    >
      {sessionExpired && (
        <p className="mb-5 rounded-xl bg-marigold-soft px-4 py-3 text-sm text-[#7a4f00]">{t('auth.sessionExpired')}</p>
      )}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          doLogin(email, password);
        }}
      >
        <Field label={t('auth.email')}>
          {(props) => (
            <input {...props} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          )}
        </Field>
        <Field label={t('auth.password')}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        {error && (
          <p role="alert" className="text-sm text-coral">
            {error}
          </p>
        )}
        <Button type="submit" variant="dark" size="lg" className="w-full" disabled={busy}>
          {t('auth.submitLogin')}
        </Button>
      </form>
      <p className="mt-6 text-[15px] text-muted">
        {t('auth.noAccount')}{' '}
        <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-navy underline underline-offset-4">
          {t('nav.register')}
        </Link>
      </p>
    </AuthLayout>
  );
}

export function Register() {
  const { t, errorText } = useLang();
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      toast.success(t('auth.welcome', { name: user.name.split(' ')[0] }));
      navigate(next || '/book', { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title={t('auth.registerTitle')} lead={t('auth.registerLead')}>
      <DemoNotice className="mb-6" />
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field label={t('auth.name')}>
          {(props) => (
            <input {...props} autoComplete="name" required minLength={2} maxLength={60} value={form.name} onChange={set('name')} className={inputClass} />
          )}
        </Field>
        <Field label={t('auth.email')}>
          {(props) => (
            <input {...props} type="email" autoComplete="email" required value={form.email} onChange={set('email')} className={inputClass} />
          )}
        </Field>
        <Field label={t('auth.phone')} optionalLabel={t('auth.optional')}>
          {(props) => (
            <input {...props} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} className={inputClass} />
          )}
        </Field>
        <Field label={t('auth.password')} hint={t('auth.passwordHint')}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={72}
              value={form.password}
              onChange={set('password')}
              className={inputClass}
            />
          )}
        </Field>
        {error && (
          <p role="alert" className="text-sm text-coral">
            {error}
          </p>
        )}
        <Button type="submit" variant="dark" size="lg" className="w-full" disabled={busy}>
          {t('auth.submitRegister')}
        </Button>
      </form>
      <p className="mt-6 text-[15px] text-muted">
        {t('auth.haveAccount')}{' '}
        <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-navy underline underline-offset-4">
          {t('nav.login')}
        </Link>
      </p>
    </AuthLayout>
  );
}
