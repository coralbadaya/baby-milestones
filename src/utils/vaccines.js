import { DAYS_PER_MONTH, ageInMonthsExact, monthFromBirthDate } from './birthDate';

/** The month page for this baby (the one month rule in utils/birthDate.js). */
export function getCurrentMonthFromBirthDate(birthDate) {
  return monthFromBirthDate(birthDate);
}

/** Exact age in months, for vaccine due windows (which use months like 1.5 for 6 weeks). */
export function getVaccineAgeMonths(birthDate) {
  return ageInMonthsExact(birthDate);
}

export function monthToDate(birthDate, monthValue) {
  if (!birthDate || monthValue == null) return null;
  const birth = new Date(birthDate);
  const d = new Date(birth);
  d.setDate(d.getDate() + Math.round(monthValue * DAYS_PER_MONTH));
  return d;
}

export function formatMonthLabel(monthValue) {
  if (monthValue === 0) return 'Birth';
  if (Number.isInteger(monthValue)) return `Month ${monthValue}`;
  return `Month ${monthValue}`;
}

export function getVaccineDueState(vaccine, currentMonth, record) {
  const status = record?.status ?? 'pending';
  if (status === 'done') return 'done';
  if (status === 'skipped') return 'skipped';
  if (currentMonth == null) return 'upcoming';

  const due = vaccine?.dueMonth ?? 0;
  const max = vaccine?.maxMonth ?? due;
  if (currentMonth > max) return 'overdue';
  if (currentMonth >= due && currentMonth <= max) return 'due';
  return 'upcoming';
}

/**
 * What Today says about the schedule: doses in their window now, the next
 * month that has doses, and how many earlier doses have no record yet.
 * A missing record is not treated as a missed dose — most are simply unlogged.
 * @returns {{ dueNow: object[], next: { month: number, items: object[] } | null, unlogged: number, complete: boolean }}
 */
export function summarizeNextVaccines(vaccines, records, currentMonth) {
  const summary = { dueNow: [], next: null, unlogged: 0, complete: false };
  if (!vaccines?.length) return summary;

  const sorted = vaccines
    .slice()
    .sort((a, b) => (a.dueMonth - b.dueMonth) || a.name.localeCompare(b.name));

  let open = 0;
  for (const vaccine of sorted) {
    const state = getVaccineDueState(vaccine, currentMonth, records?.[vaccine.id]);
    if (state === 'done' || state === 'skipped') continue;
    open += 1;
    if (state === 'due') summary.dueNow.push(vaccine);
    else if (state === 'overdue') summary.unlogged += 1;
    else if (!summary.next) summary.next = { month: vaccine.dueMonth, items: [vaccine] };
    else if (summary.next.month === vaccine.dueMonth) summary.next.items.push(vaccine);
  }

  summary.complete = open === 0;
  return summary;
}

export function groupVaccinesByMonth(vaccines) {
  const grouped = new Map();
  vaccines
    .slice()
    .sort((a, b) => (a.dueMonth - b.dueMonth) || a.name.localeCompare(b.name))
    .forEach((v) => {
      const key = String(v.dueMonth);
      if (!grouped.has(key)) grouped.set(key, { month: v.dueMonth, items: [] });
      grouped.get(key).items.push(v);
    });

  return [...grouped.values()];
}

export function computeVaccineStats(vaccines, records, currentMonth) {
  const stats = { total: vaccines.length, done: 0, due: 0, upcoming: 0, overdue: 0, skipped: 0 };
  vaccines.forEach((v) => {
    const state = getVaccineDueState(v, currentMonth, records?.[v.id]);
    if (state === 'done') stats.done += 1;
    else if (state === 'due') stats.due += 1;
    else if (state === 'upcoming') stats.upcoming += 1;
    else if (state === 'overdue') stats.overdue += 1;
    else if (state === 'skipped') stats.skipped += 1;
  });
  return stats;
}

export function formatDateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function toCsv(rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    if (/[,"\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return rows.map((row) => row.map(esc).join(',')).join('\n');
}

export function downloadTextFile(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

