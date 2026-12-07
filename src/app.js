import * as sync from './sync.js';

const KEY = 'caderno:v2',
  COLORS = ['#7a3fb0', '#2b7cd3', '#1f9d6b', '#d9822b', '#c2416b'];
let S = { secs: [], tasks: [] },
  cur = null,
  view = null,
  adding = false,
  confirmDel = false,
  ringing = [],
  editT = null,
  renaming = false,
  monthMode = false,
  mon = null,
  menu = 'tarefas',
  dmon = null,
  newTime = '',
  newAlarm = false,
  newText = '',
  newFixed = false,
  editId = null,
  dragId = null,
  undo = null,
  notifAsk = false,
  notifNegada = false;
const iso = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};
const today = () => iso(new Date());
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
  sync.guardar(S);
}
function load() {
  try {
    const r = localStorage.getItem(KEY);
    if (r) S = JSON.parse(r);
    else {
      const old = localStorage.getItem('caderno:v1');
      if (old) {
        const id = uid();
        S = {
          secs: [{ id, name: 'Geral', c: COLORS[0] }],
          tasks: JSON.parse(old).map((k) => ({ ...k, sec: id })),
        };
      }
    }
  } catch (e) {}
  if (!S || typeof S !== 'object') S = { secs: [], tasks: [] };
  if (!Array.isArray(S.secs)) S.secs = [];
  if (!Array.isArray(S.tasks)) S.tasks = [];
  if (!S.secs.length) {
    S = {
      secs: [
        { id: 'pessoal', name: 'GE', c: COLORS[0] },
        { id: 'trabalho', name: 'JSL', c: COLORS[1] },
      ],
      tasks: [],
      fixed: [],
      fixdone: {},
    };
  }
  S.fixed = Array.isArray(S.fixed) ? S.fixed : [];
  S.fixdone = S.fixdone && typeof S.fixdone === 'object' ? S.fixdone : {};
  S.tasks.forEach((k, i) => {
    if (k.ord == null) k.ord = i;
    if (k.moves == null) k.moves = 0;
    if (!k.from) k.from = k.date;
  });
  cur = S.secs[0].id;
  view = today();
}
function fmtDM(s) {
  const [, m, d] = s.split('-');
  return d + '/' + m;
}
function migrarParaHoje(k) {
  const t = today();
  if (!k || k.done || k.date >= t) return;
  if (!k.from) k.from = k.date;
  k.moves = (k.moves || 0) + 1;
  k.date = t;
  delete k.fired;
  save();
}
function migrarTodasDoDia(d) {
  const t = today();
  S.tasks.forEach((k) => {
    if (k.sec === cur && !k.done && k.date === d && d < t) migrarParaHoje(k);
  });
  save();
  render();
}
const sec = () => S.secs.find((s) => s.id === cur);
function label(s) {
  const t = today();
  if (s === t)
    return ['Hoje', parse(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })];
  if (s === addDays(t, -1))
    return ['Ontem', parse(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })];
  return [
    parse(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }),
    parse(s).toLocaleDateString('pt-BR', { weekday: 'short' }),
  ];
}
function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}
function render() {
  renderRing();
  renderMenu();
  if (menu === 'dash') {
    renderDash();
    return;
  }
  const s = sec(),
    t = today();
  document.documentElement.style.setProperty('--c', s.c);
  // abas
  const tabs = document.getElementById('tabs');
  tabs.innerHTML = '';
  S.secs.forEach((x) => {
    const b = el('button', 'tab' + (x.id === cur ? ' on' : ''), x.name);
    b.style.setProperty('--c', x.c);
    if (renaming && x.id === cur) {
      const i = el('input');
      i.className = 'rn';
      i.value = x.name;
      i.maxLength = 24;
      i.setAttribute('aria-label', 'Renomear seção');
      const ok = () => {
        const n = i.value.trim();
        if (n) x.name = n;
        renaming = false;
        save();
        render();
      };
      i.onkeydown = (e) => {
        if (e.key === 'Enter') ok();
        if (e.key === 'Escape') {
          renaming = false;
          render();
        }
      };
      i.onblur = ok;
      tabs.appendChild(i);
      setTimeout(() => {
        i.focus();
        i.select();
      }, 0);
      return;
    }
    b.onclick = () => {
      if (x.id === cur) {
        renaming = true;
        confirmDel = false;
        render();
        return;
      }
      cur = x.id;
      view = t;
      confirmDel = false;
      render();
    };
    const hx = x.id === cur && S.secs.length > 1;
    if (hx) b.classList.add('hasx');
    tabs.appendChild(b);
    if (hx) {
      const xb = el('button', 'tab x', '×');
      xb.style.setProperty('--c', x.c);
      xb.setAttribute('aria-label', 'Excluir seção ' + x.name);
      xb.onclick = () => {
        confirmDel = true;
        monthMode = false;
        render();
      };
      tabs.appendChild(xb);
    }
  });
  if (adding) {
    const f = el('div', 'newsec');
    const i = el('input');
    i.placeholder = 'Nome da seção';
    i.maxLength = 24;
    const ok = () => {
      const n = i.value.trim();
      adding = false;
      if (n) {
        const id = uid();
        S.secs.push({ id, name: n, c: COLORS[S.secs.length % COLORS.length] });
        cur = id;
        view = t;
        save();
      }
      render();
    };
    i.onkeydown = (e) => {
      if (e.key === 'Enter') ok();
      if (e.key === 'Escape') {
        adding = false;
        render();
      }
    };
    const b = el('button', 'tab plus', '✓');
    b.setAttribute('aria-label', 'Criar seção');
    b.onclick = ok;
    f.append(i, b);
    tabs.appendChild(f);
    setTimeout(() => i.focus(), 0);
  } else {
    const p = el('button', 'tab plus', '+');
    p.setAttribute('aria-label', 'Nova seção');
    p.onclick = () => {
      adding = true;
      render();
    };
    tabs.appendChild(p);
  }
  document.getElementById('body').style.setProperty('--c', s.c);
  // páginas
  const mine = S.tasks.filter((k) => k.sec === cur);
  const dates = [
    ...new Set([
      t,
      ...mine.flatMap(spanDays),
      ...S.fixed.filter((f) => f.sec === cur).flatMap(fxDays),
    ]),
  ]
    .sort()
    .reverse();
  const pg = document.getElementById('pages');
  pg.innerHTML = '';
  const mb = el('button', 'pg' + (monthMode ? ' on' : ''), '📅 Mês inteiro');
  mb.appendChild(
    el(
      'small',
      '',
      parse(view).toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
      }),
    ),
  );
  mb.onclick = () => {
    monthMode = true;
    mon = view.slice(0, 7);
    render();
  };
  pg.appendChild(mb);
  dates.forEach((d) => {
    const [a, b] = label(d);
    const n =
        mine.filter((k) => k.date === d && !k.done).length +
        (d === t
          ? S.fixed.filter((f) => f.sec === cur && fxActive(f, d) && !fxDone(f, d)).length
          : 0),
      g = mine.filter((k) => k.date > d && onPage(k, d)).length;
    const bt = el('button', 'pg' + (d === view && !monthMode ? ' on' : ''), a);
    bt.appendChild(
      el(
        'small',
        '',
        b +
          (n
            ? ' · ' + n + ' pendente' + (n > 1 ? 's' : '')
            : g
              ? ' · ' + g + ' migrada' + (g > 1 ? 's' : '')
              : ''),
      ),
    );
    bt.onclick = () => {
      view = d;
      monthMode = false;
      render();
    };
    pg.appendChild(bt);
  });
  // canvas
  const c = document.getElementById('canvas');
  c.innerHTML = '';
  if (monthMode) {
    renderMonth(c, mine, t);
    return;
  }
  const full = parse(view).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  c.appendChild(el('h2', '', full.charAt(0).toUpperCase() + full.slice(1)));
  const items = mine.filter((k) => onPage(k, view)),
    isDone = (k) => k.done && k.date === view,
    open = items
      .filter((k) => !isDone(k))
      .sort(
        (a, b) =>
          (a.date > view ? 1 : 0) - (b.date > view ? 1 : 0) ||
          (a.ord || 0) - (b.ord || 0) ||
          (a.time || '99:99').localeCompare(b.time || '99:99'),
      ),
    done = items.filter(isDone),
    mg = open.filter((k) => k.date > view).length,
    fxs = S.fixed.filter((f) => f.sec === cur && fxActive(f, view));
  const fo = view === t ? fxs.filter((f) => !fxDone(f, view)).length : 0,
    fd = fxs.filter((f) => fxDone(f, view)).length,
    po = open.filter((k) => k.date === view).length + fo,
    dd = done.length + fd;
  c.appendChild(
    el(
      'p',
      'meta',
      s.name +
        ' · ' +
        po +
        ' pendente' +
        (po === 1 ? '' : 's') +
        (mg ? ' · ' + mg + ' migrada' + (mg === 1 ? '' : 's') : '') +
        ' · ' +
        dd +
        ' concluída' +
        (dd === 1 ? '' : 's'),
    ),
  );
  const isT = view === t,
    atrasadas = mine.filter((k) => !k.done && k.date === view && view < t),
    box = el('div', 'notes');

  if (atrasadas.length) {
    const migBar = el('div', 'migbar');
    migBar.appendChild(
      el(
        'span',
        '',
        atrasadas.length + ' pendente' + (atrasadas.length === 1 ? '' : 's') + ' neste dia',
      ),
    );
    const todas = el('button', 'mig', 'Migrar todas (' + atrasadas.length + ')');
    todas.setAttribute('aria-label', 'Migrar todas as pendências para hoje');
    todas.onclick = () => migrarTodasDoDia(view);
    migBar.appendChild(todas);
    c.appendChild(migBar);
  }

  if (notifAsk) c.appendChild(renderNotifAsk());
  else if (notifNegada) {
    const aviso = el(
      'div',
      'aviso-notif',
      'As notificações estão bloqueadas. Os lembretes vão aparecer só aqui no app, com som.',
    );
    const ok = el('button', '', 'Entendi');
    ok.setAttribute('aria-label', 'Fechar aviso de notificações');
    ok.onclick = () => {
      notifNegada = false;
      render();
    };
    aviso.appendChild(ok);
    c.appendChild(aviso);
  }

  fxs.forEach((f) => {
    const dn = fxDone(f, view);
    f.done = dn;
    f.date = view;
    box.appendChild(rowFixa(f, dn, isT, t));
  });

  open.forEach((k) => box.appendChild(rowNota(k, isT, t)));
  done.forEach((k) => box.appendChild(rowNota(k, isT, t)));

  if (!items.length && !fxs.length && !isT)
    box.appendChild(
      el(
        'p',
        'empty',
        'Nenhuma nota neste dia. Volte a Hoje para escrever, ou migre pendências antigas.',
      ),
    );
  if (isT) {
    const a = el('div', 'addrow');
    a.appendChild(el('span', 'dot'));
    const i = el('input');
    i.placeholder = newFixed
      ? 'Tarefa fixa (repete todo dia)…'
      : items.length || fxs.length
        ? 'Adicionar nota…'
        : 'Escreva a primeira nota do dia…';
    i.setAttribute('aria-label', 'Nova nota');
    i.maxLength = 300;
    i.value = newText;
    i.oninput = () => {
      newText = i.value;
    };
    const add = () => {
      const v = i.value.trim();
      if (!v) return;
      const nk = {
        id: uid(),
        sec: cur,
        text: v,
        done: false,
        date: t,
        from: t,
        moves: 0,
        ord: Date.now(),
      };
      if (newTime) {
        nk.time = newTime;
        nk.alarm = newAlarm;
        if (newAlarm && newTime <= nowHM()) nk.fired = t;
      }
      newTime = '';
      newAlarm = false;
      newText = '';
      if (newFixed) {
        const fx = { id: nk.id, sec: cur, text: v, since: t };
        if (nk.time) {
          fx.time = nk.time;
          fx.alarm = nk.alarm;
          if (nk.fired) fx.fired = t;
        }
        S.fixed.push(fx);
      } else S.tasks.push(nk);
      newFixed = false;
      if (nk.alarm) pedirNotificacao(true);
      save();
      render();
      document.querySelector('.addrow input').focus();
    };
    i.onkeydown = (e) => {
      if (e.key === 'Enter') add();
    };
    a.appendChild(i);
    a.appendChild(newCtl());
    box.appendChild(a);
    if (!items.length && !fxs.length)
      box.appendChild(el('p', 'empty', 'Nenhuma nota ainda. Escreva acima e aperte Enter.'));
  }
  c.appendChild(box);
  if (undo) c.appendChild(renderUndo());
  if (confirmDel && S.secs.length > 1) {
    const n = mine.length,
      bar = el('div', 'confirm');
    bar.appendChild(
      el(
        'span',
        '',
        'Excluir a seção "' +
          s.name +
          '"' +
          (n ? ' e ' + n + ' nota' + (n > 1 ? 's' : '') : '') +
          '? Não dá para desfazer.',
      ),
    );
    const no = el('button', '', 'Cancelar');
    no.onclick = () => {
      confirmDel = false;
      render();
    };
    const yes = el('button', 'danger', 'Excluir');
    yes.onclick = () => {
      S.tasks = S.tasks.filter((k) => k.sec !== cur);
      S.secs = S.secs.filter((x) => x.id !== cur);
      cur = S.secs[0].id;
      view = t;
      confirmDel = false;
      save();
      render();
    };
    bar.append(no, yes);
    c.prepend(bar);
  }
}
const nowHM = () => {
  const d = new Date(),
    p = (n) => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes());
};

