const pad = (n) => String(n).padStart(2, '0');

export function iso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function today() {
  return iso(new Date());
}

export function parse(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day, n) {
  const d = parse(day);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function diffDays(from, to) {
  return Math.round((parse(to) - parse(from)) / 86400000);
}

export function short(day) {
  const [, m, d] = day.split('-');
  return `${d}/${m}`;
}

export function monthKey(day) {
  return day.slice(0, 7);
}

export function addMonths(key, n) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function firstWeekday(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).getDay();
}

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function longDate(day) {
  return capitalize(
    parse(day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  );
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return capitalize(
    new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  );
}

export function weekdayShort(day) {
  return parse(day).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
}

export function pageTitle(day) {
  const t = today();
  if (day === t) return 'Hoje';
  if (day === addDays(t, -1)) return 'Ontem';
  if (day === addDays(t, 1)) return 'Amanhã';
  return capitalize(parse(day).toLocaleDateString('pt-BR', { weekday: 'long' }));
}

export function nowTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
