import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ServiceMenu } from '../components/booking.jsx';
import { ErrorState, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { dayOfWeek, formatDate, nowInTz, weekdayName } from '../utils/format.js';
import { useFetch } from '../utils/useFetch.js';

/** Hero'daki canlı panel: ilk hizmet için en yakın günün boş saatleri */
function LiveSlots({ service }) {
  const { t, locale } = useLang();
  const { timezone } = useConfig();
  const today = nowInTz(timezone).date;

  const days = useFetch(service ? `/availability/days?serviceId=${service.id}&days=7` : null);
  const firstDay = days.data?.data.days.find((d) => d.availableCount > 0);
  const slots = useFetch(firstDay ? `/availability?serviceId=${service.id}&date=${firstDay.date}` : null);

  const free = slots.data?.data.slots.filter((s) => s.available).slice(0, 8) ?? [];
  const heading = !firstDay
    ? null
    : firstDay.date === today
      ? t('home.openSlotsToday')
      : t('home.openSlotsOn', { date: formatDate(firstDay.date, locale, { weekday: 'long', day: 'numeric', month: 'long' }) });

  return (
    <div className="rounded-2xl bg-white p-5 text-ink shadow-[0_20px_50px_-20px_rgba(10,18,40,.55)] sm:p-6">
      {!service || days.loading || slots.loading ? (
        <Spinner />
      ) : !firstDay ? (
        <p className="py-6 text-muted">{t('home.noSlots')}</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {t('home.forService', { service: service.name, duration: t('common.minutes', { n: service.durationMin }) })}
          </p>
          <h2 className="mt-1 text-xl font-semibold">{heading}</h2>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {free.map((slot) => (
              <Link
                key={slot.time}
                to={`/book?service=${service.id}&date=${firstDay.date}&time=${slot.time}`}
                className="tnum flex h-12 items-center justify-center rounded-xl text-[17px] font-semibold ring-1 ring-line transition-colors hover:bg-marigold hover:ring-marigold"
              >
                {slot.time}
              </Link>
            ))}
          </div>
          <Link
            to={`/book?service=${service.id}&date=${firstDay.date}`}
            className="mt-4 inline-block text-[15px] font-medium text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
          >
            {t('home.moreTimes')}
          </Link>
        </>
      )}
    </div>
  );
}

function HoursTable({ hours }) {
  const { t, locale } = useLang();
  const { timezone } = useConfig();
  const todayDow = dayOfWeek(nowInTz(timezone).date);
  // Pazartesiden başlayarak sırala
  const ordered = [1, 2, 3, 4, 5, 6, 0].map((dow) => hours.find((h) => h.dayOfWeek === dow)).filter(Boolean);

  return (
    <table className="w-full text-[15px]">
      <tbody>
        {ordered.map((h) => {
          const isToday = h.dayOfWeek === todayDow;
          return (
            <tr key={h.dayOfWeek} className={isToday ? 'font-semibold' : ''}>
              <td className="py-1.5 pr-4">
                {weekdayName(h.dayOfWeek, locale)}
                {isToday && <span className="ml-2 rounded bg-marigold-soft px-1.5 py-0.5 text-xs text-[#7a4f00]">{t('home.today')}</span>}
              </td>
              <td className={`tnum py-1.5 text-right ${h.isOpen ? '' : 'text-muted'}`}>
                {h.isOpen ? `${h.openTime} – ${h.closeTime}` : t('home.closed')}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function Home() {
  const { t } = useLang();
  const { user } = useAuth();
  const { businessName } = useConfig();
  const services = useFetch('/services');
  const hours = useFetch('/business-hours');

  const list = useMemo(() => services.data?.data ?? [], [services.data]);

  return (
    <>
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 md:grid-cols-[1.15fr_1fr] md:items-center md:pb-20 md:pt-14">
          <div>
            <p className="text-[15px] text-white/60">{businessName}</p>
            <h1 className="mt-3 max-w-[15ch] text-[42px] font-bold leading-[1.05] tracking-tight sm:text-[56px]">
              {t('home.title')}
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-white/75">{t('home.lead')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/book"
                className="inline-flex h-12 items-center rounded-xl bg-marigold px-6 font-semibold text-navy hover:bg-[#eba52a]"
              >
                {t('home.cta')}
              </Link>
              {user && (
                <Link
                  to="/my-appointments"
                  className="inline-flex h-12 items-center rounded-xl px-5 font-medium text-white ring-1 ring-white/30 hover:ring-white/60"
                >
                  {t('home.ctaSecondary')}
                </Link>
              )}
            </div>
          </div>
          <LiveSlots service={list[0]} />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr] md:py-16">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{t('home.servicesTitle')}</h2>
          <p className="mt-1 text-[15px] text-muted">{t('home.servicesNote')}</p>
          <div className="mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {services.loading ? (
              <div className="px-5">
                <Spinner />
              </div>
            ) : services.error ? (
              <div className="p-4">
                <ErrorState error={services.error} onRetry={services.reload} />
              </div>
            ) : (
              <ServiceMenu
                services={list}
                linkTo={(service) => `/book?service=${service.id}`}
              />
            )}
          </div>
        </div>

        <aside>
          <h2 className="text-2xl font-semibold tracking-tight">{t('home.hoursTitle')}</h2>
          <div className="mt-6 rounded-2xl bg-white px-5 py-4 ring-1 ring-line">
            {hours.loading ? <Spinner /> : hours.error ? <ErrorState error={hours.error} onRetry={hours.reload} /> : <HoursTable hours={hours.data.data} />}
          </div>
        </aside>
      </section>
    </>
  );
}