function etiquetaMigrada(k) {
  if (!k.from || !(k.moves > 0 || k.from < k.date)) return null;
  let t = 'Migrada de ' + fmtDM(k.from);
  if (k.moves > 1) t += ' · ' + k.moves + '×';
  return t;
}

function iniciarEdicao(elTxt, onSave) {
  elTxt.contentEditable = 'true';
  elTxt.spellcheck = false;
  elTxt.focus();
  try {
    const r = document.createRange();
    r.selectNodeContents(elTxt);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
  } catch (e) {}
  const fim = () => {
    elTxt.contentEditable = 'false';
    elTxt.onkeydown = null;
    elTxt.onblur = null;
    onSave(elTxt.textContent.trim());
  };
  elTxt.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      fim();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      elTxt.textContent = elTxt.dataset.orig || '';
      fim();
    }
  };
  elTxt.onblur = fim;
}

function apagarNota(k) {
  S.tasks = S.tasks.filter((x) => x !== k);
  save();
  if (undo && undo.timer) clearTimeout(undo.timer);
  undo = {
    kind: 'task',
    item: k,
    timer: setTimeout(() => {
      undo = null;
      render();
    }, 6000),
  };
  render();
}

function apagarFixa(f, t) {
  const copia = { ...f };
  if (f.since >= t) S.fixed = S.fixed.filter((x) => x !== f);
  else f.end = t;
  save();
  if (undo && undo.timer) clearTimeout(undo.timer);
  undo = {
    kind: 'fixed',
    item: copia,
    timer: setTimeout(() => {
      undo = null;
      render();
    }, 6000),
  };
  render();
}

