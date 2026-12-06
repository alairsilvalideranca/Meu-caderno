import { el } from '../dom.js';
import { ui, app } from '../ui.js';
import * as alarm from '../alarm.js';
import {
  today,
  addDays,
  short,
  longDate,
  pageTitle,
  nowTime,
} from '../dates.js';
import {
  state,
  save,
  activeSection,
  activeDay,
  addNote,
  addPinned,
  toggleNote,
  removeNote,
  notesFor,
  pinnedFor,
  isPinnedDone,
  togglePinned,
  stopPinned,
  pinnedKey,
} from '../store.js';

function timeIsLate(time, day, done) {
  return !done && day === today() && time && time < nowTime();
}

/** Linha de uma nota comum. "editable" vale so na pagina de hoje. */
function noteRow(note, day, { editable, readonly, tag }) {
  // Numa pagina por onde a nota so passou ela nao risca nem marca: e consulta.
  const showDone = note.done && !readonly;
  const classes = ['note'];
  if (showDone) classes.push('done');
  if (readonly) classes.push('readonly');

  const check = el('button', {
    type: 'button',
    class: 'chk',
    text: showDone ? '✓' : '',
    disabled: !editable,
    'aria-label': note.done ? 'Desmarcar nota' : 'Concluir nota',
    onClick: () => {
      toggleNote(note);
      alarm.forget(`note:${note.id}:${today()}`);
      app.render();
    },
  });

  let textNode;
  if (ui.editingNoteId === note.id) {
    textNode = el('input', {
      type: 'text',
      class: 'txt txt-input',
      value: note.text,
      maxLength: 200,
      onBlur: (e) => commitText(note, e.target.value),
      onKeydown: (e) => {
        if (e.key === 'Enter') e.target.blur();
        if (e.key === 'Escape') {
          ui.editingNoteId = null;
          app.render();
        }
      },
    });
    queueMicrotask(() => {
      textNode.focus();
      textNode.select();
    });
  } else {
    textNode = el('button', {
      type: 'button',
      class: 'txt',
      text: note.text,
      onClick: () => {
        if (!editable) return;
        ui.editingNoteId = note.id;
        app.render();
      },
    });
  }

  const parts = [check, textNode];

  if (tag) parts.push(el('span', { class: `tag${tag.muted ? ' muted' : ''}`, text: tag.text }));

  parts.push(timeControl(note, day, editable));

  if (editable) {
    parts.push(
      el('button', {
        type: 'button',
        class: 'del',
        text: '×',
        'aria-label': 'Apagar nota',
        onClick: () => {
          removeNote(note);
          app.render();
        },
      })
    );
  }

  return el('li', { class: classes.join(' ') }, parts);
}

function commitText(note, value) {
  const text = value.trim();
  if (text) {
    note.text = text;
    save();
  }
  ui.editingNoteId = null;
  app.render();
}

/** Relogio da nota: define, muda e liga/desliga o alarme. */
function timeControl(item, day, editable) {
  const key = item.id;

  if (ui.editingTimeId === key && editable) {
    const input = el('input', {
      type: 'time',
      value: item.time || '',
      onChange: (e) => {
        item.time = e.target.value || null;
        if (!item.time) item.alarm = false;
        else if (item.alarm === undefined) item.alarm = true;
        save();
        ui.editingTimeId = null;
        app.render();
      },
      onBlur: () => {
        ui.editingTimeId = null;
        app.render();
      },
    });
    queueMicrotask(() => input.focus());
    return input;
  }

  if (!item.time) {
    if (!editable) return null;
    return el('button', {
      type: 'button',
      class: 'icon-toggle',
      text: '⏰',
      'aria-label': 'Definir horário de término',
      onClick: () => {
        ui.editingTimeId = key;
        app.render();
      },
    });
  }

  const late = timeIsLate(item.time, day, item.done);
  const label = el('button', {
    type: 'button',
    class: `time-btn${late ? ' late' : ''}`,
    text: item.time,
    disabled: !editable,
    'aria-label': `Horário ${item.time}. Tocar para mudar`,
    onClick: () => {
      ui.editingTimeId = key;
      app.render();
    },
  });

  const bell = el('button', {
    type: 'button',
    class: 'icon-toggle',
    text: item.alarm ? '🔔' : '🔕',
    'aria-pressed': String(Boolean(item.alarm)),
    disabled: !editable,
    'aria-label': item.alarm ? 'Desligar alarme' : 'Ligar alarme',
    onClick: () => {
      item.alarm = !item.alarm;
      if (item.alarm) alarm.unlockAudio();
      save();
      app.render();
    },
  });

  return el('span', { class: 'note-time' }, [label, bell]);
}

/** Linha de uma tarefa fixa, concluida dia a dia. */
function pinnedRow(pin, day, editable) {
  const done = isPinnedDone(pin, day);
  const check = el('button', {
    type: 'button',
    class: 'chk',
    text: done ? '✓' : '',
    disabled: !editable,
    'aria-label': done ? 'Desmarcar tarefa fixa' : 'Concluir tarefa fixa',
    onClick: () => {
      togglePinned(pin, day);
      alarm.forget(`pin:${pin.id}:${day}`);
      app.render();
    },
  });

  const text = el('span', { class: 'txt', text: pin.text });
  const parts = [check, text, el('span', { class: 'tag muted', text: '📌 fixa' })];
  parts.push(timeControl(pin, day, editable));

  if (editable) {
    parts.push(
      el('button', {
        type: 'button',
        class: 'del',
        text: '×',
        'aria-label': 'Parar de repetir esta tarefa',
        onClick: () => {
          stopPinned(pin);
          app.render();
        },
      })
    );
  }

  return el('li', { class: `note${done ? ' done' : ''}` }, parts);
}

