import { el } from '../dom.js';
import { ui, app } from '../ui.js';
import { today, monthKey, short, pageTitle, weekdayShort } from '../dates.js';
import { state, activeSection, activeDay, daySummary, pinnedFor } from '../store.js';

/** Dias com conteudo na secao, mais hoje, do mais recente para o mais antigo. */
function dayList(sectionId) {
  const days = new Set([today()]);
  for (const note of state.notes) {
    if (note.sectionId !== sectionId) continue;
    days.add(note.createdDay);
    days.add(activeDay(note));
  }
  for (const pin of state.pinned) {
    if (pin.sectionId !== sectionId) continue;
    days.add(pin.startDay);
  }
  for (const key of Object.keys(state.pinnedLog)) {
    const [pinId, day] = key.split('|');
    const pin = state.pinned.find((p) => p.id === pinId);
    if (pin && pin.sectionId === sectionId) days.add(day);
  }
  const t = today();
  for (const pin of state.pinned) {
    if (pin.sectionId === sectionId && (!pin.endDay || pin.endDay >= t)) days.add(t);
  }
  return [...days].filter((d) => d <= today()).sort((a, b) => b.localeCompare(a));
}

function summaryLabel(day, sectionId) {
  const s = daySummary(day, sectionId);
  const pins = pinnedFor(day, sectionId).length;
  const bits = [];
  if (s.open) bits.push(`${s.open} pendente${s.open > 1 ? 's' : ''}`);
  if (s.carried) bits.push(`${s.carried} migrada${s.carried > 1 ? 's' : ''}`);
  if (s.done) bits.push(`${s.done} concluída${s.done > 1 ? 's' : ''}`);
  if (!bits.length) return pins ? 'sem notas' : 'página em branco';
  return bits.join(' · ');
}

export function renderPages() {
  const section = activeSection();
  const monthActive = ui.mode === 'month';

  const children = [
    el('p', { class: 'pages-title', text: 'Páginas' }),
    el(
      'button',
      {
        type: 'button',
        class: 'page-item month-item',
        'aria-current': String(monthActive),
        onClick: () => {
          ui.mode = monthActive ? 'day' : 'month';
          if (ui.mode === 'month') ui.calMonth = monthKey(ui.day);
          app.render();
        },
      },
      [document.createTextNode('📅 Mês inteiro')]
    ),
  ];

  for (const day of dayList(section.id)) {
    const current = !monthActive && day === ui.day;
    children.push(
      el(
        'button',
        {
          type: 'button',
          class: 'page-item',
          'aria-current': String(current),
          onClick: () => {
            ui.day = day;
            ui.mode = 'day';
            app.render();
          },
        },
        [
          document.createTextNode(
            day === today() ? 'Hoje' : `${short(day)} · ${weekdayShort(day)}`
          ),
          el('span', { class: 'meta', text: summaryLabel(day, section.id) }),
        ]
      )
    );
  }

  return el('aside', { class: 'pages', 'aria-label': 'Páginas por dia' }, children);
}

export { pageTitle };
