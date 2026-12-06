import { today, monthKey } from './dates.js';

export const ui = {
  menu: 'tarefas',
  mode: 'day',
  day: today(),
  calMonth: monthKey(today()),
  dashMonth: monthKey(today()),
  editingNoteId: null,
  editingTimeId: null,
  composeText: '',
  composeTime: '',
  composeAlarm: true,
  composePinned: false,
  newSection: false,
  renamingId: null,
  deletingId: null,
  soundReady: false,
};

export const app = {
  render() {},
};
