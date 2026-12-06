import { el } from '../dom.js';
import { ui, app } from '../ui.js';
import {
  today,
  monthKey,
  addMonths,
  daysInMonth,
  firstWeekday,
  monthLabel,
} from '../dates.js';
import { activeSection, daySummary, monthStats } from '../store.js';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function renderCalendar() {
  const section = activeSection();
  const key = ui.calMonth;
  const t = today();
  const total = daysInMonth(key);
  const offset = firstWeekday(key);

  const head = el('header', { class: 'cal-head' }, [
    el('h2', { text: monthLabel(key) }),
    el('div', { class: 'nav' }, [
      el('button', {
        type: 'button',
        text: '‹',
        'aria-label': 'Mês anterior',
        onClick: () => {
          ui.calMonth = addMonths(key, -1);
          app.render();
        },
      }),
      el('button', {
        type: 'button',
        text: '›',
        'aria-label': 'Mês seguinte',
        disabled: addMonths(key, 1) > monthKey(t),
        onClick: () => {
          ui.calMonth = addMonths(key, 1);
          app.render();
        },
      }),
    ]),
  ]);

  const cells = [];

  for (let i = 0; i < offset; i += 1) {
    cells.push(el('div', { class: 'cal-day blank' }));
  }

  for (let d = 1; d <= total; d += 1) {
    const day = `${key}-${String(d).padStart(2, '0')}`;
    const future = day > t;
    const summary = future ? { open: 0, done: 0, carried: 0 } : daySummary(day, section.id);

    const marks = [];
    if (summary.open) marks.push(el('span', { class: 'mark open', text: `● ${summary.open}` }));
    if (summary.carried) marks.push(el('span', { class: 'mark', text: `→ ${summary.carried}` }));
    if (summary.done) marks.push(el('span', { class: 'mark', text: `✓ ${summary.done}` }));

    cells.push(
      el(
        'button',
        {
          type: 'button',
          class: `cal-day${future ? ' future' : ''}${day === t ? ' is-today' : ''}`,
          disabled: future,
          'aria-label': `Dia ${d}`,
          onClick: () => {
            ui.day = day;
            ui.mode = 'day';
            app.render();
          },
        },
        [el('span', { class: 'num', text: String(d) }), ...marks]
      )
    );
  }

  // Conta cada nota uma vez, e nao em todo dia por onde ela passou.
  const stats = monthStats(key, section.id);
  const totals = `No mês: ${stats.open} pendente${stats.open === 1 ? '' : 's'} · ${
    stats.done
  } concluída${stats.done === 1 ? '' : 's'}`;

  return el('section', { class: 'sheet plain' }, [
    head,
    el('p', { class: 'cal-totals', text: `${section.name} — ${totals}` }),
    el('div', { class: 'cal-grid' }, [
      ...WEEKDAYS.map((w) => el('div', { class: 'cal-weekday', text: w })),
      ...cells,
    ]),
  ]);
}
