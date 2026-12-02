import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Button, Field, Modal, inputClass } from '../../components/ui.jsx';
import { useConfig } from '../../context/ConfigContext.jsx';
import { useLang } from '../../context/LangContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { nowInTz } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

/** Yönetici için randevu oluşturma / düzenleme penceresi */
export default function AppointmentForm({ open, appointment, onClose, onSaved }) {
  const { t, errorText } = useLang();
  const { timezone, price } = useConfig();
  const toast = useToast();
  const isEdit = Boolean(appointment);

  const services = useFetch(open ? '/services?includeInactive=true' : null);
  const serviceList = useMemo(() => services.data?.data ?? [], [services.data]);

  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Pencere her açıldığında formu doldur
  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      appointment
        ? {
            serviceId: appointment.service.id,
            date: appointment.date,
            startTime: appointment.startTime,
            customerName: appointment.customer.name,
            customerPhone: appointment.customer.phone ?? '',
            customerEmail: appointment.customer.email ?? '',
            status: appointment.status,
            note: appointment.note ?? '',
            price: String(appointment.price),
          }
        : {
            serviceId: '',
            date: nowInTz(timezone).date,
            startTime: '',
            customerName: '',
            customerPhone: '',
            customerEmail: '',
            status: 'confirmed',
            note: '',
            price: '',
          }
    );
  }, [open, appointment, timezone]);

  // Yeni randevuda ilk aktif hizmeti seç
  useEffect(() => {
    if (form && !form.serviceId && serviceList.length) {
      const first = serviceList.find((s) => s.isActive) ?? serviceList[0];
      setForm((f) => ({ ...f, serviceId: first.id }));
    }
  }, [serviceList, form]);

  const slotsPath =
    open && form?.serviceId && form?.date
      ? `/availability?serviceId=${form.serviceId}&date=${form.date}${isEdit ? `&excludeId=${appointment.id}` : ''}`
      : null;
  const slots = useFetch(slotsPath);

  const timeOptions = useMemo(() => {
    const available = (slots.data?.data.slots ?? []).filter((s) => s.available).map((s) => s.time);
    // Düzenlemede mevcut saat listede olmasa da seçili kalsın
    if (isEdit && form?.startTime && !available.includes(form.startTime)) available.unshift(form.startTime);
    return available;
  }, [slots.data, isEdit, form?.startTime]);

  if (!form) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const selectedService = serviceList.find((s) => s.id === Number(form.serviceId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      serviceId: Number(form.serviceId),
      date: form.date,
      startTime: form.startTime,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim() || null,
      customerEmail: form.customerEmail.trim() || null,
      status: form.status,
      note: form.note.trim() || null,
    };
    if (form.price !== '') body.price = Number(form.price);

    try {
      if (isEdit) {
        await api(`/appointments/${appointment.id}`, { method: 'PATCH', body });
        toast.success(t('admin.updated'));
      } else {
        await api('/appointments', { method: 'POST', body });
        toast.success(t('admin.created'));
      }
      onSaved();
    } catch (err) {
      setError(errorText(err));
      if (err.code === 'SLOT_TAKEN') slots.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t('admin.form.editTitle') : t('admin.form.newTitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t('admin.form.cancel')}
          </Button>
          <Button type="submit" form="appointment-form" variant="dark" disabled={busy || !form.startTime}>
            {isEdit ? t('admin.form.save') : t('admin.form.create')}
          </Button>
        </>
      }
    >
      <form id="appointment-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin.form.customerName')} className="sm:col-span-2">
          {(props) => (
            <input {...props} required minLength={2} maxLength={60} value={form.customerName} onChange={set('customerName')} className={inputClass} />
          )}
        </Field>
        <Field label={t('admin.form.customerPhone')}>
          {(props) => <input {...props} type="tel" maxLength={20} value={form.customerPhone} onChange={set('customerPhone')} className={inputClass} />}
        </Field>
        <Field label={t('admin.form.customerEmail')}>
          {(props) => <input {...props} type="email" maxLength={120} value={form.customerEmail} onChange={set('customerEmail')} className={inputClass} />}
        </Field>

        <Field label={t('admin.form.service')} className="sm:col-span-2">
          {(props) => (
            <select
              {...props}
              required
              value={form.serviceId}
              onChange={(e) => setForm((f) => ({ ...f, serviceId: e.target.value, startTime: isEdit ? f.startTime : '' }))}
              className={inputClass}
            >
              {serviceList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {t('common.minutes', { n: s.durationMin })} · {price(s.price)}
                  {s.isActive ? '' : ` (${t('admin.svc.inactiveShort')})`}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label={t('admin.form.date')}>
          {(props) => (
            <input
              {...props}
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, startTime: '' }))}
              className={inputClass}
            />
          )}
        </Field>
        <Field label={t('admin.form.time')} hint={!slots.loading && timeOptions.length === 0 ? t('admin.form.noTimes') : undefined}>
          {(props) => (
            <select {...props} required value={form.startTime} onChange={set('startTime')} className={`${inputClass} tnum`} disabled={slots.loading}>
              <option value="">{t('admin.form.pickTime')}</option>
              {timeOptions.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label={t('admin.form.status')}>
          {(props) => (
            <select {...props} value={form.status} onChange={set('status')} className={inputClass}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t('admin.form.price')}>
          {(props) => (
            <input
              {...props}
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={set('price')}
              placeholder={selectedService ? String(selectedService.price) : t('admin.form.pricePlaceholder')}
              className={`${inputClass} tnum`}
            />
          )}
        </Field>

        <Field label={t('admin.form.note')} className="sm:col-span-2">
          {(props) => <textarea {...props} rows={2} maxLength={500} value={form.note} onChange={set('note')} className={inputClass} />}
        </Field>

        {error && (
          <p role="alert" className="text-sm text-coral sm:col-span-2">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