function desfazer() {
  if (!undo) return;
  clearTimeout(undo.timer);
  if (undo.kind === 'task') S.tasks.push(undo.item);
  else if (undo.kind === 'fixed') {
    const f = undo.item;
    delete f.end;
    if (!S.fixed.some((x) => x.id === f.id)) S.fixed.push(f);
    else {
      const cur = S.fixed.find((x) => x.id === f.id);
      if (cur) delete cur.end;
    }
  }
  undo = null;
  save();
  render();
}

function renderUndo() {
  const bar = el('div', 'toast');
  bar.appendChild(el('span', '', 'Tarefa excluída.'));
  const b = el('button', '', 'Desfazer');
  b.setAttribute('aria-label', 'Desfazer exclusão');
  b.onclick = desfazer;
  bar.appendChild(b);
  return bar;
}

function renderNotifAsk() {
  const bar = el('div', 'aviso-notif');
  bar.appendChild(
    el('span', '', 'Para avisar no horário certo, o app precisa de permissão de notificação.'),
  );
  const sim = el('button', 'mig', 'Permitir notificações');
  sim.setAttribute('aria-label', 'Permitir notificações');
  sim.onclick = () => {
    notifAsk = false;
    try {
      Notification.requestPermission().then((p) => {
        if (p === 'denied') notifNegada = true;
        render();
      });
    } catch (e) {
      notifNegada = true;
      render();
    }
  };
  const nao = el('button', '', 'Agora não');
  nao.setAttribute('aria-label', 'Agora não permitir notificações');
  nao.onclick = () => {
    notifAsk = false;
    render();
  };
  bar.append(sim, nao);
  return bar;
}

