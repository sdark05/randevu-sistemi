import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Button, ErrorState, Spinner, StatusBadge } from '../../components/ui.jsx';
import { useConfig } from '../../context/ConfigContext.jsx';
import { useLang } from '../../context/LangContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, nowInTz } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

function Stat({ label, value, tone }) {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`tnum mt-1 text-3xl font-bold tracking-tight ${tone ?? ''}`}>{value}</p>
    </div>
  );
}

export default function Overview() {
  const { t, locale, errorText } = useLang();
  const { price, timezone } = useConfig();
  const toast = useToast();
  const today = nowInTz(timezone).date;

  const summary = useFetch('/reports/summary');
  const agenda = useFetch(`/appointments?date=${today}&sort=date&limit=100`);
  const [busyId, setBusyId] = useState(null);

  const setStatus = async (appointment, status) => {
    setBusyId(appointment.id);
    try {
      await api(`/appointments/${appointment.id}`, { method: 'PATCH', body: { status } });
      toast.success(t('admin.updated'));
      agenda.reload();
      summary.reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  if (summary.loading && !summary.data) return <Spinner />;
  if (summary.error) return <ErrorState error={summary.error} onRetry={summary.reload} />;

  const s = summary.data.data;
  const maxDay = Math.max(1, ...s.next7Days.map((d) => d.count));
  const agendaList = (agenda.data?.data ?? []).filter((a) => a.status !== 'cancelled');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.overview')}</h1>
          <p className="mt-1 text-muted">{formatDate(today, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link
          to="/admin/appointments?new=1"
          className="inline-flex h-11 items-center rounded-xl bg-marigold px-5 font-semibold text-navy hover:bg-[#eba52a]"
        >
          {t('admin.newAppointment')}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line md:grid-cols-4 [&>*]:bg-white">
        <Stat label={t('admin.todayCount')} value={s.todayCount} />
        <Stat label={t('admin.pendingCount')} value={s.totals.pending} tone={s.totals.pending ? 'text-[#a46a00]' : ''} />
        <Stat label={t('admin.monthCompleted')} value={s.thisMonthCompleted} />
        <Stat label={t('admin.monthRevenue')} value={price(s.revenue.thisMonth)} />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">{t('admin.agenda')}</h2>
          {agenda.loading && !agenda.data ? (
            <Spinner />
          ) : agenda.error ? (
            <ErrorState error={agenda.error} onRetry={agenda.reload} />
          ) : agendaList.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#c3cad6] px-5 py-8 text-center text-muted">{t('admin.agendaEmpty')}</p>
          ) : (
            <ol className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              {agendaList.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5">
                  <div className="tnum w-24 shrink-0">
                    <p className="text-lg font-semibold leading-tight">{a.startTime}</p>
                    <p className="text-sm text-muted">{a.endTime}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.customer.name}</p>
                    <p className="truncate text-sm text-muted">
                      {a.service.name}
                      {a.customer.phone ? ` · ${a.customer.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.status} />
                    {a.status === 'pending' && (
                      <Button size="sm" variant="dark" disabled={busyId === a.id} onClick={() => setStatus(a, 'confirmed')}>
                        {t('admin.confirm')}
                      </Button>
                    )}
                    {a.status === 'confirmed' && (
                      <Button size="sm" disabled={busyId === a.id} onClick={() => setStatus(a, 'completed')}>
                        {t('admin.complete')}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-xl font-semibold tracking-tight">{t('admin.next7')}</h2>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
              <div className="flex h-36 items-end gap-2">
                {s.next7Days.map((d) => (
                  <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="tnum text-sm font-semibold">{d.count}</span>
                    <div
                      className={`w-full rounded-md ${d.date === today ? 'bg-marigold' : 'bg-navy/80'}`}
                      style={{ height: `${Math.max(4, (d.count / maxDay) * 100)}%` }}
                      title={`${d.date}: ${d.count}`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                {s.next7Days.map((d) => (
                  <span key={d.date} className="flex-1 text-center text-xs text-muted">
                    {formatDate(d.date, locale, { weekday: 'short' })}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold tracking-tight">{t('admin.topServices')}</h2>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
              <ul className="space-y-3">
                {s.topServices.map((svc) => {
                  const max = s.topServices[0]?.count || 1;
                  return (
                    <li key={svc.id}>
                      <div className="flex justify-between gap-3 text-[15px]">
                        <span className="truncate">{svc.name}</span>
                        <span className="tnum shrink-0 font-semibold">{svc.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-paper">
                        <div className="h-full rounded-full bg-teal" style={{ width: `${(svc.count / max) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-sm text-muted">{t('admin.cancelRate', { n: s.cancellationRate })}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
