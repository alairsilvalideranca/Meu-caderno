import { nowTime, today } from './dates.js';

const BEEP_INTERVAL = 3000;
const TITLE = 'Meu caderno';

let audioCtx = null;
let ringTimer = null;
let titleTimer = null;
let wakeLock = null;
let fired = new Set();
let current = null;

let getDue = () => [];
let onComplete = () => {};
let onDismiss = () => {};

const banner = () => document.getElementById('alarm-banner');

export function configure(options) {
  getDue = options.getDue;
  onComplete = options.onComplete;
  onDismiss = options.onDismiss;
}

/** Precisa de um toque do usuario para o navegador liberar o som. */
export function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  } catch {
    return false;
  }
}

export function requestNotifications() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') Notification.requestPermission();
}

function tone(startAt, freq, duration, gainValue) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.05);
}

export function beep() {
  if (!unlockAudio()) return;
  const t0 = audioCtx.currentTime;
  tone(t0, 1320, 0.18, 0.5);
  tone(t0 + 0.22, 1760, 0.18, 0.5);
  tone(t0 + 0.44, 1320, 0.26, 0.5);
}

export function testSound() {
  unlockAudio();
  requestNotifications();
  beep();
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
}

function vibrate() {
  if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 600]);
}

function notify(item) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification('⏰ Hora da nota', { body: item.text, tag: item.key, renotify: true });
  } catch {
    /* alguns navegadores exigem service worker; o som e a faixa ja avisam */
  }
}

function startTitleFlash() {
  if (titleTimer) return;
  let on = false;
  titleTimer = setInterval(() => {
    on = !on;
    document.title = on ? '⏰ ALARME!' : TITLE;
  }, 900);
}

function stopTitleFlash() {
  clearInterval(titleTimer);
  titleTimer = null;
  document.title = TITLE;
}

function startRinging(item) {
  current = item;
  beep();
  vibrate();
  notify(item);
  startTitleFlash();
  clearInterval(ringTimer);
  ringTimer = setInterval(() => {
    beep();
    vibrate();
  }, BEEP_INTERVAL);
  renderBanner();
}

export function stopRinging() {
  clearInterval(ringTimer);
  ringTimer = null;
  stopTitleFlash();
  if (navigator.vibrate) navigator.vibrate(0);
  current = null;
  renderBanner();
}

function renderBanner() {
  const el = banner();
  if (!el) return;
  if (!current) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  el.hidden = false;
  el.innerHTML = '';

  const label = document.createElement('span');
  label.className = 'alarm-label';
  label.textContent = `⏰ ${current.time} — ${current.text}`;

  const actions = document.createElement('span');
  actions.className = 'alarm-actions';

  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'alarm-done';
  doneBtn.textContent = 'Concluir';
  doneBtn.onclick = () => {
    const item = current;
    stopRinging();
    onComplete(item);
  };

  const dismissBtn = document.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.className = 'alarm-dismiss';
  dismissBtn.textContent = 'Dispensar';
  dismissBtn.onclick = () => {
    const item = current;
    stopRinging();
    onDismiss(item);
  };

  actions.append(doneBtn, dismissBtn);
  el.append(label, actions);
}

async function syncWakeLock(hasPending) {
  if (!('wakeLock' in navigator)) return;
  try {
    if (hasPending && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    } else if (!hasPending && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    /* o navegador pode recusar; o app continua funcionando sem isso */
  }
}

export function scan() {
  const due = getDue();
  const now = nowTime();
  const t = today();

  const pending = due.filter((item) => item.day === t && item.time > now);
  syncWakeLock(pending.length > 0);

  if (current) return;
  const ring = due.find(
    (item) => item.day === t && item.time <= now && !fired.has(item.key)
  );
  if (ring) {
    fired.add(ring.key);
    startRinging(ring);
  }
}

export function forget(key) {
  fired.delete(key);
}

export function start() {
  scan();
  setInterval(scan, 10000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      scan();
      if (current) syncWakeLock(true);
    }
  });
}