function pedirNotificacao(forcarPergunta) {
  try {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') return;
    if (Notification.permission === 'denied') {
      notifNegada = true;
      if (forcarPergunta) render();
      return;
    }
    if (forcarPergunta || Notification.permission === 'default') {
      notifAsk = true;
      render();
    }
  } catch (e) {}
}

function rowFixa(f, dn, isT, t) {
  const r = el('div', 'row fix' + (dn ? ' done' : ''));
  const ck = el('button', 'chk', dn ? '✓' : '');
  ck.setAttribute('aria-label', dn ? 'Desmarcar tarefa fixa' : 'Concluir tarefa fixa');
  if (isT)
    ck.onclick = () => {
      fxSet(f, view, !dn);
      render();
    };
  else ck.disabled = true;
  const tx = el('span', 'txt', f.text);
  tx.dataset.orig = f.text;
  if (isT) {
    tx.ondblclick = () => {
      iniciarEdicao(tx, (v) => {
        if (v) f.text = v;
        save();
        render();
      });
    };
  }
  r.append(ck, tx);
  if (isT || f.time) r.appendChild(timeCtl(f, isT));
  r.appendChild(el('span', 'from', '📌 fixa'));
  if (isT) {
    const d = el('button', 'del', '×');
    d.setAttribute('aria-label', 'Excluir tarefa fixa');
    d.onclick = () => apagarFixa(f, t);
    r.appendChild(d);
  }
  return r;
}

function rowNota(k, isT, t) {
  const mig = k.date > view,
    dn = k.done && !mig,
    atrasada = !k.done && k.date === view && view < t,
    editavel = (isT || atrasada) && !mig;
  const r = el('div', 'row' + (dn ? ' done' : '') + (dragId === k.id ? ' dragging' : ''));
  if (editavel && !dn) {
    r.draggable = true;
    r.ondragstart = (e) => {
      dragId = k.id;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', k.id);
      r.classList.add('dragging');
    };
    r.ondragend = () => {
      dragId = null;
      render();
    };
    r.ondragover = (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    };
    r.ondrop = (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain') || dragId;
      if (!id || id === k.id) return;
      const a = S.tasks.find((x) => x.id === id);
      if (!a || a.sec !== cur) return;
      const oa = a.ord || 0,
        ob = k.ord || 0;
      a.ord = ob;
      k.ord = oa;
      dragId = null;
      save();
      render();
    };
  }
  const ck = el('button', 'chk', dn ? '✓' : '');
  ck.setAttribute('aria-label', dn ? 'Desmarcar nota' : 'Concluir nota');
  if (editavel)
    ck.onclick = () => {
      k.done = !k.done;
      save();
      render();
    };
  else ck.disabled = true;
  const tx = el('span', 'txt', k.text);
  tx.dataset.orig = k.text;
  if (editavel && !dn) {
    tx.title = 'Clique duas vezes para editar';
    tx.ondblclick = () => {
      iniciarEdicao(tx, (v) => {
        if (!v) apagarNota(k);
        else {
          k.text = v;
          save();
          render();
        }
      });
    };
  }
  r.append(ck, tx);
  if (editavel || k.time) r.appendChild(timeCtl(k, editavel));
  const et = etiquetaMigrada(k);
  if (!dn && et && (k.from < view || k.moves > 0)) r.appendChild(el('span', 'from', et));
  if (mig) r.appendChild(el('span', 'from', '→ dia seguinte'));
  if (atrasada) {
    const m = el('button', 'mig', 'Migrar para hoje');
    m.setAttribute('aria-label', 'Migrar para hoje');
    m.onclick = () => {
      migrarParaHoje(k);
      render();
    };
    r.appendChild(m);
  }
  if (editavel) {
    const d = el('button', 'del', '×');
    d.setAttribute('aria-label', 'Excluir nota');
    d.onclick = () => apagarNota(k);
    r.appendChild(d);
  }
  return r;
}

