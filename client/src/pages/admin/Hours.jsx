import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Button, ErrorState, Spinner, inputClass } from '../../components/ui.jsx';
import { useLang } from '../../context/LangContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { weekdayName } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Pazartesiden başla

export default function Hours() {
  const { t, locale, errorText } = useLang();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch('/business-hours');
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    const byDay = Object.fromEntries(data.data.map((h) => [h.dayOfWeek, h]));
    setRows(ORDER.map((dow) => byDay[dow] ?? { dayOfWeek: dow, isOpen: false, openTime: '09:00', closeTime: '18:00' }));
  }, [data]);

  const update = (dow, patch) => setRows((list) => list.map((r) => (r.dayOfWeek === dow ? { ...r, ...patch } : r)));
  const invalidDays = rows.filter((r) => r.isOpen && r.openTime >= r.closeTime).map((r) => r.dayOfWeek);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/business-hours', { method: 'PUT', body: { hours: rows } });
      toast.success(t('admin.hrs.saved'));
      reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">{t('admin.hours')}</h1>
      <p className="mt-1 max-w-[60ch] text-muted">{t('admin.hrs.hint')}</p>

      <form onSubmit={handleSave} className="mt-6 max-w-2xl">
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          {rows.map((r) => {
            const invalid = invalidDays.includes(r.dayOfWeek);
            const name = weekdayName(r.dayOfWeek, locale);
            return (
              <li key={r.dayOfWeek} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <label className="flex w-40 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={r.isOpen}
                    onChange={(e) => update(r.dayOfWeek, { isOpen: e.target.checked })}
                    className="h-5 w-5 accent-navy"
                  />
                  <span className="font-medium">{name}</span>
                </label>
                {r.isOpen ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      step={900}
                      value={r.openTime}
                      onChange={(e) => update(r.dayOfWeek, { openTime: e.target.value })}
                      aria-label={`${name} ${t('admin.hrs.from')}`}
                      className={`${inputClass} tnum w-32`}
                    />
                    <span className="text-muted">–</span>
                    <input
                      type="time"
                      step={900}
                      value={r.closeTime}
                      onChange={(e) => update(r.dayOfWeek, { closeTime: e.target.value })}
                      aria-label={`${name} ${t('admin.hrs.to')}`}
                      aria-invalid={invalid}
                      className={`${inputClass} tnum w-32 ${invalid ? 'ring-2 ring-coral' : ''}`}
                    />
                  </div>
                ) : (
                  <span className="text-muted">{t('home.closed')}</span>
                )}
                {invalid && <p className="w-full text-sm text-coral">{t('admin.hrs.invalid')}</p>}
              </li>
            );
          })}
        </ul>
        <Button type="submit" variant="dark" className="mt-5" disabled={busy || invalidDays.length > 0}>
          {t('admin.hrs.save')}
        </Button>
      </form>
    </div>
  );
}