function composeBox(section) {
  // O texto fica no estado para nao se perder quando o horario ou o pin redesenham a linha.
  const input = el('input', {
    type: 'text',
    placeholder: 'Adicionar nota…',
    maxLength: 200,
    autocomplete: 'off',
    value: ui.composeText,
    'aria-label': 'Texto da nota',
    onInput: (e) => {
      ui.composeText = e.target.value;
    },
    onKeydown: (e) => {
      if (e.key === 'Enter') submit();
    },
  });

  const time = el('input', {
    type: 'time',
    value: ui.composeTime,
    'aria-label': 'Horário de término',
    onChange: (e) => {
      ui.composeTime = e.target.value;
      app.render();
    },
  });

  const bell =
    ui.composeTime &&
    el('button', {
      type: 'button',
      class: 'icon-toggle',
      text: ui.composeAlarm ? '🔔' : '🔕',
      'aria-pressed': String(ui.composeAlarm),
      'aria-label': ui.composeAlarm ? 'Alarme ligado' : 'Alarme desligado',
      onClick: () => {
        ui.composeAlarm = !ui.composeAlarm;
        if (ui.composeAlarm) alarm.unlockAudio();
        app.render();
      },
    });

  const pin = el('button', {
    type: 'button',
    class: 'icon-toggle',
    text: '📌',
    'aria-pressed': String(ui.composePinned),
    'aria-label': ui.composePinned ? 'Tarefa fixa ligada' : 'Marcar como tarefa fixa',
    onClick: () => {
      ui.composePinned = !ui.composePinned;
      app.render();
    },
  });

  function submit() {
    const text = input.value.trim();
    if (!text) return;
    const payload = {
      sectionId: section.id,
      text,
      time: ui.composeTime || null,
      alarm: ui.composeAlarm,
    };
    if (ui.composePinned) addPinned(payload);
    else addNote(payload);
    ui.composeText = '';
    ui.composeTime = '';
    ui.composePinned = false;
    app.render();
    document.querySelector('.compose input[type="text"]')?.focus();
  }

  return el('div', { class: 'compose' }, [
    input,
    el('div', { class: 'compose-tools' }, [
      time,
      bell,
      pin,
      el('button', { type: 'button', class: 'submit', text: 'Anotar', onClick: submit }),
    ]),
  ]);
}

export function renderSheet() {
  const section = activeSection();
  const day = ui.day;
  const t = today();
  const isToday = day === t;

  const head = el('header', { class: 'sheet-head' }, [
    el('div', {}, [
      el('h2', { text: pageTitle(day) }),
      el('p', { class: 'sub', text: longDate(day) }),
    ]),
    el('div', { class: 'nav' }, [
      el('button', {
        type: 'button',
        text: '‹',
        'aria-label': 'Dia anterior',
        onClick: () => {
          ui.day = addDays(day, -1);
          app.render();
        },
      }),
      el('button', {
        type: 'button',
        text: '›',
        'aria-label': 'Dia seguinte',
        disabled: isToday,
        onClick: () => {
          if (ui.day < t) {
            ui.day = addDays(ui.day, 1);
            app.render();
          }
        },
      }),
    ]),
  ]);

  const body = [head];
  if (isToday) body.push(composeBox(section));

  const { inherited, created, carried, done } = notesFor(day, section.id);
  const pins = pinnedFor(day, section.id);
  const openPins = pins.filter((p) => !isPinnedDone(p, day));
  const donePins = pins.filter((p) => isPinnedDone(p, day));

  const list = el('ul', { class: 'notes' });

  for (const pin of openPins) list.append(pinnedRow(pin, day, isToday));
  for (const note of inherited) {
    list.append(
      noteRow(note, day, { editable: isToday, tag: { text: `de ${short(note.createdDay)}` } })
    );
  }
  for (const note of created) list.append(noteRow(note, day, { editable: isToday }));
  for (const note of carried) {
    list.append(
      noteRow(note, day, {
        editable: false,
        readonly: true,
        tag: { text: '→ dia seguinte', muted: true },
      })
    );
  }
  for (const note of done) {
    const tag =
      note.createdDay < day ? { text: `de ${short(note.createdDay)}`, muted: true } : null;
    list.append(noteRow(note, day, { editable: isToday, tag }));
  }
  for (const pin of donePins) list.append(pinnedRow(pin, day, isToday));

  if (!list.childElementCount) {
    body.push(
      el('p', {
        class: 'empty',
        text: isToday
          ? 'Página em branco. Escreva sua primeira nota.'
          : 'Nada anotado neste dia.',
      })
    );
  } else {
    body.push(list);
  }

  return el('section', { class: 'sheet' }, body);
}

/** Itens de hoje que ainda vao tocar, para o modulo de alarme. */
export function dueAlarms() {
  const day = today();
  const items = [];

  for (const note of state.notes) {
    if (note.done || !note.time || !note.alarm) continue;
    if (activeDay(note) !== day) continue;
    items.push({ key: `note:${note.id}:${day}`, kind: 'note', ref: note, text: note.text, time: note.time, day });
  }

  for (const section of state.sections) {
    for (const pin of pinnedFor(day, section.id)) {
      if (!pin.time || !pin.alarm || isPinnedDone(pin, day)) continue;
      items.push({ key: `pin:${pin.id}:${day}`, kind: 'pin', ref: pin, text: pin.text, time: pin.time, day });
    }
  }

  return items.sort((a, b) => a.time.localeCompare(b.time));
}

export function completeAlarmItem(item) {
  if (item.kind === 'note') toggleNote(item.ref);
  else if (!state.pinnedLog[pinnedKey(item.ref, item.day)]) togglePinned(item.ref, item.day);
  app.render();
}
