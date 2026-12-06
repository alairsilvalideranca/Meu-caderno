import { today, addDays, monthKey } from './dates.js';
import { seedNotes } from './seeds.js';

const KEY = 'caderno:v3';

export const SECTION_COLORS = [
  '#c0392b',
  '#2d6cb5',
  '#1f8a5f',
  '#b5761f',
  '#6f4bb5',
  '#1f8a8a',
  '#b53c7a',
];

function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

let seqCounter = 0;

/** Ordem de criacao estavel: dois itens criados no mesmo milissegundo nao embaralham. */
function nextSeq() {
  seqCounter += 1;
  return seqCounter;
}

function blank() {
  return {
    sections: [
      { id: uid(), name: 'GE', color: SECTION_COLORS[0] },
      { id: uid(), name: 'JSL', color: SECTION_COLORS[1] },
    ],
    notes: [],
    pinned: [],
    pinnedLog: {},
    seeded: false,
    activeSectionId: null,
  };
}

export const state = load();

function load() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    data = null;
  }
  const base = blank();
  if (!data) {
    seedNotes(base, uid);
    base.seeded = true;
  } else {
    Object.assign(base, data);
    base.sections = data.sections?.length ? data.sections : base.sections;
    base.notes = data.notes || [];
    base.pinned = data.pinned || [];
    base.pinnedLog = data.pinnedLog || {};
  }
  if (!base.sections.some((s) => s.id === base.activeSectionId)) {
    base.activeSectionId = base.sections[0].id;
  }
  base.notes.forEach((note, i) => {
    if (typeof note.seq !== 'number') note.seq = i + 1;
  });
  seqCounter = base.notes.reduce((max, n) => Math.max(max, n.seq), 0);
  return base;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* armazenamento cheio ou bloqueado: o app segue na memoria */
  }
}

export function activeSection() {
  return state.sections.find((s) => s.id === state.activeSectionId) || state.sections[0];
}

/** Dia em que a nota esta viva: o dia da conclusao, ou o dia para onde ela migrou. */
export function activeDay(note) {
  return note.done ? note.doneDay : note.currentDay;
}

/** Leva as pendentes de dias passados para hoje, preservando o dia de origem. */
export function rollover() {
  const t = today();
  let changed = false;
  for (const note of state.notes) {
    if (!note.done && note.currentDay < t) {
      note.currentDay = t;
      changed = true;
    }
  }
  if (changed) save();
  return changed;
}

export function addNote({ sectionId, text, time, alarm }) {
  const day = today();
  const note = {
    id: uid(),
    seq: nextSeq(),
    sectionId,
    text,
    done: false,
    createdDay: day,
    currentDay: day,
    doneDay: null,
    time: time || null,
    alarm: Boolean(time && alarm),
  };
  state.notes.push(note);
  save();
  return note;
}

export function toggleNote(note) {
  if (note.done) {
    note.done = false;
    note.doneDay = null;
    note.currentDay = today();
  } else {
    note.done = true;
    note.doneDay = today();
  }
  save();
}

export function removeNote(note) {
  state.notes = state.notes.filter((n) => n.id !== note.id);
  save();
}

export function addPinned({ sectionId, text, time, alarm }) {
  const pin = {
    id: uid(),
    sectionId,
    text,
    time: time || null,
    alarm: Boolean(time && alarm),
    startDay: today(),
    endDay: null,
  };
  state.pinned.push(pin);
  save();
  return pin;
}

/** O x de uma fixa para a repeticao a partir de hoje e mantem o historico. */
export function stopPinned(pin) {
  const t = today();
  if (pin.startDay >= t) {
    state.pinned = state.pinned.filter((p) => p.id !== pin.id);
    for (const key of Object.keys(state.pinnedLog)) {
      if (key.startsWith(`${pin.id}|`)) delete state.pinnedLog[key];
    }
  } else {
    pin.endDay = addDays(t, -1);
  }
  save();
}

export function pinnedFor(day, sectionId) {
  const t = today();
  if (day > t) return [];
  return state.pinned.filter(
    (p) =>
      p.sectionId === sectionId &&
      p.startDay <= day &&
      (!p.endDay || day <= p.endDay)
  );
}

export function pinnedKey(pin, day) {
  return `${pin.id}|${day}`;
}

