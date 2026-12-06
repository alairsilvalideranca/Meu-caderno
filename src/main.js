import './styles.css';
import { el, clear } from './dom.js';
import { ui, app } from './ui.js';
import { today, monthKey } from './dates.js';
import * as alarm from './alarm.js';
import {
  state,
  save,
  rollover,
  activeSection,
  addSection,
  renameSection,
  removeSection,
  countSectionNotes,
} from './store.js';
import { renderSheet, dueAlarms, completeAlarmItem } from './views/sheet.js';
import { renderPages } from './views/pages.js';
import { renderCalendar } from './views/calendar.js';
import { renderDash } from './views/dash.js';

const MENUS = [
  { id: 'tarefas', label: 'Tarefas' },
  { id: 'dash', label: 'Dash' },
];

function renderMenus() {
  const nav = clear(document.getElementById('menus'));
  for (const menu of MENUS) {
    nav.append(
      el('button', {
        type: 'button',
        class: 'menu-btn',
        text: menu.label,
        'aria-current': String(ui.menu === menu.id),
        onClick: () => {
          ui.menu = menu.id;
          ui.deletingId = null;
          if (menu.id === 'dash') ui.dashMonth = monthKey(today());
          app.render();
        },
      })
    );
  }
}

function sectionTab(section) {
  const current = section.id === state.activeSectionId;

  if (current && ui.renamingId === section.id) {
    const input = el('input', {
      type: 'text',
      class: 'tab-name-input',
      value: section.name,
      maxLength: 24,
      'aria-label': 'Nome da aba',
      onBlur: (e) => commitRename(section, e.target.value),
      onKeydown: (e) => {
        if (e.key === 'Enter') e.target.blur();
        if (e.key === 'Escape') {
          ui.renamingId = null;
          app.render();
        }
      },
    });
    queueMicrotask(() => {
      input.focus();
      input.select();
    });
    return el('span', { class: 'tab', 'aria-current': 'true', style: { '--tab-color': section.color } }, [
      el('span', { class: 'dot' }),
      input,
    ]);
  }

  const children = [el('span', { class: 'dot' }), document.createTextNode(section.name)];

  if (current && state.sections.length > 1) {
    children.push(
      el('button', {
        type: 'button',
        class: 'close',
        text: '×',
        'aria-label': `Excluir a aba ${section.name}`,
        onClick: (e) => {
          e.stopPropagation();
          ui.deletingId = section.id;
          app.render();
        },
      })
    );
  }

  return el(
    'button',
    {
      type: 'button',
      class: 'tab',
      'aria-current': String(current),
      style: { '--tab-color': section.color },
      onClick: () => {
        if (current) ui.renamingId = section.id;
        else {
          state.activeSectionId = section.id;
          ui.deletingId = null;
          save();
        }
        app.render();
      },
    },
    children
  );
}

function commitRename(section, value) {
  const name = value.trim();
  if (name) renameSection(section, name);
  ui.renamingId = null;
  app.render();
}

function newSectionField() {
  const input = el('input', {
    type: 'text',
    placeholder: 'Nome da aba',
    maxLength: 24,
    'aria-label': 'Nome da nova aba',
    onKeydown: (e) => {
      if (e.key === 'Enter') confirm();
      if (e.key === 'Escape') {
        ui.newSection = false;
        app.render();
      }
    },
  });
  queueMicrotask(() => input.focus());

  function confirm() {
    const name = input.value.trim();
    if (name) {
      addSection(name);
      ui.mode = 'day';
      ui.day = today();
    }
    ui.newSection = false;
    app.render();
  }

  return el('span', { class: 'tab-new' }, [
    input,
    el('button', { type: 'button', text: '✓', 'aria-label': 'Criar aba', onClick: confirm }),
    el('button', {
      type: 'button',
      text: '×',
      'aria-label': 'Cancelar',
      onClick: () => {
        ui.newSection = false;
        app.render();
      },
    }),
  ]);
}

function renderTabs() {
  const tabs = clear(document.getElementById('tabs'));
  // O Dash soma todas as abas, entao elas ficam escondidas nele.
  tabs.hidden = ui.menu !== 'tarefas';
  if (tabs.hidden) return;

  for (const section of state.sections) tabs.append(sectionTab(section));

  if (ui.newSection) {
    tabs.append(newSectionField());
  } else {
    tabs.append(
      el('button', {
        type: 'button',
        class: 'tab-add',
        text: '+',
        'aria-label': 'Criar aba',
        onClick: () => {
          ui.newSection = true;
          app.render();
        },
      })
    );
  }
}

function renderNotice() {
  const slot = clear(document.getElementById('notice-slot'));
  if (ui.menu !== 'tarefas' || !ui.deletingId) return;
  const section = state.sections.find((s) => s.id === ui.deletingId);
  if (!section) {
    ui.deletingId = null;
    return;
  }

  const count = countSectionNotes(section.id);
  const message =
    count === 0
      ? `Excluir a aba "${section.name}"? Ela não tem notas.`
      : `Excluir a aba "${section.name}" e ${count} nota${count > 1 ? 's' : ''}? Não dá para desfazer.`;

  slot.append(
    el('div', { class: 'notice', role: 'alertdialog' }, [
      el('span', { text: message }),
      el('span', { class: 'notice-actions' }, [
        el('button', {
          type: 'button',
          text: 'Cancelar',
          onClick: () => {
            ui.deletingId = null;
            app.render();
          },
        }),
        el('button', {
          type: 'button',
          class: 'danger',
          text: 'Excluir',
          onClick: () => {
            removeSection(section);
            ui.deletingId = null;
            ui.mode = 'day';
            app.render();
          },
        }),
      ]),
    ])
  );
}

function renderMain() {
  const main = clear(document.getElementById('main'));

  if (ui.menu === 'dash') {
    main.className = '';
    main.append(renderDash());
    return;
  }

  const section = activeSection();
  main.className = 'workspace';
  main.style.setProperty('--tab-color', section.color);
  main.append(renderPages(), ui.mode === 'month' ? renderCalendar() : renderSheet());
}

function render() {
  renderMenus();
  renderTabs();
  renderNotice();
  renderMain();
  updateSoundButton();
  alarm.scan();
}

app.render = render;

function updateSoundButton() {
  const btn = document.getElementById('sound-btn');
  btn.classList.toggle('ready', ui.soundReady);
  btn.title = ui.soundReady
    ? 'Som liberado neste aparelho'
    : 'Toque uma vez para liberar o som do alarme neste aparelho';
  btn.querySelector('.sound-label').textContent = ui.soundReady ? 'Som liberado' : 'Testar som';
}

document.getElementById('sound-btn').onclick = () => {
  alarm.testSound();
  ui.soundReady = true;
  updateSoundButton();
};

alarm.configure({
  getDue: dueAlarms,
  onComplete: completeAlarmItem,
  onDismiss: () => render(),
});

/** Vira o dia com o app aberto: migra as pendentes e volta para hoje. */
function refreshDay() {
  const t = today();
  const wasOnToday = ui.day === lastToday;
  rollover();
  lastToday = t;
  if (wasOnToday || ui.day > t) ui.day = t;
  render();
}

let lastToday = today();
rollover();
render();
alarm.start();

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && today() !== lastToday) refreshDay();
});
setInterval(() => {
  if (today() !== lastToday) refreshDay();
}, 60000);
