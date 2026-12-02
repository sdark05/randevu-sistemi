import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, toQuery } from '../../api.js';
import { Button, ConfirmDialog, ErrorState, Menu, Spinner, StatusBadge, inputClass } from '../../components/ui.jsx';
import { useConfig } from '../../context/ConfigContext.jsx';
import { useLang } from '../../context/LangContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';
import AppointmentForm from './AppointmentForm.jsx';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const PAGE_SIZE = 10;

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

function RowActions({ a, busy, onStatus, onEdit, onDelete }) {
  const { t } = useLang();
  const menuItems = [
    { label: t('admin.edit'), onClick: () => onEdit(a) },
    ...(['pending', 'confirmed'].includes(a.status)
      ? [{ label: t('admin.cancel'), onClick: () => onStatus(a, 'cancelled'), tone: 'danger' }]
      : []),
    { label: t('admin.delete'), onClick: () => onDelete(a), tone: 'danger' },
  ];
  return (
    <div className="flex items-center justify-end gap-1.5">
      {a.status === 'pending' && (
        <Button size="sm" variant="dark" disabled={busy} onClick={() => onStatus(a, 'confirmed')}>
          {t('admin.confirm')}
        </Button>
      )}
      {a.status === 'confirmed' && (
        <Button size="sm" disabled={busy} onClick={() => onStatus(a, 'completed')}>
          {t('admin.complete')}
        </Button>
      )}
      <Menu label={t('admin.actions')} items={menuItems} disabled={busy} />
    </div>
  );
}

export default function Appointments() {
  const { t, locale, errorText } = useLang();
  const { price } = useConfig();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounced(search.trim());

  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => setPage(1), [debouncedSearch, status, date]);

  const query = toQuery({ search: debouncedSearch, status, date, page, limit: PAGE_SIZE, sort: date ? 'date' : '-date' });
  const { data, error, loading, reload } = useFetch(`/appointments${query}`);
  const list = data?.data ?? [];
  const pagination = data?.pagination;

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    if (params.get('new')) setParams({}, { replace: true });
  };

  const changeStatus = async (a, next) => {
    setBusyId(a.id);
    try {
      await api(`/appointments/${a.id}`, { method: 'PATCH', body: { status: next } });
      toast.success(t('admin.updated'));
      reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setBusyId(toDelete.id);
    try {
      await api(`/appointments/${toDelete.id}`, { method: 'DELETE' });
      toast.success(t('admin.deleted'));
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = search || status || date;
  const actions = {
    onStatus: changeStatus,
    onEdit: (a) => {
      setEditing(a);
      setFormOpen(true);
    },
    onDelete: setToDelete,
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.appointments')}</h1>
          {pagination && <p className="tnum mt-1 text-muted">{t('admin.total', { n: pagination.total })}</p>}
        </div>
        <Button variant="primary" onClick={() => setFormOpen(true)}>
          {t('admin.newAppointment')}
        </Button>
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_170px_auto]">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('admin.search')}
          aria-label={t('admin.search')}
          className={inputClass}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('admin.status')} className={inputClass}>
          <option value="">{t('admin.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('admin.date')} className={inputClass} />
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch('');
              setStatus('');
              setDate('');
            }}
          >
            {t('admin.clearFilters')}
          </Button>
        ) : (
          <span />
        )}
      </div>

      <div className="mt-5">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#c3cad6] px-5 py-10 text-center text-muted">{t('admin.empty')}</p>
        ) : (
          <>
            {/* Masaüstü: tablo */}
            <div className={`hidden rounded-2xl bg-white ring-1 ring-line lg:block ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full text-left text-[15px]">
                <thead className="border-b border-line text-sm text-muted">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3 font-medium">{t('admin.when')}</th>
                    <th className="px-3 py-3 font-medium">{t('admin.customer')}</th>
                    <th className="px-3 py-3 font-medium">{t('admin.service')} / {t('admin.price')}</th>
                    <th className="px-3 py-3 font-medium">{t('admin.status')}</th>
                    <th className="px-3 py-3 text-right font-medium">
                      <span className="sr-only">{t('admin.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((a) => (
                    <tr key={a.id} className="align-middle">
                      <td className="whitespace-nowrap px-3 py-3">
                        <p className="font-medium">{formatDate(a.date, locale, { day: 'numeric', month: 'short', weekday: 'short' })}</p>
                        <p className="tnum text-sm text-muted">
                          {a.startTime} – {a.endTime}
                        </p>
                      </td>
                      <td className="max-w-[180px] px-3 py-3">
                        <p className="truncate font-medium">{a.customer.name}</p>
                        <p className="truncate text-sm text-muted">{a.customer.phone || a.customer.email || t('admin.walkIn')}</p>
                      </td>
                      <td className="max-w-[220px] px-3 py-3">
                        <p className="truncate">
                          {a.service.name} <span className="tnum text-muted">· {price(a.price)}</span>
                        </p>
                        {a.note && <p className="truncate text-sm text-muted">“{a.note}”</p>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-3 py-3">
                        <RowActions a={a} busy={busyId === a.id} {...actions} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobil: kartlar */}
            <ul className={`divide-y divide-line rounded-2xl bg-white ring-1 ring-line lg:hidden ${loading ? 'opacity-60' : ''}`}>
              {list.map((a) => (
                <li key={a.id} className="space-y-2 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{a.customer.name}</p>
                      <p className="tnum text-sm text-muted">
                        {formatDate(a.date, locale, { day: 'numeric', month: 'short', weekday: 'short' })} · {a.startTime} – {a.endTime}
                      </p>
                      <p className="text-sm">
                        {a.service.name} <span className="tnum text-muted">· {price(a.price)}</span>
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <RowActions a={a} busy={busyId === a.id} {...actions} />
                </li>
              ))}
            </ul>

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <Button size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  {t('admin.prev')}
                </Button>
                <span className="tnum text-sm text-muted">{t('admin.page', { page: pagination.page, total: pagination.totalPages })}</span>
                <Button size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                  {t('admin.next')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <AppointmentForm
        open={formOpen}
        appointment={editing}
        onClose={closeForm}
        onSaved={() => {
          closeForm();
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t('admin.deleteTitle')}
        body={t('admin.deleteBody')}
        confirmLabel={t('admin.delete')}
        cancelLabel={t('admin.form.cancel')}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
        busy={busyId === toDelete?.id}
      />
    </div>
  );
}