let ac = null;
function wake() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.resume) ac.resume();
  } catch (e) {}
}
document.addEventListener('pointerdown', wake, { once: true });
function beep() {
  try {
    wake();
    [0, 0.35, 0.7].forEach((o) => {
      const os = ac.createOscillator(),
        g = ac.createGain(),
        n = ac.currentTime + o;
      os.type = 'square';
      os.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, n);
      g.gain.exponentialRampToValueAtTime(0.35, n + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.25);
      os.connect(g);
      g.connect(ac.destination);
      os.start(n);
      os.stop(n + 0.3);
    });
  } catch (e) {}
  try {
    navigator.vibrate && navigator.vibrate([300, 150, 300]);
  } catch (e) {}
}
function askNotif() {
  pedirNotificacao(true);
}
function setTime(k, v) {
  k.time = v || undefined;
  if (!v) k.alarm = false;
  delete k.fired;
  if (v && k.alarm && v <= nowHM() && k.date === today()) k.fired = today();
  save();
}
function setAlarm(k, on) {
  k.alarm = on;
  delete k.fired;
  if (on) {
    if (k.time && k.time <= nowHM() && k.date === today()) k.fired = today();
    askNotif();
  }
  save();
}
function mkBell(on, fn) {
  const b = el('button', 'bell' + (on ? ' on' : ''), on ? '🔔' : '🔕');
  b.setAttribute('aria-label', on ? 'Desativar lembrete' : 'Ativar lembrete');
  b.title = on ? 'Lembrete ligado' : 'Lembrete desligado';
  b.onclick = fn;
  return b;
}
function timeCtl(k, isT) {
  const w = el('span', 'tm');
  if (editT === k.id && isT) {
    const i = el('input');
    i.type = 'time';
    i.value = k.time || '';
    i.setAttribute('aria-label', 'Horário de término');
    i.onchange = () => {
      setTime(k, i.value);
    };
    i.onblur = () => {
      editT = null;
      render();
    };
    w.appendChild(i);
    setTimeout(() => {
      i.focus();
      try {
        i.showPicker && i.showPicker();
      } catch (e) {}
    }, 0);
    return w;
  }
  if (k.time) {
    const late = !k.done && k.date === today() && k.time < nowHM();
    const c = el('button', 'chip' + (late ? ' late' : ''), '⏰ ' + k.time);
    c.setAttribute('aria-label', 'Horário de término ' + k.time);
    if (isT)
      c.onclick = () => {
        editT = k.id;
        render();
      };
    else c.disabled = true;
    w.appendChild(c);
    if (isT && !k.done)
      w.appendChild(
        mkBell(!!k.alarm, () => {
          setAlarm(k, !k.alarm);
          render();
        }),
      );
  } else if (isT) {
    const c = el('button', '', '⏰');
    c.setAttribute('aria-label', 'Definir horário de término');
    c.onclick = () => {
      editT = k.id;
      render();
    };
    w.appendChild(c);
  }
  return w;
}
function newCtl() {
  const w = el('span', 'tm');
  const p = el('button', 'pin' + (newFixed ? ' on' : ''), '📌');
  p.setAttribute('aria-label', 'Tarefa fixa (repete todo dia)');
  p.title = 'Tarefa fixa (repete todo dia)';
  p.onclick = () => {
    newFixed = !newFixed;
    render();
  };
  w.appendChild(p);
  const i = el('input');
  i.type = 'time';
  i.value = newTime;
  i.setAttribute('aria-label', 'Horário de término');
  i.onchange = () => {
    newTime = i.value;
    render();
  };
  w.appendChild(i);
  if (newTime)
    w.appendChild(
      mkBell(newAlarm, () => {
        newAlarm = !newAlarm;
        if (newAlarm) askNotif();
        render();
      }),
    );
  return w;
}
const fromOf = (k) => k.from || k.date;
function onPage(k, d) {
  return fromOf(k) <= d && d <= k.date;
}
function spanDays(k) {
  const out = [];
  let d = fromOf(k),
    n = 0;
  while (d <= k.date && n < 400) {
    out.push(d);
    d = addDays(d, 1);
    n++;
  }
  return out;
}
const fxActive = (f, d) => f.since <= d && (!f.end || d < f.end);
const fxDone = (f, d) => (S.fixdone[d] || []).includes(f.id);
function fxSet(f, d, on) {
  const a = S.fixdone[d] || [];
  S.fixdone[d] = on ? [...new Set([...a, f.id])] : a.filter((x) => x !== f.id);
  save();
}
function fxDays(f) {
  const out = [],
    t = today();
  let d = f.since,
    n = 0;
  while (d <= t && n < 400 && (!f.end || d < f.end)) {
    out.push(d);
    d = addDays(d, 1);
    n++;
  }
  return out;
}
function fxStats(sid, mn) {
  let add = 0,
    done = 0;
  const t = today();
  S.fixed.forEach((f) => {
    if (f.sec !== sid) return;
    for (let d = 1; d <= 31; d++) {
      const ds = mn + '-' + String(d).padStart(2, '0');
      if (ds > t) break;
      if (parse(ds).getMonth() !== Number(mn.slice(5)) - 1) break;
      if (fxActive(f, ds)) {
        add++;
        if (fxDone(f, ds)) done++;
      }
    }
  });
  return { add, done };
}
function renderMonth(c, mine, t) {
  const [y, m] = mon.split('-').map(Number),
    first = new Date(y, m - 1, 1),
    days = new Date(y, m, 0).getDate(),
    off = first.getDay();
  const head = el('div', 'mh');
  const pv = el('button', '', '‹');
  pv.setAttribute('aria-label', 'Mês anterior');
  pv.onclick = () => {
    mon = iso(new Date(y, m - 2, 1)).slice(0, 7);
    render();
  };
  const nx = el('button', '', '›');
  nx.setAttribute('aria-label', 'Próximo mês');
  nx.disabled = mon >= t.slice(0, 7);
  nx.onclick = () => {
    mon = iso(new Date(y, m, 1)).slice(0, 7);
    render();
  };
  const nm = first.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  head.append(pv, el('h2', '', nm.charAt(0).toUpperCase() + nm.slice(1)), nx);
  c.appendChild(head);
  let op = 0,
    dn = 0;
  mine.forEach((k) => {
    if (k.date.startsWith(mon)) {
      k.done ? dn++ : op++;
    }
  });
  c.appendChild(
    el(
      'p',
      'meta',
      sec().name +
        ' · ' +
        op +
        ' pendente' +
        (op === 1 ? '' : 's') +
        ' · ' +
        dn +
        ' concluída' +
        (dn === 1 ? '' : 's'),
    ),
  );
  const g = el('div', 'cal');
  ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((w) => g.appendChild(el('span', 'wd', w)));
  for (let i = 0; i < off; i++) g.appendChild(el('span'));
  for (let d = 1; d <= days; d++) {
    const ds = mon + '-' + String(d).padStart(2, '0'),
      its = mine.filter((k) => onPage(k, ds)),
      f = its.filter((k) => k.done && k.date === ds).length,
      mg = its.filter((k) => k.date > ds).length,
      o = its.length - f - mg;
    const b = el('button', 'day' + (ds === t ? ' today' : '') + (ds === view ? ' sel' : ''));
    b.appendChild(el('b', '', String(d)));
    const fxd = S.fixed.filter(
      (x) => x.sec === cur && fxActive(x, ds) && fxDone(x, ds),
    ).length;
    if (its.length || fxd)
      b.appendChild(
        el(
          'small',
          '',
          [o ? o + ' ●' : '', mg ? mg + ' →' : '', f + fxd ? f + fxd + ' ✓' : '']
            .filter(Boolean)
            .join(' '),
        ),
      );
    b.disabled = ds > t;
    b.setAttribute(
      'aria-label',
      'Dia ' + d + (its.length ? ', ' + o + ' pendentes, ' + f + ' concluídas' : ''),
    );
    b.onclick = () => {
      view = ds;
      monthMode = false;
      render();
    };
    g.appendChild(b);
  }
  c.appendChild(g);
  c.appendChild(
    el(
      'p',
      'empty',
      '● pendentes · → migradas · ✓ concluídas. Toque em um dia para abrir a página.',
    ),
  );
}
function renderMenu() {
  const m = document.getElementById('menu');
  m.innerHTML = '';
  [
    ['tarefas', 'Tarefas'],
    ['dash', 'Dash'],
  ].forEach(([id, n]) => {
    const b = el('button', 'mi' + (menu === id ? ' on' : ''), n);
    b.onclick = () => {
      if (menu === id) return;
      menu = id;
      if (id === 'dash') dmon = dmon || today().slice(0, 7);
      confirmDel = false;
      adding = false;
      renaming = false;
      render();
    };
    m.appendChild(b);
  });
  const d = menu === 'dash' ? 'none' : '';
  document.getElementById('tabs').style.display = d;
  document.getElementById('pages').style.display = d;
}
function renderDash() {
  const t = today(),
    c = document.getElementById('canvas');
  c.innerHTML = '';
  document.getElementById('body').style.setProperty('--c', '#7a3fb0');
  const [y, m] = dmon.split('-').map(Number),
    first = new Date(y, m - 1, 1);
  const head = el('div', 'mh');
  const pv = el('button', '', '‹');
  pv.setAttribute('aria-label', 'Mês anterior');
  pv.onclick = () => {
    dmon = iso(new Date(y, m - 2, 1)).slice(0, 7);
    render();
  };
  const nx = el('button', '', '›');
  nx.setAttribute('aria-label', 'Próximo mês');
  nx.disabled = dmon >= t.slice(0, 7);
  nx.onclick = () => {
    dmon = iso(new Date(y, m, 1)).slice(0, 7);
    render();
  };
  const nm = first.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  head.append(pv, el('h2', '', nm.charAt(0).toUpperCase() + nm.slice(1)), nx);
  c.appendChild(head);
  const st = S.secs.map((s) => {
    const mine = S.tasks.filter((k) => k.sec === s.id),
      inM = mine.filter((k) => (k.from || k.date).startsWith(dmon));
    const fi = fxStats(s.id, dmon);
    return {
      s,
      add: inM.length + fi.add,
      done: mine.filter((k) => k.done && k.date.startsWith(dmon)).length + fi.done,
      pend: inM.filter((k) => !k.done).length,
    };
  });
  const A = st.reduce((a, x) => a + x.add, 0),
    D = st.reduce((a, x) => a + x.done, 0),
    P = st.reduce((a, x) => a + x.pend, 0),
    mx = Math.max(1, ...st.flatMap((x) => [x.add, x.done]));
  const kp = el('div', 'kpis');
  [
    [A, 'Adicionados'],
    [D, 'Concluídos'],
    [P, 'Ainda pendentes'],
  ].forEach(([v, l]) => {
    const d = el('div', 'kpi');
    d.appendChild(el('b', '', String(v)));
    d.appendChild(el('small', '', l));
    kp.appendChild(d);
  });
  c.appendChild(kp);
  const bar = (l, v, cl) => {
    const b = el('div', 'bar');
    b.appendChild(el('span', '', l));
    const tr = el('span', 'trk'),
      i = el('i', cl);
    i.style.width = (v / mx) * 100 + '%';
    tr.appendChild(i);
    b.append(tr, el('span', 'v', String(v)));
    return b;
  };
  st.forEach((x) => {
    const r = el('div', 'srow');
    r.style.setProperty('--c', x.s.c);
    const h = el('h3', '', x.s.name);
    h.appendChild(el('span', '', x.pend + ' pendente' + (x.pend === 1 ? '' : 's')));
    r.append(h, bar('Adicionados', x.add, 'd'), bar('Concluídos', x.done, ''));
    c.appendChild(r);
  });
  c.appendChild(
    el(
      'p',
      'empty',
      'Adicionados: notas criadas no mês. Concluídos: notas finalizadas no mês. Cada tarefa fixa conta 1 por dia.',
    ),
  );
}
function renderRing() {
  const r = document.getElementById('ring');
  r.innerHTML = '';
  r.className = ringing.length ? 'ring' : '';
  ringLoop();
  ringing.forEach((id) => {
    const k = S.tasks.find((x) => x.id === id) || S.fixed.find((x) => x.id === id);
    if (!k) return;
    const d = el('div');
    d.appendChild(el('span', '', '⏰ ' + k.time + ' · ' + k.text));
    const ok = el('button', '', 'Concluir');
    ok.onclick = () => {
      if (S.fixed.includes(k)) fxSet(k, today(), true);
      else k.done = true;
      ringing = ringing.filter((x) => x !== id);
      save();
      render();
    };
    const no = el('button', '', 'Dispensar');
    no.onclick = () => {
      ringing = ringing.filter((x) => x !== id);
      render();
    };
    d.append(ok, no);
    r.appendChild(d);
  });
}
let ringTimer = null,
  blink = null,
  wl = null;
