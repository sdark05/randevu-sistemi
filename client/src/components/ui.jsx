import { useEffect, useId, useRef, useState } from 'react';
import { useConfig } from '../context/ConfigContext.jsx';
import { useLang } from '../context/LangContext.jsx';

// Uygulama genelinde kullanılan küçük arayüz parçaları.

const BUTTON_VARIANTS = {
  primary: 'bg-marigold text-navy hover:bg-[#eba52a] font-semibold',
  dark: 'bg-navy text-white hover:bg-navy-2 font-semibold',
  outline: 'bg-white text-ink ring-1 ring-line hover:ring-navy/40',
  ghost: 'text-ink hover:bg-navy/5',
  danger: 'bg-white text-coral ring-1 ring-coral/30 hover:bg-coral-soft',
  link: 'text-navy underline underline-offset-4 decoration-navy/30 hover:decoration-navy px-0',
};
const BUTTON_SIZES = {
  sm: 'h-8 px-3 text-sm rounded-lg',
  md: 'h-11 px-5 text-[15px] rounded-xl',
  lg: 'h-12 px-6 text-base rounded-xl',
};

export function Button({ variant = 'outline', size = 'md', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${variant === 'link' ? 'h-auto' : BUTTON_SIZES[size]} ${className}`}
      {...props}
    />
  );
}

export function Spinner({ label }) {
  const { t } = useLang();
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-navy" />
      <span>{label ?? t('common.loading')}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const { t, errorText } = useLang();
  return (
    <div role="alert" className="rounded-xl bg-coral-soft px-4 py-4 text-coral">
      <p>{errorText(error) || t('common.loadError')}</p>
      {onRetry && (
        <Button variant="danger" size="sm" className="mt-3" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

const STATUS_STYLES = {
  pending: 'bg-marigold-soft text-[#7a4f00]',
  confirmed: 'bg-teal-soft text-teal',
  completed: 'bg-[#e4e8f0] text-navy',
  cancelled: 'bg-coral-soft text-coral',
};
const STATUS_DOTS = {
  pending: 'bg-marigold',
  confirmed: 'bg-teal',
  completed: 'bg-navy',
  cancelled: 'bg-coral',
};

export function StatusBadge({ status }) {
  const { t } = useLang();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[status]}`} aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}

/** Etiket + giriş alanı + ipucu/hata metni */
export function Field({ label, hint, error, optionalLabel, children, className = '' }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const child = typeof children === 'function' ? children({ id, 'aria-describedby': hint || error ? hintId : undefined }) : children;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {optionalLabel && <span className="ml-1 font-normal text-muted">({optionalLabel})</span>}
      </label>
      {child}
      {(hint || error) && (
        <p id={hintId} className={`mt-1.5 text-[13px] ${error ? 'text-coral' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-[15px] text-ink ring-1 ring-line placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-navy disabled:bg-paper';

/** Erişilebilir modal pencere: Esc ile ve arka plana tıklayınca kapanır. */
export function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const { t } = useLang();
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // İlk odaklanabilir alana odaklan
    requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector('input, select, textarea, button:not([data-close])');
      (target || panelRef.current)?.focus();
    });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  const width = size === 'sm' ? 'max-w-md' : 'max-w-xl';

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-navy/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full ${width} flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            className="-mr-2 rounded-lg px-2 text-2xl leading-none text-muted hover:text-ink"
            aria-label={t('common.close')}
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/** Küçük açılır menü (ör. satır işlemleri). items: [{ label, onClick, tone }] */
export function Menu({ label, items, disabled }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-lg leading-none text-muted hover:bg-navy/5 hover:text-ink disabled:opacity-50"
      >
        ⋯
      </button>
      {open && (
        <ul id={menuId} role="menu" className="absolute right-0 z-20 mt-1 min-w-40 overflow-hidden rounded-xl bg-white py-1 shadow-xl ring-1 ring-line">
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`block w-full px-4 py-2 text-left text-[15px] hover:bg-paper ${item.tone === 'danger' ? 'text-coral' : 'text-ink'}`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onClose, busy, danger = true }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'dark'} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[15px] leading-relaxed text-muted">{body}</p>
    </Modal>
  );
}

/**
 * Demo modunda formların üstünde gösterilen uyarı: ziyaretçilerin gerçek kişisel
 * veya sağlık bilgisi girmemesi için (KVKK). DEMO_MODE=false iken görünmez.
 */
export function DemoNotice({ className = '' }) {
  const { t } = useLang();
  const { demoMode } = useConfig();
  if (!demoMode) return null;
  return (
    <div
      role="note"
      className={`flex gap-3 rounded-xl border border-[#efd39a] bg-marigold-soft px-4 py-3 text-sm leading-relaxed text-[#6b4700] ${className}`}
    >
      <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm0 4a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1Zm0 9.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
      </svg>
      <p>
        <strong className="font-semibold">{t('common.demoNoticeTitle')}</strong> {t('common.demoNotice')}
      </p>
    </div>
  );
}
