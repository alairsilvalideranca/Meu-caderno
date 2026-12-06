import { el } from '../dom.js';
import { ui, app } from '../ui.js';
import { today, monthKey, addMonths, monthLabel } from '../dates.js';
import { state, monthStats } from '../store.js';

function card(kind, value, label) {
  return el('div', { class: `card ${kind}` }, [
    el('div', { class: 'value', text: String(value) }),
    el('div', { class: 'label', text: label }),
  ]);
}

function bar(label, value, max, color, isDone) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return el('div', { class: 'bar-row' }, [
    el('span', { text: label }),
    el('div', { class: 'bar-track' }, [
      el('div', {
        class: `bar-fill${isDone ? ' done' : ''}`,
        style: { width: `${pct}%`, ...(isDone ? {} : { background: color }) },
      }),
    ]),
    el('span', { class: 'bar-value', text: String(value) }),
  ]);
}

export function renderDash() {
  const key = ui.dashMonth;
  const totals = monthStats(key, null);
  const perSection = state.sections.map((section) => ({
    section,
    stats: monthStats(key, section.id),
  }));
  const max = Math.max(1, ...perSection.map((s) => Math.max(s.stats.added, s.stats.done)));

  const head = el('header', { class: 'dash-head' }, [
    el('h2', { text: monthLabel(key) }),
    el('div', { class: 'nav' }, [
      el('button', {
        type: 'button',
        text: '‹',
        'aria-label': 'Mês anterior',
        onClick: () => {
          ui.dashMonth = addMonths(key, -1);
          app.render();
        },
      }),
      el('button', {
        type: 'button',
        text: '›',
        'aria-label': 'Mês seguinte',
        disabled: addMonths(key, 1) > monthKey(today()),
        onClick: () => {
          ui.dashMonth = addMonths(key, 1);
          app.render();
        },
      }),
    ]),
  ]);

  const bySection = el(
    'div',
    { class: 'by-section' },
    perSection.map(({ section, stats }) =>
      el(
        'div',
        { class: 'section-stat', style: { '--tab-color': section.color } },
        [
          el('h3', { text: section.name, style: { color: section.color } }),
          bar('Adicionados', stats.added, max, section.color, false),
          bar('Concluídos', stats.done, max, section.color, true),
          el('p', {
            class: 'section-open',
            text: `${stats.open} ainda pendente${stats.open === 1 ? '' : 's'}`,
          }),
        ]
      )
    )
  );

  return el('section', { class: 'dash' }, [
    head,
    el('div', { class: 'cards' }, [
      card('added', totals.added, 'Adicionados no mês'),
      card('done', totals.done, 'Concluídos no mês'),
      card('open', totals.open, 'Ainda pendentes'),
    ]),
    bySection,
    el('p', {
      class: 'dash-note',
      text:
        '"Adicionados" conta as notas pelo dia em que foram criadas, e "concluídos" pelo dia em que foram marcadas como feitas. Uma nota criada em um mês e concluída no seguinte entra em adicionados no primeiro e em concluídos no segundo. Cada tarefa fixa conta 1 adicionada por dia e 1 concluída por dia concluído.',
    }),
  ]);
}
