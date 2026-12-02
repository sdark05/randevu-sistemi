import { Link } from 'react-router-dom';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { formatDate } from '../utils/format.js';

// Randevu akışında kullanılan parçalar: hizmet listesi, gün şeridi, saat tablosu.

/** Fiyat listesi görünümünde hizmetler (isim ..... fiyat) */
export function ServiceMenu({ services, selectedId, onSelect, linkTo, linkLabel }) {
  const { t } = useLang();
  const { price } = useConfig();
  return (
    <ul className="divide-y divide-line">
      {services.map((service) => {
        const selected = service.id === selectedId;
        const content = (
          <>
            <div className="flex items-baseline gap-3">
              <span className="text-[17px] font-semibold">{service.name}</span>
              <span
                className="mb-1 min-w-6 flex-1 border-b-2 border-dotted border-line"
                aria-hidden="true"
              />
              <span className="tnum text-[17px] font-semibold">{price(service.price)}</span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-3 text-sm text-muted">
              <span>{service.description}</span>
              <span className="tnum shrink-0">{t('common.minutes', { n: service.durationMin })}</span>
            </div>
          </>
        );
        return (
          <li key={service.id}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(service)}
                aria-pressed={selected}
                className={`block w-full px-4 py-4 text-left transition-colors ${selected ? 'bg-marigold-soft' : 'hover:bg-paper'}`}
              >
                {content}
              </button>
            ) : !linkTo ? (
              <div className="px-1 py-1">{content}</div>
            ) : (
              <Link
                to={linkTo(service)}
                aria-label={linkLabel?.(service)}
                className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-paper sm:px-5"
              >
                <div className="min-w-0 flex-1">{content}</div>
                <span className="hidden shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-navy ring-1 ring-line group-hover:bg-marigold group-hover:ring-marigold sm:inline-block">
                  {t('home.cta')}
                </span>
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Yatay kaydırılabilen gün seçici */
export function DayStrip({ days, selected, onSelect, today }) {
  const { t, locale } = useLang();
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="listbox" aria-label={t('book.chooseDay')}>
      {days.map((day) => {
        const disabled = !day.isOpen || day.availableCount === 0;
        const isSelected = day.date === selected;
        const label = !day.isOpen
          ? t('book.closed')
          : day.availableCount === 0
            ? t('book.full')
            : t('book.free', { n: day.availableCount });
        return (
          <button
            key={day.date}
            type="button"
            role="option"
            aria-selected={isSelected}
            disabled={disabled}
            onClick={() => onSelect(day.date)}
            className={`flex w-[76px] shrink-0 snap-start flex-col items-center rounded-xl border px-2 py-2.5 transition-colors ${
              isSelected
                ? 'border-navy bg-navy text-white'
                : disabled
                  ? 'border-dashed border-[#c3cad6] bg-transparent text-muted/70'
                  : 'border-line bg-white text-ink hover:border-navy/50'
            }`}
          >
            <span className="text-xs font-medium">
              {day.date === today ? t('home.today') : formatDate(day.date, locale, { weekday: 'short' })}
            </span>
            <span className="tnum text-2xl font-semibold leading-tight">
              {formatDate(day.date, locale, { day: 'numeric' })}
            </span>
            <span className="text-[11px]">{formatDate(day.date, locale, { month: 'short' })}</span>
            <span className={`mt-1 text-[11px] font-medium ${isSelected ? 'text-marigold' : disabled ? '' : 'text-teal'}`}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Saatler: sabah / öğleden sonra / akşam grupları */
export function SlotGrid({ slots, selected, onSelect }) {
  const { t } = useLang();
  const groups = [
    { key: 'morning', items: slots.filter((s) => s.time < '12:00') },
    { key: 'afternoon', items: slots.filter((s) => s.time >= '12:00' && s.time < '17:00') },
    { key: 'evening', items: slots.filter((s) => s.time >= '17:00') },
  ].filter((g) => g.items.length);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.key}>
          <h4 className="mb-2 text-sm font-medium text-muted">{t(`book.${group.key}`)}</h4>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {group.items.map((slot) => {
              const isSelected = slot.time === selected;
              return (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(slot.time)}
                  className={`tnum h-12 rounded-xl text-[17px] font-semibold transition-colors ${
                    isSelected
                      ? 'bg-marigold text-navy ring-2 ring-navy'
                      : slot.available
                        ? 'bg-white text-ink ring-1 ring-line hover:ring-navy/60'
                        : 'cursor-not-allowed text-muted/45 line-through decoration-1'
                  }`}
                >
                  {slot.time}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
