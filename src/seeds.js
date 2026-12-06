import { today } from './dates.js';

/**
 * Notas de exemplo dos dias 03/12, 02/12, 01/12 e 30/11, para ver a migracao
 * das pendentes e o historico dos dias passados logo no primeiro acesso.
 */
const SAMPLE = [
  { day: '12-03', section: 0, text: 'Comprar pão e café', done: false },
  { day: '12-03', section: 0, text: 'Ligar para o dentista', done: true },
  { day: '12-03', section: 0, text: 'Pagar a conta de internet', done: false },
  { day: '12-03', section: 1, text: 'Enviar relatório da semana', done: false },
  { day: '12-03', section: 1, text: 'Revisar proposta do cliente', done: false },
  { day: '12-03', section: 1, text: 'Responder e-mails', done: true },
  { day: '12-02', section: 0, text: 'Mercado: frutas e legumes', done: true },
  { day: '12-02', section: 1, text: 'Reunião de alinhamento', done: true },
  { day: '12-01', section: 0, text: 'Academia', done: true },
  { day: '12-01', section: 1, text: 'Fechar planilha de custos', done: true },
  { day: '11-30', section: 0, text: 'Pagar o aluguel', done: true },
  { day: '11-30', section: 1, text: 'Enviar fechamento do mês', done: true },
];

function resolveYear(monthDay) {
  const t = today();
  const year = Number(t.slice(0, 4));
  const candidate = `${year}-${monthDay}`;
  return candidate < t ? candidate : `${year - 1}-${monthDay}`;
}

export function seedNotes(data, uid) {
  SAMPLE.forEach((sample, index) => {
    const day = resolveYear(sample.day);
    const section = data.sections[sample.section];
    if (!section) return;
    data.notes.push({
      id: uid(),
      seq: index + 1,
      sectionId: section.id,
      text: sample.text,
      done: sample.done,
      createdDay: day,
      currentDay: day,
      doneDay: sample.done ? day : null,
      time: null,
      alarm: false,
    });
  });
}