function ringLoop() {
  if (ringing.length && !ringTimer) {
    ringTimer = setInterval(beep, 3000);
    let on = false;
    blink = setInterval(() => {
      on = !on;
      document.title = on ? '⏰ ALARME!' : 'Meu caderno';
    }, 700);
  } else if (!ringing.length && ringTimer) {
    clearInterval(ringTimer);
    clearInterval(blink);
    ringTimer = blink = null;
    document.title = 'Meu caderno';
  }
}
async function keepAwake() {
  try {
    const need =
      S.tasks.some((k) => k.alarm && k.time && !k.done && k.date === today()) ||
      S.fixed.some((f) => f.alarm && f.time && fxActive(f, today()) && !fxDone(f, today()));
    if (need && !wl && navigator.wakeLock && !document.hidden) {
      wl = await navigator.wakeLock.request('screen');
      wl.addEventListener('release', () => {
        wl = null;
      });
    } else if (!need && wl) {
      await wl.release();
      wl = null;
    }
  } catch (e) {
    wl = null;
  }
}
function checkAlarms() {
  keepAwake();
  const t = today(),
    n = nowHM();
  let hit = false;
  S.tasks.forEach((k) => {
    if (k.alarm && k.time && !k.done && k.date === t && k.time <= n && k.fired !== t) {
      k.fired = t;
      if (!ringing.includes(k.id)) ringing.push(k.id);
      hit = true;
      try {
        if ('Notification' in window && Notification.permission === 'granted')
          new Notification('⏰ ' + k.time, { body: k.text });
      } catch (e) {}
    }
  });
  S.fixed.forEach((f) => {
    if (f.alarm && f.time && fxActive(f, t) && !fxDone(f, t) && f.time <= n && f.fired !== t) {
      f.fired = t;
      if (!ringing.includes(f.id)) ringing.push(f.id);
      hit = true;
      try {
        if ('Notification' in window && Notification.permission === 'granted')
          new Notification('⏰ ' + f.time, { body: f.text });
      } catch (e) {}
    }
  });
  if (hit) {
    save();
    beep();
    if ('Notification' in window && Notification.permission === 'denied') notifNegada = true;
    render();
  }
}
let last = today();
document.getElementById('test').onclick = () => {
  pedirNotificacao(true);
  beep();
  try {
    if ('Notification' in window && Notification.permission === 'granted')
      new Notification('Meu caderno', { body: 'Som e notificação de teste.' });
  } catch (e) {}
};
// Com sincronizacao ligada, o caderno so aparece depois do login.
if (sync.ligado) {
  const app0 = document.getElementById('app');
  const entrada0 = document.getElementById('entrada');
  if (app0) app0.hidden = true;
  if (entrada0) entrada0.hidden = false;
}

