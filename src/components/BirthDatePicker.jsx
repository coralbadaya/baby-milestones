import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';
import milestones from '../data/milestones';
import { interact } from '../utils/haptics';
import { useBackToClose } from '../hooks/useBackToClose';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  WEEKDAY_NAMES,
  addDays,
  buildMonthGrid,
  compareDates,
  daysInMonth,
  describeAge,
  formatLongDate,
  formatShortDate,
  monthOfLife,
  parseIsoDate,
  toIsoDate,
  todayParts,
} from '../utils/birthDate';

/** How many calendar years back the year chips go. The app follows the first three years. */
const YEARS_BACK = 4;

const ARROW_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** The latest day in a month that is not after today. */
function lastAllowedDay(year, month, today) {
  const end = daysInMonth(year, month);
  return year === today.year && month === today.month ? Math.min(end, today.day) : end;
}

function BirthDateSheet({ initial, onClose, onConfirm, subjectName = '', confirmLabel = '' }) {
  const today = useMemo(() => todayParts(), []);
  const start = initial && compareDates(initial, today) <= 0 ? initial : null;
  const [draft, setDraft] = useState(start);
  const [cursor, setCursor] = useState(start ?? today);
  const sheetRef = useRef(null);
  const moveFocus = useRef(true);
  const titleId = useId();

  const years = useMemo(() => {
    const list = Array.from({ length: YEARS_BACK + 1 }, (_, i) => today.year - i);
    if (start && !list.includes(start.year)) list.push(start.year);
    return list;
  }, [today, start]);

  const weeks = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor.year, cursor.month]);
  const age = draft ? describeAge(draft, today) : null;
  const month = draft ? monthOfLife(draft, today) : null;
  const monthTitle = month ? milestones.find((entry) => entry.month === month)?.title : null;

  // Keep focus on the day the keyboard is on, including after a month change.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    sheetRef.current?.querySelector(`[data-day="${cursor.day}"]`)?.focus();
  }, [cursor]);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);

  const isAfterToday = (parts) => compareDates(parts, today) > 0;

  /** Jump the calendar to another month, carrying the chosen day along when there is one. */
  const showMonth = (year, monthIndex) => {
    const day = Math.min((draft ?? cursor).day, lastAllowedDay(year, monthIndex, today));
    const next = { year, month: monthIndex, day };
    setCursor(next);
    if (draft) setDraft(next);
    interact('tap', 'selection');
  };

  const pickDay = (day) => {
    const next = { year: cursor.year, month: cursor.month, day };
    setCursor(next);
    setDraft(next);
    interact('tap', 'light');
  };

  const pickToday = () => {
    moveFocus.current = true;
    setCursor(today);
    setDraft(today);
    interact('tap', 'light');
  };

  const onGridKeyDown = (event) => {
    let next = null;
    if (ARROW_STEPS[event.key]) next = addDays(cursor, ARROW_STEPS[event.key]);
    else if (event.key === 'Home') next = { ...cursor, day: 1 };
    else if (event.key === 'End') next = { ...cursor, day: lastAllowedDay(cursor.year, cursor.month, today) };
    if (!next) return;
    event.preventDefault();
    if (isAfterToday(next)) return;
    moveFocus.current = true;
    setCursor(next);
  };

  // The phone's Back button closes the sheet; it does not leave the page.
  useBackToClose(true, onClose);

  const onSheetKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...sheetRef.current.querySelectorAll('button:not([disabled]):not([tabindex="-1"])')];
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const confirm = () => {
    if (!draft) return;
    interact('check', 'success');
    onConfirm(toIsoDate(draft));
  };

  return (
    <div className="bdp-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={sheetRef}
        className="bdp-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onSheetKeyDown}
      >
        <span className="bdp-sheet__grabber" aria-hidden="true" />
        <header className="bdp-sheet__head">
          <h2 id={titleId} className="bdp-sheet__title">When was {subjectName || 'your baby'} born?</h2>
          <button type="button" className="bdp-sheet__close" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="bdp-years" role="group" aria-label="Year">
          {years.map((year) => (
            <button
              key={year}
              type="button"
              className={`bdp-chip${cursor.year === year ? ' bdp-chip--on' : ''}`}
              aria-pressed={cursor.year === year}
              onClick={() => showMonth(year, year === today.year ? Math.min(cursor.month, today.month) : cursor.month)}
            >
              {year}
            </button>
          ))}
        </div>

        <div className="bdp-months" role="group" aria-label="Month">
          {MONTH_SHORT.map((label, index) => {
            const future = cursor.year === today.year && index > today.month;
            return (
              <button
                key={label}
                type="button"
                className={`bdp-chip bdp-chip--month${cursor.month === index ? ' bdp-chip--on' : ''}`}
                aria-pressed={cursor.month === index}
                aria-label={MONTH_NAMES[index]}
                disabled={future}
                onClick={() => showMonth(cursor.year, index)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="bdp-cal">
          <div className="bdp-cal__head">
            <p className="bdp-cal__month" aria-live="polite">{MONTH_NAMES[cursor.month]} {cursor.year}</p>
            <button type="button" className="bdp-cal__today" onClick={pickToday}>Born today</button>
          </div>
          <div className="bdp-cal__weekdays" aria-hidden="true">
            {WEEKDAY_NAMES.map((name) => <span key={name}>{name[0]}</span>)}
          </div>
          <div className="bdp-cal__grid" role="group" aria-label={`${MONTH_NAMES[cursor.month]} ${cursor.year}`} onKeyDown={onGridKeyDown}>
            {weeks.flat().map((day, index) => {
              if (!day) return <span key={`blank-${index}`} className="bdp-day bdp-day--blank" aria-hidden="true" />;
              const parts = { year: cursor.year, month: cursor.month, day };
              const selected = Boolean(draft) && compareDates(parts, draft) === 0;
              const isToday = compareDates(parts, today) === 0;
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  className={`bdp-day${selected ? ' bdp-day--on' : ''}${isToday ? ' bdp-day--today' : ''}`}
                  tabIndex={cursor.day === day ? 0 : -1}
                  aria-pressed={selected}
                  aria-label={`${formatLongDate(parts)}${isToday ? ', today' : ''}`}
                  disabled={isAfterToday(parts)}
                  onClick={() => pickDay(day)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`bdp-result${draft ? ' bdp-result--set' : ''}`} aria-live="polite">
          <span className="td-tile td-tone-peach bdp-result__tile" aria-hidden="true">
            <Icon name="baby" size={24} />
          </span>
          {draft && age ? (
            <p className="bdp-result__copy">
              <span className="bdp-result__date">{formatLongDate(draft)}</span>
              <span className="bdp-result__age">{age.label}</span>
              <span className="bdp-result__month">
                Month {month}{monthTitle ? `: ${monthTitle}` : ''}
              </span>
            </p>
          ) : (
            <p className="bdp-result__copy">
              <span className="bdp-result__date">Tap the day {subjectName || 'your baby'} arrived</span>
              <span className="bdp-result__age">You will see their age and this month before anything is saved.</span>
            </p>
          )}
        </div>

        <button type="button" className="btn-primary bdp-confirm" onClick={confirm} disabled={!draft}>
          {draft ? (confirmLabel || `See month ${month}`) : 'Choose a day'}
          {draft && <Icon name="arrow-right" size={18} weight="bold" />}
        </button>
      </div>
    </div>
  );
}

/**
 * Birth-date picker: a button that opens a sheet with year and month chips,
 * a day grid, and the baby's age for the chosen day. Nothing is saved until
 * the parent confirms.
 *
 * @param {{
 *   value: string,
 *   onChange: (iso: string) => void,
 *   labelId: string,
 *   variant?: 'cta' | 'row' | 'chip', // chip: a small inline button, e.g. on an Account row
 *   subjectName?: string,  // "When was Mia born?" instead of "your baby"
 *   placeholder?: string,  // trigger text before a date is chosen
 *   confirmLabel?: string, // replaces "See month N" on the confirm button
 *   prefix?: string,       // shown before the date on the trigger ("Born")
 * }} props
 */
function BirthDatePicker({
  value,
  onChange,
  labelId,
  variant = 'cta',
  subjectName = '',
  placeholder = 'Choose the date',
  confirmLabel = '',
  prefix = '',
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const valueId = useId();
  const selected = parseIsoDate(value);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  const confirm = useCallback((iso) => {
    setOpen(false);
    onChange(iso);
    triggerRef.current?.focus();
  }, [onChange]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`bdp-trigger bdp-trigger--${variant}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => { interact('tap', 'light'); setOpen(true); }}
      >
        <Icon name="calendar" size={variant === 'chip' ? 16 : 22} />
        <span id={valueId} className="bdp-trigger__value">
          {selected ? `${prefix ? `${prefix} ` : ''}${formatShortDate(selected)}` : placeholder}
        </span>
        {variant === 'row' && (
          <span className="bdp-trigger__hint">{selected ? 'Change' : 'Add'}</span>
        )}
        {variant === 'cta' && <Icon name="arrow-right" size={18} weight="bold" />}
        {variant === 'chip' && <Icon name="pencil" size={14} className="bdp-trigger__edit" />}
      </button>
      {open && createPortal(
        <BirthDateSheet
          initial={selected}
          onClose={close}
          onConfirm={confirm}
          subjectName={subjectName}
          confirmLabel={confirmLabel}
        />,
        document.body,
      )}
    </>
  );
}

export default BirthDatePicker;
