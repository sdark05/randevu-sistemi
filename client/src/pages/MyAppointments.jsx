import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Button, ConfirmDialog, ErrorState, Spinner, StatusBadge } from '../components/ui.jsx';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, isUpcoming, nowInTz } from '../utils/format.js';
import { useFetch } from '../utils/useFetch.js';

function AppointmentRow({ appointment, onCancel }) {
  const { t, locale } = useLang();
  const { price } = useConfig();
  const a = appointment;
  return (
    <li className="flex gap-4 px-4 py-4 sm:px-5">
      <div className="w-14 shrink-0 text-center">
        <p className="text-xs font-medium text-muted">{formatDate(a.date, locale, { month: 'short' })}</p>
        <p className="tnum text-3xl font-bold leading-none">{formatDate(a.date, locale, { day: 'numeric' })}</p>
        <p className="mt-0.5 text-xs text-muted">{formatDate(a.date, locale, { weekday: 'short' })}</p>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="tnum text-lg font-semibold">
            {a.startTime} – {a.endTime}
          </p>
          <StatusBadge status={a.status} />
        </div>
        <p className="mt-0.5 text-[15px]">
          {a.service.name} <span className="tnum text-muted">· {price(a.price)}</span>
        </p>
        {a.note && <p className="mt-1 text-sm text-muted">“{a.note}”</p>}
      </div>
      {onCancel && (
        <div className="shrink-0 self-center">
          <Button variant="danger" size="sm" onClick={() => onCancel(a)}>
            {t('my.cancel')}
          </Button>
        </div>
      )}
    </li>
  );
}

export default function MyAppointments() {
  const { t, locale, errorText } = useLang();
  const { timezone } = useConfig();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch('/appointments?limit=100&sort=date');
  const [tab, setTab] = useState('upcoming');
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  const { upcoming, past } = useMemo(() => {
    const list = data?.data ?? [];
    const now = nowInTz(timezone);
    return {
      upcoming: list.filter((a) => isUpcoming(a, now)),
      past: list.filter((a) => !isUpcoming(a, now)).reverse(),
    };
  }, [data, timezone]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await api(`/appointments/${toCancel.id}`, { method: 'PATCH', body: { status: 'cancelled' } });
      toast.success(t('my.cancelled'));
      setToCancel(null);
      reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('my.title')}</h1>
        <Link to="/book" className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-navy hover:bg-[#eba52a]">
          {t('nav.book')}
        </Link>
      </div>

      <div role="tablist" className="mt-8 flex gap-1 border-b border-line">
        {[
          ['upcoming', t('my.upcoming'), upcoming.length],
          ['past', t('my.past'), past.length],
        ].map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2.5 text-[15px] font-medium ${tab === key ? 'border-navy text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {label} <span className="tnum text-muted">({count})</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#c3cad6] px-5 py-10 text-center">
            <p className="text-muted">{tab === 'upcoming' ? t('my.emptyUpcoming') : t('my.emptyPast')}</p>
            {tab === 'upcoming' && (
              <Link to="/book" className="mt-3 inline-block font-semibold text-navy underline underline-offset-4">
                {t('my.bookNow')}
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {list.map((a) => (
              <AppointmentRow key={a.id} appointment={a} onCancel={tab === 'upcoming' ? setToCancel : null} />
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toCancel)}
        title={t('my.cancelTitle')}
        body={
          toCancel &&
          t('my.cancelBody', {
            date: formatDate(toCancel.date, locale, { day: 'numeric', month: 'long', weekday: 'long' }),
            time: toCancel.startTime,
            service: toCancel.service.name,
          })
        }
        confirmLabel={t('my.confirmCancel')}
        cancelLabel={t('my.keep')}
        onConfirm={handleCancel}
        onClose={() => setToCancel(null)}
        busy={busy}
      />
    </div>
  );
}
