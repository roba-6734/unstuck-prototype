/* Unstuck prototype: app shell (state, router, shared UI helpers).
   Plain JavaScript, no build step, no network calls. State lives only in this browser (localStorage). */
window.U = window.U || {};

/* ---------- Icons (simple stroke icons drawn for this prototype) ---------- */
const ICONS = {
  check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', pause: 'M8 5v14M16 5v14',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', split: 'M4 4h16v6H4zM4 14h16v6H4z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  mic: 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
  alert: 'M12 3.5L2.5 20h19zM12 10v4.5M12 17.2v.1', info: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 11v5M12 7.8v.1',
  buoy: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 16a4 4 0 110-8 4 4 0 010 8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6',
  sun: 'M12 16.5a4.5 4.5 0 110-9 4.5 4.5 0 010 9zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1', calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  inbox: 'M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5', sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M18 18h2M16 4v4M10 10v4M16 16v4',
  up: 'M7 11v9H4v-9zM7 11l4-8a2 2 0 012 2v4h5a2 2 0 012 2.3l-1.2 7A2 2 0 0116.8 20H7',
  down: 'M7 13V4H4v9zM7 13l4 8a2 2 0 002-2v-4h5a2 2 0 002-2.3l-1.2-7A2 2 0 0016.8 4H7',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5', lock: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3',
  clock: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 7v5l3 2', chevron: 'M6 9l6 6 6-6', refresh: 'M20 12a8 8 0 11-2.3-5.6M20 4v5h-5',
  arrow: 'M5 12h14M13 6l6 6-6 6', copy: 'M8 8h12v12H8zM4 16V4h12', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7', upload: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 15v5h14v-5',
  help: 'M12 21a9 9 0 110-18 9 9 0 010 18zM9.6 9.3a2.5 2.5 0 014.8.9c0 1.7-2.4 2.1-2.4 3.6M12 17.2v.1',
  shield: 'M12 3l7.5 3v5.5c0 4.4-3.1 7.9-7.5 9.5-4.4-1.6-7.5-5.1-7.5-9.5V6zM9 12l2 2 4-4',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z',
};
U.icon = (name, cls = '') => name === 'play'
  ? `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`
  : name === 'dots'
  ? `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>`
  : `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

/* ---------- Small helpers ---------- */
U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.fmtMin = (m) => {
  const h = Math.floor(m / 60), r = m % 60;
  if (!h) return `${r}\u00a0min`;
  return r ? `${h}\u00a0h ${r}\u00a0min` : `${h}\u00a0h`;
};
U.aiTag = (text = 'AI suggestion') => `<span class="ai-tag">${U.esc(text)}</span>`;
/* Redesign (Task 7, privacy): 3 of 7 testers thought their plan was kept online. Say where it is
   on the screens where they work, not only on Welcome and in Settings. */
U.savedLine = () => `<p class="saved-line">${U.icon('lock')}<span>Saved on this device only. <a href="#/settings">What’s stored</a></span></p>`;
U.clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- State (kept only in this browser) ---------- */
const KEY = 'unstuck-prototype-v1';
function freshState() {
  return {
    steps: U.DATA.steps.map((s) => ({ ...U.clone(s), status: 'suggested', done: false, resolved: false })),
    regenerated: false,
    stepsApproved: false,
    replan: {},            // stepId -> new time label after "Not now"
    skipped: [],           // stepIds skipped from Today
    timer: null,           // { stepId, totalSec, endsAt, remaining, paused }
    feedback: {},          // itemId -> 'up' | 'down'
    reports: [],           // "Report a problem" notes
    prefs: { text: 'normal', theme: 'light', blockMin: 45, times: ['evening'] },   // light by default; dark is in Settings
    avail: { classes: U.clone(U.DATA.week.classes), work: U.clone(U.DATA.week.work) },   // screen 3
    blocks: {},            // stepId -> { status: 'suggested' | 'accepted' | 'removed', kept } on the plan
    planApproved: false,
    availSet: false,       // screen 3 confirmed once
    welcomed: false, consent: false, account: null,   // screen 1
    imp: { from: null, items: {}, done: null, reviewing: false },   // screen 2: import from the syllabus
    events: [],            // timestamps for the test moderator (G1: time to start)
  };
}
U.load = function () {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(freshState(), JSON.parse(raw));
  } catch (e) { /* storage blocked: run in memory */ }
  return freshState();
};
U.save = function () {
  try { localStorage.setItem(KEY, JSON.stringify(U.state)); } catch (e) { /* ignore */ }
};
U.reset = function () {
  U.state = freshState();
  U.undoStack = [];
  U.save();
};
U.log = function (type, detail = '') {
  U.state.events.push({ t: Date.now(), type, detail });
  if (U.state.events.length > 1500) U.state.events.shift();   // a whole test session fits
};

/* Undo: snapshot the parts of state a user action can change */
U.undoStack = [];
U.snapshot = function (label) {
  U.undoStack.push({ label, data: JSON.stringify({ steps: U.state.steps, regenerated: U.state.regenerated, replan: U.state.replan, skipped: U.state.skipped, stepsApproved: U.state.stepsApproved, blocks: U.state.blocks, planApproved: U.state.planApproved, avail: U.state.avail, imp: U.state.imp, prefs: U.state.prefs }) });
  if (U.undoStack.length > 20) U.undoStack.shift();
};
U.undo = function () {
  const last = U.undoStack.pop();
  if (!last) return;
  Object.assign(U.state, JSON.parse(last.data));
  U.save();
  U.render();
  U.toast(`Undone: ${last.label}`);
};

/* Derived values */
U.activeSteps = () => U.state.steps.filter((s) => s.status !== 'removed');
U.totalMin = () => U.activeSteps().reduce((a, s) => a + s.min, 0);
U.nextStep = () => U.activeSteps().find((s) => !s.done && !U.state.skipped.includes(s.id));
/* Free study time before the deadline. The scripted figure (11 h) is for the default week with evening study;
   changes on the Availability screen scale it by how much open time they add or take away. */
const STUDY_WIN = { morning: [480, 720], afternoon: [720, 1020], evening: [1020, 1380] };
function openMinutes(week, times) {
  let m = 0;
  U.DATA.week.days.forEach((d) => times.forEach((t) => {
    let [a, b] = STUDY_WIN[t];
    if (d.today) a = Math.max(a, 1110);
    if (b <= a) return;
    let free = b - a;
    [...week.classes, ...week.work].filter((e) => e.days.includes(d.dow))
      .forEach((e) => { free -= Math.max(0, Math.min(b, e.to) - Math.max(a, e.from)); });
    m += Math.max(0, free);
  }));
  return m;
}
U.freeHours = () => {
  const base = openMinutes(U.DATA.week, ['evening']);
  const now = openMinutes(U.state.avail, U.state.prefs.times || ['evening']);
  return Math.max(1, Math.round(U.DATA.assignment.freeHours * now / base));
};
U.doneCount = () => U.activeSteps().filter((s) => s.done).length;

/* ---------- Live region, toast ---------- */
U.announce = function (msg) {
  const r = document.getElementById('live');
  r.textContent = '';
  setTimeout(() => { r.textContent = msg; }, 30);
};
let toastTimer, toastShownAt = 0;
/* A toast belongs to the screen it was shown on: a new screen clears it, so Undo never acts on another screen's change.
   A toast shown just before the move (e.g. "Account created", then Deadlines) is kept. */
U.clearToast = function () {
  if (Date.now() - toastShownAt < 600) return;
  clearTimeout(toastTimer);
  document.getElementById('toasts').innerHTML = '';
};
U.toast = function (msg, undoable = false) {
  const wrap = document.getElementById('toasts');
  wrap.innerHTML = `<div class="toast"><span>${U.esc(msg)}</span><span class="spacer"></span>${undoable ? `<button class="btn sm" data-action="undo">${U.icon('undo')}Undo</button>` : ''}</div>`;
  const ms = undoable ? 7000 : 3500;
  const arm = () => { clearTimeout(toastTimer); toastTimer = setTimeout(() => { wrap.innerHTML = ''; }, ms); };
  const hold = () => clearTimeout(toastTimer);
  const t = wrap.firstElementChild;
  toastShownAt = Date.now();
  // The undo window waits while the pointer or keyboard focus is on the toast. Only a pointer that moves
  // onto it counts: a toast that appears under a resting mouse must still go away.
  t.addEventListener('pointermove', hold); t.addEventListener('pointerleave', arm);
  t.addEventListener('focusin', hold); t.addEventListener('focusout', arm);
  arm();
  U.placeToast();
};
/* The toast sits just above whatever is pinned to the bottom (a button bar, the tab bar), never over it.
   Measured, because a bar's height changes with its hint and text size, and a sticky bar moves at the end of a page. */
U.placeToast = function () {
  const wrap = document.getElementById('toasts');
  if (!wrap.firstElementChild) return;
  const h = window.innerHeight;
  let top = h;
  document.querySelectorAll('#main .flow-foot, .tabbar').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height && r.top > h * 0.5 && r.top < top) top = r.top;
  });
  wrap.style.bottom = `${Math.round(h - top + (top < h ? 12 : 24))}px`;   // 12px above a bar, 24px from the edge when nothing is pinned
};
let toastFrame = 0;
const placeSoon = () => { if (!toastFrame) toastFrame = requestAnimationFrame(() => { toastFrame = 0; U.placeToast(); }); };
window.addEventListener('scroll', placeSoon, { passive: true });
window.addEventListener('resize', placeSoon);

/* ---------- Bottom sheet (dialog) with focus trap ---------- */
let sheetReturnFocus = null;
const sheetStack = [];   // sheets under the current one, e.g. a step's sheet under "Report a problem"
U.openSheet = function (renderFn, labelId) {
  const opener = document.activeElement;
  if (U.sheet) sheetStack.push({ sheet: U.sheet, returnFocus: sheetReturnFocus, openerKey: opener && opener.dataset ? opener.dataset.key : null });
  sheetReturnFocus = opener;
  U.sheet = { renderFn, labelId, fresh: true };
  U.renderSheet();
  let first = document.querySelector('#sheet-root [data-autofocus]');
  if (!first) { first = document.querySelector('#sheet-root h2'); if (first) first.setAttribute('tabindex', '-1'); }
  if (first) first.focus();
  document.querySelector('.app').setAttribute('inert', '');
};
U.renderSheet = function () {
  const root = document.getElementById('sheet-root');
  if (!U.sheet) { root.innerHTML = ''; return; }
  const focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
  const enter = U.sheet.fresh ? ' enter' : '';
  U.sheet.fresh = false;
  root.innerHTML = `<div class="sheet-backdrop${enter}" data-action="sheet-backdrop">
      <div class="sheet${enter}" role="dialog" aria-modal="true" aria-labelledby="${U.sheet.labelId}">
        <div class="grab" aria-hidden="true"></div>${U.sheet.renderFn()}</div></div>`;
  keyAll(root);
  restoreFocus(root, focusKey);
};
U.closeSheet = function (all = false) {
  if (all) sheetStack.length = 0;
  const prev = sheetStack.pop();
  if (prev) {   // back to the sheet underneath, focus on the button that opened the top one
    U.sheet = prev.sheet; sheetReturnFocus = prev.returnFocus;
    U.renderSheet();
    let el = prev.openerKey && document.querySelector(`#sheet-root [data-key="${CSS.escape(prev.openerKey)}"]`);
    if (!el) { el = document.querySelector('#sheet-root h2'); if (el) el.setAttribute('tabindex', '-1'); }
    if (el) el.focus();
    return;
  }
  U.sheet = null;
  document.getElementById('sheet-root').innerHTML = '';
  document.querySelector('.app').removeAttribute('inert');
  if (sheetReturnFocus && document.body.contains(sheetReturnFocus)) sheetReturnFocus.focus();
};
document.addEventListener('keydown', (e) => {
  if (!U.sheet) return;
  if (e.key === 'Escape') { e.preventDefault(); U.closeSheet(); return; }
  if (e.key === 'Tab') {
    const f = [...document.querySelectorAll('#sheet-root button, #sheet-root textarea, #sheet-root input, #sheet-root a[href], #sheet-root [tabindex="0"]')].filter((el) => !el.disabled);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- Router and render ---------- */
U.screens = {};
U.actions = {};
const NAV = [
  { route: 'today', label: 'Today', icon: 'sun' },
  { route: 'plan', label: 'Plan', icon: 'calendar' },
  { route: 'deadlines', label: 'Deadlines', icon: 'inbox' },
  { route: 'settings', label: 'Settings', icon: 'sliders' },
];
U.route = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'today');

function keyAll(root) {
  root.querySelectorAll('[data-action]').forEach((el) => {
    if (!el.dataset.key) el.dataset.key = el.dataset.action + ':' + (el.dataset.id || '') + ':' + (el.dataset.value || '');
  });
}
function restoreFocus(root, key) {
  if (!key) return;
  const el = root.querySelector(`[data-key="${CSS.escape(key)}"]`);
  if (el) el.focus();
}

U.render = function (routeChanged = false) {
  const r = U.route();
  if (r !== U.lastRoute) { U.prevRoute = U.lastRoute; U.lastRoute = r; }
  const screen = U.screens[r] || U.screens.today;
  const main = document.getElementById('main');
  const focusKey = !routeChanged && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;

  document.querySelectorAll('.tabbar a[data-route]').forEach((a) => {
    if (a.dataset.route === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.toggleAttribute('data-flow', !!screen.flow);
  const top = document.getElementById('topbar');
  top.innerHTML = screen.top ? screen.top(U.state) : U.topDefault;
  keyAll(top);
  main.innerHTML = screen.render(U.state);
  keyAll(main);
  document.title = `${screen.title} · Unstuck`;
  if (routeChanged) {
    const h1 = main.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  } else restoreFocus(main, focusKey);
  if (screen.after) screen.after(U.state);
  if (U.sheet) U.renderSheet();
  U.placeToast();
};

U.go = (route) => { location.hash = '#/' + route; };

/* Top bars: the default shows the name; flow screens show a way back.
   Privacy is said where data is handled (Welcome, Import, voice, Settings), not on every screen. */
/* Logo mark: one big bar split into small steps; the first, smallest step is blue (like "now" on Today) */
U.mark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 50 10" aria-hidden="true" focusable="false">${
  [[0, 8], [11, 10], [24, 13], [40, 10]].map(([x, w], i) => `<rect x="${x}" y="2.5" width="${w}" height="5" rx="2.5" style="--i:${i}"/>`).join('')}</svg>`;
U.topDefault = `<a class="brand brand-top" href="#/today" translate="no">${U.mark()}Unstuck</a>`;
U.topBack = (route, label, extra = '') => `<a class="back" href="#/${route}">${U.icon('back')}${U.esc(label)}</a>${extra}`;

/* One click handler for the whole app: elements declare data-action="name" */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const name = el.dataset.action;
  if (name === 'sheet-backdrop') { if (e.target === el) U.closeSheet(); return; }
  if (name === 'undo') { U.undo(); return; }
  const fn = U.actions[name];
  if (fn) { e.preventDefault(); fn(el, e); }
});

/* Shared actions */
U.actions['feedback'] = (el) => {
  const id = el.dataset.id, v = el.dataset.value;
  U.state.feedback[id] = U.state.feedback[id] === v ? undefined : v;
  U.save(); U.render();
  if (U.state.feedback[id]) U.announce(v === 'up' ? 'Thanks, marked as helpful.' : 'Thanks, marked as not helpful.');
};
U.actions['report'] = (el) => {
  U.openSheet(() => `
    <h2 id="report-h">Report a problem</h2>
    <p class="muted small" style="margin-top:6px">About: ${U.esc(el.dataset.label || 'this AI suggestion')}. Your note stays on this device and is <strong>never used to train AI</strong>.</p>
    <div style="margin-top:14px"><label class="field" for="report-text">What went wrong?</label>
      <textarea id="report-text" name="report" autocomplete="off" data-autofocus placeholder="For example: the time is wrong…"></textarea></div>
    <div class="btn-row" style="margin-top:14px">
      <button class="btn" data-action="close-sheet">Cancel</button>
      <button class="btn primary" data-action="send-report" data-id="${U.esc(el.dataset.label || '')}">Send report</button>
    </div>`, 'report-h');
};
U.actions['send-report'] = (el) => {
  const t = document.getElementById('report-text').value.trim();
  U.state.reports.push({ about: el.dataset.id, text: t, t: Date.now() });
  U.log('report', el.dataset.id);
  U.save(); U.closeSheet(); U.toast('Thanks. Your report is saved on this device.');
};
U.actions['close-sheet'] = () => U.closeSheet();

/* Feedback row used under every AI item (FR8) */
U.feedbackRow = (id, label) => {
  const v = U.state.feedback[id];
  return `<div class="feedback"><span>Helpful?</span>
    <button class="iconbtn" data-action="feedback" data-id="${id}" data-value="up" aria-pressed="${v === 'up'}" aria-label="Helpful">${U.icon('up')}</button>
    <button class="iconbtn" data-action="feedback" data-id="${id}" data-value="down" aria-pressed="${v === 'down'}" aria-label="Not helpful">${U.icon('down')}</button>
    <button class="linkbtn" data-action="report" data-label="${U.esc(label)}" aria-haspopup="dialog">Report a problem</button></div>`;
};

/* Simple placeholder for screens built later in the build order */
U.placeholder = (title, what) => ({
  title,
  render: () => `<div class="head"><h1>${U.esc(title)}</h1><p class="muted" style="margin-top:.5rem">${U.esc(what)}</p></div>
    <p class="notice">This screen comes in a later build step (see docs/scope.md). For now, use <a href="#/today">Today</a> or <a href="#/steps">the lab report's steps</a>.</p>`,
});

/* ---------- Boot ---------- */
U.applyPrefs = function () {
  const p = U.state.prefs, root = document.documentElement;
  root.dataset.text = p.text;
  if (!p.theme) p.theme = 'light';   // saved before themes existed
  if (p.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = p.theme;
  // The browser bar follows the app's theme, not only the phone's
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.content = p.theme === 'dark' ? '#121215' : p.theme === 'light' ? '#fbfaf8' : (m.media.includes('dark') ? '#121215' : '#fbfaf8');
  });
};
U.boot = function () {
  const bare = !/^#\/[a-z]/.test(location.hash);
  if (/[?&]reset\b/.test(location.search + location.hash)) {
    U.reset();
    history.replaceState(null, '', location.pathname + '#/' + U.route());
  }
  U.state = U.state || U.load();
  // First visit to the bare address: start at Welcome. A moderator can still open any screen directly.
  if (!U.state.welcomed && bare) history.replaceState(null, '', location.pathname + '#/welcome');
  U.applyPrefs();
  const tabbar = document.getElementById('tabbar');
  tabbar.innerHTML = `<a class="brand" href="#/today" translate="no">${U.mark()}Unstuck</a>` +
    NAV.map((n) => `<a href="#/${n.route}" data-route="${n.route}">${U.icon(n.icon)}<span>${n.label}</span></a>`).join('');
  window.addEventListener('hashchange', () => { U.clearToast(); U.render(true); });
  U.log('open', U.route());
  U.save();
  U.render(false);
};