load();
render();
checkAlarms();

// --- conta e sincronizacao entre aparelhos ---

const RECADO = {
  iniciando: 'Abrindo…',
  deslogado: '',
  lendo: 'Buscando o caderno…',
  gravando: 'Salvando…',
  guardado: 'Tudo salvo',
  erro: 'Sem conexão. As notas ficam no aparelho',
};

let etapaEntrada = 'email',
  entradaEmail = '',
  entradaAviso = '',
  entradaOcupado = false,
  formasDeEntrar = { google: false, email: true };

function nomeDaConta(u) {
  if (!u) return '';
  const m = u.user_metadata || {};
  return (
    m.full_name ||
    m.name ||
    m.preferred_username ||
    (u.email ? u.email.split('@')[0] : 'Conta')
  );
}

function iniciais(nome) {
  const p = (nome || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function precisaEntrar() {
  return sync.ligado && !sync.quem();
}

function mostrarApp(visivel) {
  const app = document.getElementById('app');
  const entrada = document.getElementById('entrada');
  if (!app || !entrada) return;
  if (!sync.ligado) {
    app.hidden = false;
    entrada.hidden = true;
    return;
  }
  app.hidden = !visivel;
  entrada.hidden = visivel;
}

function renderEntrada() {
  const box = document.getElementById('entrada');
  if (!box) return;
  box.innerHTML = '';

  const cartao = el('div', 'cartao');
  cartao.appendChild(el('h1', '', 'Meu caderno'));

  if (sync.comoEsta() === 'iniciando') {
    cartao.appendChild(el('div', 'espera', 'Abrindo sua conta…'));
    box.appendChild(cartao);
    return;
  }

  cartao.appendChild(el('p', 'sub', 'Entre para ver suas notas neste aparelho e no outro.'));

  if (formasDeEntrar.google) {
    const g = el('button', 'botao claro', 'Entrar com o Google');
    g.disabled = entradaOcupado;
    g.onclick = () => {
      entradaOcupado = true;
      entradaAviso = '';
      renderTelaConta();
      sync.entrar().catch(() => {
        entradaAviso = 'O Google recusou a entrada.';
        entradaOcupado = false;
        renderTelaConta();
      });
    };
    cartao.appendChild(g);
    if (formasDeEntrar.email) cartao.appendChild(el('div', 'ou', 'ou'));
  }

  if (formasDeEntrar.email) {
    if (etapaEntrada === 'email') {
      cartao.appendChild(
        el('div', 'dica', 'Mandamos um código de seis dígitos para o seu e-mail.'),
      );
      const email = el('input');
      email.type = 'email';
      email.placeholder = 'seu e-mail';
      email.autocomplete = 'email';
      email.value = entradaEmail;
      email.oninput = () => (entradaEmail = email.value);
      const ok = el('button', 'botao', entradaOcupado ? 'Enviando…' : 'Enviar código');
      ok.disabled = entradaOcupado;
      ok.onclick = () => {
        const quem = entradaEmail.trim();
        if (!quem) return;
        entradaOcupado = true;
        entradaAviso = '';
        renderTelaConta();
        sync
          .pedirCodigo(quem)
          .then(() => {
            etapaEntrada = 'codigo';
            entradaOcupado = false;
            renderTelaConta();
          })
          .catch((e) => {
            entradaAviso = /rate|limit|seconds/i.test(e.message || '')
              ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.'
              : 'Não consegui enviar o código para esse endereço.';
            entradaOcupado = false;
            renderTelaConta();
          });
      };
      email.onkeydown = (e) => {
        if (e.key === 'Enter') ok.onclick();
      };
      cartao.append(email, ok);
      setTimeout(() => email.focus(), 0);
    } else {
      cartao.appendChild(el('div', 'dica', 'Código enviado para ' + entradaEmail + '.'));
      const cod = el('input');
      cod.inputMode = 'numeric';
      cod.autocomplete = 'one-time-code';
      cod.placeholder = '000000';
      cod.maxLength = 6;
      const ok = el('button', 'botao', entradaOcupado ? 'Conferindo…' : 'Entrar');
      ok.disabled = entradaOcupado;
      ok.onclick = () => {
        const c = cod.value.trim();
        if (!c) return;
        entradaOcupado = true;
        entradaAviso = '';
        renderTelaConta();
        sync.conferirCodigo(entradaEmail.trim(), c).catch(() => {
          entradaAviso = 'Código errado ou vencido.';
          entradaOcupado = false;
          renderTelaConta();
        });
      };
      cod.onkeydown = (e) => {
        if (e.key === 'Enter') ok.onclick();
      };
      const volta = el('button', 'link', 'Usar outro e-mail');
      volta.onclick = () => {
        etapaEntrada = 'email';
        entradaAviso = '';
        renderTelaConta();
      };
      cartao.append(cod, ok, volta);
      setTimeout(() => cod.focus(), 0);
    }
  }

  if (entradaAviso) cartao.appendChild(el('div', 'aviso', entradaAviso));
  box.appendChild(cartao);
}

function renderConta() {
  const box = document.getElementById('conta');
  if (!box) return;
  box.innerHTML = '';
  if (!sync.ligado) return;

  const u = sync.quem();
  if (!u) return;

  const nome = nomeDaConta(u);
  const av = el('span', 'avatar', iniciais(nome));
  av.title =
    (u.email || nome) + (RECADO[sync.comoEsta()] ? ' · ' + RECADO[sync.comoEsta()] : '');
  box.appendChild(av);

  if (sync.comoEsta() === 'erro') {
    box.appendChild(el('span', 'estado ruim', RECADO.erro));
  }

  const sair = el('button', 'btn-sair', 'Sair');
  sair.onclick = () => sync.sair();
  box.appendChild(sair);
}

function renderTelaConta() {
  if (precisaEntrar()) {
    mostrarApp(false);
    renderEntrada();
  } else {
    mostrarApp(true);
    renderConta();
  }
}

/** Troca o caderno inteiro pelo que veio da nuvem, sem perder onde o app estava. */
function adotar(remoto) {
  if (!remoto || !remoto.secs || !remoto.secs.length) return;
  S = remoto;
  S.fixed = S.fixed || [];
  S.fixdone = S.fixdone || {};
  S.tasks = Array.isArray(S.tasks) ? S.tasks : [];
  S.tasks.forEach((k, i) => {
    if (k.ord == null) k.ord = i;
    if (k.moves == null) k.moves = 0;
    if (!k.from) k.from = k.date;
  });
  if (!S.secs.some((x) => x.id === cur)) cur = S.secs[0].id;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
  render();
}

sync.observar({
  mudouEstado: renderTelaConta,
  chegouDeFora: (remoto) => {
    adotar(remoto);
    renderTelaConta();
  },
});

if (sync.ligado) {
  // Esconde o caderno ate saber se ha sessao; o HTML offline nao passa por aqui.
  mostrarApp(false);
  renderEntrada();
  sync.comecar(S).then((remoto) => {
    if (remoto) adotar(remoto);
    renderTelaConta();
  });
  sync.formas().then((f) => {
    formasDeEntrar = f;
    renderTelaConta();
  });
} else {
  mostrarApp(true);
}
function tick() {
  if (today() !== last) {
    const was = view === last;
    last = today();
    if (was) view = last;
    render();
    checkAlarms();
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    tick();
    checkAlarms();
  }
});
setInterval(tick, 60000);
setInterval(checkAlarms, 15000);
