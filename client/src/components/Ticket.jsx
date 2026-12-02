import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { formatDate } from '../utils/format.js';

/**
 * Randevu özetini bilet görünümünde gösterir:
 * üstte tarih/saat, kesik çizginin altında hizmet ve ücret.
 */
export default function Ticket({ service, date, time, endTime, status, children, className = '' }) {
  const { t, locale } = useLang();
  const { price, businessName } = useConfig();

  return (
    <div className={`overflow-hidden rounded-2xl bg-white ring-1 ring-line ${className}`}>
      <div className="bg-navy px-5 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between gap-3 text-sm text-white/60">
          <span className="truncate">{businessName}</span>
          {status && <span className="shrink-0 text-marigold">{t(`status.${status}`)}</span>}
        </div>
        {date ? (
          <>
            <p className="mt-3 text-[15px] text-white/80">{formatDate(date, locale, { weekday: 'long' })}</p>
            <p className="text-[28px] font-semibold leading-tight">
              {formatDate(date, locale, { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p className="tnum mt-1 text-[34px] font-bold leading-none tracking-tight text-marigold">
              {time ? `${time}${endTime ? ` – ${endTime}` : ''}` : '— : —'}
            </p>
          </>
        ) : (
          <p className="mt-3 text-[15px] text-white/70">{t('book.pickTimeFirst')}</p>
        )}
      </div>

      {/* Bilet kesik çizgisi */}
      <div className="relative h-0">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper ring-1 ring-line" aria-hidden="true" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper ring-1 ring-line" aria-hidden="true" />
        <div className="mx-5 border-t-2 border-dashed border-line" />
      </div>

      <div className="px-5 pb-5 pt-4">
        {service ? (
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[17px] font-semibold">{service.name}</p>
              <p className="tnum text-sm text-muted">{t('common.minutes', { n: service.durationMin })}</p>
            </div>
            <p className="tnum text-[17px] font-semibold">{price(service.price)}</p>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
