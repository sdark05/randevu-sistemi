import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Button, ConfirmDialog, ErrorState, Field, Modal, Spinner, inputClass } from '../../components/ui.jsx';
import { useConfig } from '../../context/ConfigContext.jsx';
import { useLang } from '../../context/LangContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch } from '../../utils/useFetch.js';

const EMPTY = { name: '', description: '', durationMin: '30', price: '', isActive: true };

function ServiceForm({ open, service, onClose, onSaved }) {
  const { t, errorText } = useLang();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      service
        ? {
            name: service.name,
            description: service.description,
            durationMin: String(service.durationMin),
            price: String(service.price),
            isActive: service.isActive,
          }
        : EMPTY
    );
  }, [open, service]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      durationMin: Number(form.durationMin),
      price: form.price === '' ? 0 : Number(form.price),
      isActive: form.isActive,
    };
    try {
      if (service) await api(`/services/${service.id}`, { method: 'PATCH', body });
      else await api('/services', { method: 'POST', body });
      toast.success(t('admin.svc.saved'));
      onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={service ? t('admin.svc.editTitle') : t('admin.svc.newTitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t('admin.form.cancel')}
          </Button>
          <Button type="submit" form="service-form" variant="dark" disabled={busy}>
            {t('admin.svc.save')}
          </Button>
        </>
      }
    >
      <form id="service-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.svc.name')} className="sm:col-span-2">
          {(props) => <input {...props} required minLength={2} maxLength={80} value={form.name} onChange={set('name')} className={inputClass} />}
        </Field>
        <Field label={t('admin.svc.description')} className="sm:col-span-2">
          {(props) => <textarea {...props} rows={2} maxLength={300} value={form.description} onChange={set('description')} className={inputClass} />}
        </Field>
        <Field label={t('admin.svc.duration')}>
          {(props) => (
            <input {...props} type="number" required min={5} max={480} step={5} value={form.durationMin} onChange={set('durationMin')} className={`${inputClass} tnum`} />
          )}
        </Field>
        <Field label={t('admin.svc.price')}>
          {(props) => (
            <input {...props} type="number" min={0} step="0.01" value={form.price} onChange={set('price')} className={`${inputClass} tnum`} />
          )}
        </Field>
        <label className="flex items-center gap-3 sm:col-span-2">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            className="h-5 w-5 rounded accent-navy"
          />
          <span className="text-[15px]">{t('admin.svc.active')}</span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-coral sm:col-span-2">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

export default function Services() {
  const { t, errorText } = useLang();
  const { price } = useConfig();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch('/services?includeInactive=true');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const list = data?.data ?? [];

  const toggleActive = async (service) => {
    setBusyId(service.id);
    try {
      await api(`/services/${service.id}`, { method: 'PATCH', body: { isActive: !service.isActive } });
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
      await api(`/services/${toDelete.id}`, { method: 'DELETE' });
      toast.success(t('admin.svc.deleted'));
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errorText(err));
      setToDelete(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.services')}</h1>
          <p className="mt-1 max-w-[60ch] text-muted">{t('admin.svc.hint')}</p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          {t('admin.svc.new')}
        </Button>
      </div>

      <div className="mt-6">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#c3cad6] px-5 py-10 text-center text-muted">{t('admin.svc.empty')}</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {list.map((s) => (
              <li key={s.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5 ${s.isActive ? '' : 'bg-paper/60'}`}>
                <div className="min-w-0 flex-1 basis-60">
                  <p className={`font-semibold ${s.isActive ? '' : 'text-muted'}`}>{s.name}</p>
                  {s.description && <p className="text-sm text-muted">{s.description}</p>}
                </div>
                <p className="tnum w-20 text-[15px] text-muted">{t('common.minutes', { n: s.durationMin })}</p>
                <p className="tnum w-24 text-right text-[15px] font-semibold">{price(s.price)}</p>
                <label className="flex w-24 cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={s.isActive}
                    disabled={busyId === s.id}
                    onChange={() => toggleActive(s)}
                    className="h-4 w-4 accent-teal"
                  />
                  {s.isActive ? t('admin.svc.activeShort') : t('admin.svc.inactiveShort')}
                </label>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditing(s);
                      setFormOpen(true);
                    }}
                  >
                    {t('admin.edit')}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-muted" onClick={() => setToDelete(s)}>
                    {t('admin.delete')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ServiceForm
        open={formOpen}
        service={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          reload();
        }}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t('admin.svc.deleteTitle')}
        body={toDelete && t('admin.svc.deleteBody', { name: toDelete.name })}
        confirmLabel={t('admin.delete')}
        cancelLabel={t('admin.form.cancel')}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
        busy={busyId === toDelete?.id}
      />
    </div>
  );
}
