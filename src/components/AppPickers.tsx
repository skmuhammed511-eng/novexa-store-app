import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Calendar, Check, ChevronDown, Search, X } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  badge?: string;
}

interface SelectFieldTriggerProps {
  valueLabel: string;
  placeholder?: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Clean native-app-feeling single-line trigger button that opens a custom popup modal
 * instead of an ugly browser `<select>` or `<input type="date">`.
 */
export function SelectFieldTrigger({
  valueLabel,
  placeholder = 'Select',
  icon,
  onClick,
  disabled = false,
  className = '',
  ariaLabel,
}: SelectFieldTriggerProps) {
  const hasValue = Boolean(valueLabel && valueLabel.trim());
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel || placeholder}
      className={`w-full min-h-[48px] px-4 rounded-xl bg-white border border-slate-300 hover:border-slate-400 active:scale-[0.99] transition-all flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      <span className="flex items-center gap-2.5 min-w-0 flex-1">
        {icon && <span className="text-[#0266b8] shrink-0 flex items-center">{icon}</span>}
        <span
          className={`text-sm truncate ${
            hasValue ? 'font-semibold text-[#0f172a]' : 'font-medium text-slate-400'
          }`}
        >
          {hasValue ? valueLabel : placeholder}
        </span>
      </span>
      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
    </button>
  );
}

interface AppSelectModalProps<T extends string = string> {
  open: boolean;
  title: string;
  subtitle?: string;
  value: T;
  options: SelectOption<T>[];
  searchable?: boolean;
  searchPlaceholder?: string;
  onSelect: (value: T) => void;
  onClose: () => void;
}

/**
 * Polished floating app-style selection modal with backdrop blur, optional search bar,
 * icons, sublabels, and active checkmark indicator.
 */
export function AppSelectModal<T extends string = string>({
  open,
  title,
  subtitle,
  value,
  options,
  searchable = false,
  searchPlaceholder = 'Search...',
  onSelect,
  onClose,
}: AppSelectModalProps<T>) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel || '').toLowerCase().includes(q) ||
        (opt.badge || '').toLowerCase().includes(q)
    );
  }, [options, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[80dvh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-[#0f172a] truncate">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {searchable && (
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 shrink-0">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm text-[#0f172a] focus:outline-none focus:border-[#0266b8]"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto thin-scrollbar p-2.5 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No matches found</div>
          ) : (
            filtered.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    active
                      ? 'bg-sky-50 border border-sky-200 text-[#0266b8]'
                      : 'border border-transparent hover:bg-slate-50 text-[#0f172a]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {opt.icon && (
                      <span
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-white text-[#0266b8] shadow-xs' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opt.icon}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug truncate">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5 truncate">
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {opt.badge && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {opt.badge}
                      </span>
                    )}
                    {active && (
                      <span className="h-6 w-6 rounded-full bg-[#0266b8] text-white flex items-center justify-center">
                        <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatReadableDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, m, d] = parts;
  if (m < 1 || m > 12) return iso;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

interface AppDatePickerModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  value: string; // YYYY-MM-DD
  onConfirm: (isoDate: string) => void;
  onClose: () => void;
}

/**
 * Custom native-app-style Day / Month / Year birthday picker modal.
 * Replaces ugly OS/browser `<input type="date">` popups everywhere.
 */
export function AppDatePickerModal({
  open,
  title = 'Select Date of Birth',
  subtitle = 'Please choose your real birth date',
  value,
  onConfirm,
  onClose,
}: AppDatePickerModalProps) {
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: 100 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const [selYear, setSelYear] = useState(2005);
  const [selMonth, setSelMonth] = useState(0);
  const [selDay, setSelDay] = useState(1);

  useEffect(() => {
    if (!open) return;
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      setSelYear(y);
      setSelMonth(Math.max(0, Math.min(11, m - 1)));
      setSelDay(d);
    } else {
      setSelYear(2005);
      setSelMonth(0);
      setSelDay(1);
    }
  }, [open, value]);

  const maxDay = daysInMonth(selYear, selMonth);
  const clampedDay = Math.min(selDay, maxDay);
  const days = useMemo(() => Array.from({ length: maxDay }, (_, i) => i + 1), [maxDay]);

  if (!open) return null;

  const isoPreview = `${selYear}-${String(selMonth + 1).padStart(2, '0')}-${String(
    clampedDay
  ).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-sky-50 border border-sky-200 text-[#0266b8] flex items-center justify-center shrink-0">
              <Calendar className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-[#0f172a] truncate">{title}</h3>
              <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Selected Date Preview Banner */}
        <div className="mx-4 mt-4 p-3 rounded-2xl bg-sky-50 border border-sky-200/80 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0266b8]">
            Selected Date
          </p>
          <p className="text-lg font-bold text-[#0f172a] mt-0.5 tabular-nums">
            {clampedDay} {MONTHS[selMonth]} {selYear}
          </p>
        </div>

        {/* 3 Clean Scrollable Picker Columns: Day | Month | Year */}
        <div className="grid grid-cols-3 gap-2 p-4">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 text-center">
              Day
            </p>
            <div className="h-48 overflow-y-auto thin-scrollbar rounded-2xl bg-slate-50 border border-slate-200 p-1 space-y-0.5">
              {days.map((d) => {
                const active = d === clampedDay;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelDay(d)}
                    className={`w-full py-2 rounded-xl text-sm font-semibold tabular-nums cursor-pointer transition-all ${
                      active
                        ? 'bg-[#0266b8] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 text-center">
              Month
            </p>
            <div className="h-48 overflow-y-auto thin-scrollbar rounded-2xl bg-slate-50 border border-slate-200 p-1 space-y-0.5">
              {MONTHS.map((m, idx) => {
                const active = idx === selMonth;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelMonth(idx)}
                    className={`w-full py-2 px-1 rounded-xl text-xs font-semibold cursor-pointer transition-all truncate ${
                      active
                        ? 'bg-[#0266b8] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {m.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 text-center">
              Year
            </p>
            <div className="h-48 overflow-y-auto thin-scrollbar rounded-2xl bg-slate-50 border border-slate-200 p-1 space-y-0.5">
              {years.map((y) => {
                const active = y === selYear;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setSelYear(y)}
                    className={`w-full py-2 rounded-xl text-sm font-semibold tabular-nums cursor-pointer transition-all ${
                      active
                        ? 'bg-[#0266b8] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="secondary-btn flex-1 min-h-[46px] rounded-full text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(isoPreview);
              onClose();
            }}
            className="autoplay-btn flex-1 min-h-[46px] rounded-full text-sm font-bold cursor-pointer"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