export function isPinnedDone(pin, day) {
  return Boolean(state.pinnedLog[pinnedKey(pin, day)]);
}

export function togglePinned(pin, day) {
  const key = pinnedKey(pin, day);
  if (state.pinnedLog[key]) delete state.pinnedLog[key];
  else state.pinnedLog[key] = true;
  save();
}

export function addSection(name) {
  const used = new Set(state.sections.map((s) => s.color));
  const color =
    SECTION_COLORS.find((c) => !used.has(c)) ||
    SECTION_COLORS[state.sections.length % SECTION_COLORS.length];
  const section = { id: uid(), name, color };
  state.sections.push(section);
  state.activeSectionId = section.id;
  save();
  return section;
}

export function renameSection(section, name) {
  section.name = name;
  save();
}

export function countSectionNotes(sectionId) {
  const notes = state.notes.filter((n) => n.sectionId === sectionId).length;
  const pins = state.pinned.filter((p) => p.sectionId === sectionId).length;
  return notes + pins;
}

export function removeSection(section) {
  if (state.sections.length <= 1) return;
  state.notes = state.notes.filter((n) => n.sectionId !== section.id);
  const pinIds = state.pinned.filter((p) => p.sectionId === section.id).map((p) => p.id);
  state.pinned = state.pinned.filter((p) => p.sectionId !== section.id);
  for (const key of Object.keys(state.pinnedLog)) {
    if (pinIds.some((id) => key.startsWith(`${id}|`))) delete state.pinnedLog[key];
  }
  state.sections = state.sections.filter((s) => s.id !== section.id);
  if (state.activeSectionId === section.id) state.activeSectionId = state.sections[0].id;
  save();
}

/**
 * Notas visiveis na pagina de um dia, ja agrupadas.
 * Uma pendente que migrou continua aparecendo no dia de origem e nos dias por
 * onde passou, ali so para consulta.
 */
export function notesFor(day, sectionId) {
  const carried = [];
  const inherited = [];
  const created = [];
  const done = [];

  for (const note of state.notes) {
    if (note.sectionId !== sectionId) continue;
    if (note.createdDay > day || day > activeDay(note)) continue;
    if (day < activeDay(note)) carried.push(note);
    else if (note.done) done.push(note);
    else if (note.createdDay < day) inherited.push(note);
    else created.push(note);
  }

  // Com horario primeiro, em ordem de hora; o resto na ordem em que foi escrito.
  const byTime = (a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time) || a.seq - b.seq;
    if (a.time) return -1;
    if (b.time) return 1;
    return a.createdDay.localeCompare(b.createdDay) || a.seq - b.seq;
  };

  return {
    inherited: inherited.sort(byTime),
    created: created.sort(byTime),
    carried: carried.sort(byTime),
    done: done.sort(byTime),
  };
}

/** Resumo de um dia para a lista de paginas e para o calendario. */
export function daySummary(day, sectionId) {
  const { inherited, created, carried, done } = notesFor(day, sectionId);
  const pins = pinnedFor(day, sectionId);
  const pinsDone = pins.filter((p) => isPinnedDone(p, day)).length;
  return {
    open: inherited.length + created.length + (pins.length - pinsDone),
    carried: carried.length,
    done: done.length + pinsDone,
    total: inherited.length + created.length + carried.length + done.length + pins.length,
  };
}

/** Numeros do Dash: adicionadas pelo dia de criacao, concluidas pelo dia da conclusao. */
export function monthStats(key, sectionId) {
  let added = 0;
  let done = 0;
  let open = 0;

  for (const note of state.notes) {
    if (sectionId && note.sectionId !== sectionId) continue;
    if (monthKey(note.createdDay) === key) {
      added += 1;
      if (!note.done) open += 1;
    }
    if (note.done && note.doneDay && monthKey(note.doneDay) === key) done += 1;
  }

  const t = today();
  for (const pin of state.pinned) {
    if (sectionId && pin.sectionId !== sectionId) continue;
    const first = pin.startDay;
    const last = pin.endDay && pin.endDay < t ? pin.endDay : t;
    for (let day = first; day <= last; day = addDays(day, 1)) {
      if (monthKey(day) !== key) continue;
      added += 1;
      if (isPinnedDone(pin, day)) done += 1;
      else open += 1;
    }
  }

  return { added, done, open };
}
