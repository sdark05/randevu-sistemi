import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { DayStrip, ServiceMenu, SlotGrid } from '../components/booking.jsx';
import Ticket from '../components/Ticket.jsx';
import { Button, DemoNotice, ErrorState, Field, Spinner, inputClass } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { nowInTz } from '../utils/format.js';
import { useFetch } from '../utils/useFetch.js';

function StepHeading({ number, children, action }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
        {number}
      </span>
      <h2 className="text-xl font-semibold tracking-tight">{children}</h2>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

function SuccessView({ appointment, onAnother }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight">{t('book.successTitle')}</h1>
      <p className="mt-2 text-[17px] text-muted">
        {appointment.status === 'confirmed' ? t('book.successConfirmed') : t('book.successPending')}
      </p>
      <Ticket
        className="stamp-in mt-6"
        service={{ name: appointment.service.name, durationMin: appointment.service.durationMin, price: appointment.price }}
        date={appointment.date}
        time={appointment.startTime}
        endTime={appointment.endTime}
        status={appointment.status}
      />
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/my-appointments"
          className="inline-flex h-11 items-center rounded-xl bg-navy px-5 font-semibold text-white hover:bg-navy-2"
        >
          {t('book.goMy')}
        </Link>
        <Button variant="ghost" onClick={onAnother}>
          {t('book.another')}
        </Button>
      </div>
    </div>
  );
}

export default function Book() {
  const { t, errorText } = useLang();
  const { user } = useAuth();
  const { timezone } = useConfig();
  const toast = useToast();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const serviceId = Number(params.get('service')) || null;
  const date = params.get('date');
  const time = params.get('time');

  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (user?.phone) setPhone((p) => p || user.phone);
  }, [user]);

  const updateParams = (patch) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value == null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const services = useFetch('/services');
  const serviceList = useMemo(() => services.data?.data ?? [], [services.data]);
  const service = serviceList.find((s) => s.id === serviceId) ?? null;

  const days = useFetch(service ? `/availability/days?serviceId=${service.id}&days=21` : null);
  const dayList = days.data?.data.days ?? [];
  const slots = useFetch(service && date ? `/availability?serviceId=${service.id}&date=${date}` : null);
  const slotList = slots.data?.data.slots ?? [];

  // Gün seçilmemişse ilk boş günü otomatik seç.
  useEffect(() => {
    if (!dayList.length) return;
    const valid = dayList.some((d) => d.date === date);
    if (!date || !valid) {
      const first = dayList.find((d) => d.availableCount > 0);
      if (first) updateParams({ date: first.date, time: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayList]);

  // Seçili saat artık boş değilse seçimi kaldır.
  useEffect(() => {
    if (!time || !slots.data) return;
    if (!slotList.some((s) => s.time === time && s.available)) updateParams({ time: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots.data]);

  const selectedSlot = slotList.find((s) => s.time === time);
  const today = nowInTz(timezone).date;
  const selectedDay = dayList.find((d) => d.date === date);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api('/appointments', {
        method: 'POST',
        body: {
          serviceId: service.id,
          date,
          startTime: time,
          note: note.trim() || undefined,
          customerPhone: phone.trim() || undefined,
        },
      });
      setCreated(data);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err.code === 'SLOT_TAKEN') {
        toast.error(t('book.slotTaken'));
        slots.reload();
        days.reload();
      } else {
        toast.error(errorText(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <SuccessView
        appointment={created}
        onAnother={() => {
          setCreated(null);
          setNote('');
          setParams({}, { replace: true });
        }}
      />
    );
  }

  const loginNext = encodeURIComponent(location.pathname + location.search);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('book.title')}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div className="min-w-0 space-y-10">
          {/* 1. Hizmet */}
          <section>
            <StepHeading
              number={1}
              action={
                service && (
                  <Button variant="link" onClick={() => updateParams({ service: null, date: null, time: null })}>
                    {t('book.change')}
                  </Button>
                )
              }
            >
              {t('book.stepService')}
            </StepHeading>
            {services.loading ? (
              <Spinner />
            ) : services.error ? (
              <ErrorState error={services.error} onRetry={services.reload} />
            ) : service ? (
              <div className="rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
                <ServiceMenu services={[service]} />
              </div>
            ) : (
              <>
                <p className="mb-3 text-[15px] text-muted">{t('book.chooseService')}</p>
                <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                  <ServiceMenu
                    services={serviceList}
                    selectedId={serviceId}
                    onSelect={(s) => updateParams({ service: s.id, time: null })}
                  />
                </div>
              </>
            )}
          </section>

          {/* 2. Gün ve saat */}
          {service && (
            <section>
              <StepHeading number={2}>{t('book.stepTime')}</StepHeading>
              {days.loading && !days.data ? (
                <Spinner />
              ) : days.error ? (
                <ErrorState error={days.error} onRetry={days.reload} />
              ) : (
                <>
                  <DayStrip days={dayList} selected={date} today={today} onSelect={(d) => updateParams({ date: d, time: null })} />
                  <div className="mt-6">
                    {slots.loading && !slots.data ? (
                      <Spinner />
                    ) : slots.error ? (
                      <ErrorState error={slots.error} onRetry={slots.reload} />
                    ) : selectedDay && !selectedDay.isOpen ? (
                      <p className="text-muted">{t('book.closedDay')}</p>
                    ) : slotList.some((s) => s.available) ? (
                      <SlotGrid slots={slotList} selected={time} onSelect={(value) => updateParams({ time: value })} />
                    ) : date ? (
                      <p className="text-muted">{t('book.noSlotsDay')}</p>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          )}
        </div>

        {/* 3. Onay */}
        <aside className="min-w-0 lg:sticky lg:top-6 lg:h-fit">
          <StepHeading number={3}>{t('book.stepConfirm')}</StepHeading>
          <Ticket service={service} date={date} time={selectedSlot ? time : null} endTime={selectedSlot?.endTime}>
            {service && selectedSlot && (
              user ? (
                <form onSubmit={handleConfirm} className="mt-5 space-y-4">
                  <DemoNotice />
                  <Field label={t('book.phone')} hint={t('book.phoneHint')}>
                    {(props) => (
                      <input
                        {...props}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        maxLength={20}
                        className={inputClass}
                      />
                    )}
                  </Field>
                  <Field label={t('book.note')}>
                    {(props) => (
                      <textarea
                        {...props}
                        rows={2}
                        maxLength={500}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={t('book.notePlaceholder')}
                        className={inputClass}
                      />
                    )}
                  </Field>
                  <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? t('book.confirming') : t('book.confirm')}
                  </Button>
                </form>
              ) : (
                <div className="mt-5">
                  <p className="text-[15px] text-muted">{t('book.loginRequired')}</p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/login?next=${loginNext}`}
                      className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-marigold font-semibold text-navy hover:bg-[#eba52a]"
                    >
                      {t('nav.login')}
                    </Link>
                    <Link
                      to={`/register?next=${loginNext}`}
                      className="inline-flex h-11 flex-1 items-center justify-center rounded-xl font-medium ring-1 ring-line hover:ring-navy/40"
                    >
                      {t('nav.register')}
                    </Link>
                  </div>
                </div>
              )
            )}
          </Ticket>
        </aside>
      </div>
    </div>
  );
}
