/* Screen 6: Today. One small next step, the reason for it, and one main action: Start.
   Done and Not now sit under it; "I'm stuck" opens the helper (stuck.js). Not now opens a sheet
   with a new time (gentle replan, no guilt). Progress below shows the whole assignment as one bar. */
U.ui = U.ui || {};
let tick = null;

/* The ? sits after the title's last word and never wraps onto a line of its own */
function titleWithHelp(title, open) {
  const i = title.lastIndexOf(' ');
  const btn = `<button class="iconbtn why-toggle" data-action="why-first" aria-expanded="${open}" aria-controls="why-first" aria-label="Why this step first?">${U.icon('help')}</button>`;
  return `${U.esc(title.slice(0, i + 1))}<span class="nowrap">${U.esc(title.slice(i + 1))}${btn}</span>`;
}
function stepNumber(step) { return U.activeSteps().indexOf(step) + 1; }
const whenText = (w) => (w === 'Today, now' ? 'now' : w.startsWith('Today, ') ? `${w.slice(7)} today` : w);
const CHECK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const dateLine = () => `<h1 class="date-line">Today, ${U.esc(U.DATA.today.label)}</h1>`;
const flashLine = () => (U.ui.flash ? `<p class="flash" role="status">${CHECK}<span>${U.esc(U.ui.flash)}</span></p>` : '');

function clockText(sec) { return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }

function timerView(st) {
  const t = st.timer;
  const remaining = t.paused ? t.remaining : Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
  const pct = Math.round(100 * (1 - remaining / t.totalSec));
  const over = remaining === 0;
  return `<div class="head"><h1>You’ve started</h1>
    <p class="muted" style="margin-top:.5rem">That was the hardest part. Keep going, or stop any time.</p></div>
  <section class="timer" aria-labelledby="timer-step">
    <p class="muted small">Working on</p>
    <h2 id="timer-step">${U.esc(t.title)}</h2>
    <div class="ring" role="progressbar" aria-label="Time used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="54"/>
        <circle class="arc" id="timer-arc" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - pct}"/></svg>
      <div class="clock"><b id="clock" role="timer" aria-label="Time left">${clockText(remaining)}</b>
        <span>${t.paused ? 'Paused' : `left of ${U.fmtMin(Math.round(t.totalSec / 60))}`}</span></div>
    </div>
    ${over ? `<p class="flash" role="status">${CHECK}<span>Time’s up. Is the step done, or do you want 5 more minutes?</span></p>` : ''}
    <div class="btn-row" style="margin-top:1.25rem">
      ${over ? `<button class="btn" data-action="timer-more">${U.icon('plus')}5 more minutes</button>`
             : `<button class="btn" data-action="timer-pause">${t.paused ? U.icon('play') + 'Resume' : U.icon('pause') + 'Pause'}</button>`}
      <button class="btn primary" data-action="timer-done">${U.icon('check')}I’m done</button>
    </div>
    <p class="timer-links"><button class="linkbtn stuck-link" data-action="stuck" aria-haspopup="dialog">${U.icon('buoy')}I’m stuck</button>
      <button class="linkbtn quiet" data-action="timer-stop">Stop without finishing</button></p>
  </section>`;
}

function progressBlock(st, current) {
  const a = U.DATA.assignment, steps = U.activeSteps(), done = U.doneCount();
  const total = Math.max(1, U.totalMin());
  const segs = steps.map((s) => `<i class="${s.done ? '' : current && s.id === current.id ? 'now' : 'todo'}" style="width:${(100 * s.min / total).toFixed(2)}%"></i>`).join('');
  return `<section class="progress" aria-labelledby="prog-h">
    <h2 id="prog-h">${U.esc(a.title)}: ${done} of ${steps.length} steps done</h2>
    <p class="muted small" style="margin-top:.25rem">Due ${U.esc(a.dueShort)}, 11:59 pm · ${a.daysLeft} days left</p>
    <div class="stack" aria-hidden="true">${segs}</div>
    <a class="linkbtn" href="#/steps">See all ${steps.length} steps</a>
  </section>`;
}

function render(st) {
  if (st.timer) return timerView(st);
  const a = U.DATA.assignment;
  const step = U.nextStep();

  if (!step && U.activeSteps().some((s) => !s.done)) {
    return dateLine() + flashLine() + `<section class="today-step">
      <h2>You skipped the remaining steps</h2>
      <p style="margin-top:.5rem">That’s fine. They’re still on your list whenever you’re ready.</p>
      <div class="btn-row" style="margin-top:1.25rem"><button class="btn" data-action="unskip">Bring them back</button></div></section>` + progressBlock(st);
  }
  if (!step) {
    return dateLine() + flashLine() + `<section class="today-step">
      <h2 class="step-title">Every step is done.</h2>
      <p style="margin-top:.75rem">Check your report and submit it by ${U.esc(a.dueShort)} at 11:59 pm. The work is yours.</p></section>` + progressBlock(st);
  }
  if (U.ui.replanning) {
    return dateLine() + `<div class="loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span><span>Replanning your week…</span></div>`;
  }

  const moved = st.replan[step.id];
  const when = moved || step.when;
  if (!when.startsWith('Today')) {
    return dateLine() + flashLine() + `<section class="today-step">
      <h2 class="step-title">That’s all for today.</h2>
      <p style="margin-top:.75rem">Next is step ${stepNumber(step)}, <strong>${U.esc(step.title.toLowerCase())}</strong> (${U.fmtMin(step.min)}), ${moved ? 'now ' : ''}planned for <strong>${U.esc(when)}</strong>.</p>
      <p class="why">${U.aiTag('AI check.')} Your plan still fits: about ${U.fmtMin(U.totalMin())} of work, and ${U.freeHours()} h free before ${U.esc(a.dueShort)}.</p>
      <div class="btn-row" style="margin-top:1.25rem"><button class="btn" data-action="do-now">${moved ? 'Actually, I can do it now' : 'Get ahead: do it now'}</button></div>
    </section>` + progressBlock(st, step);
  }

  const whyOpen = U.ui.whyOpen === step.id;
  const enter = U.ui.heroId !== step.id;
  U.ui.heroId = step.id;
  return dateLine() + flashLine() + `
  <section class="today-step${enter ? ' enter' : ''}" aria-labelledby="step-title">
    <p class="muted small">Step ${stepNumber(step)} of ${U.activeSteps().length} · ${U.aiTag()}</p>
    <h2 id="step-title" class="step-title">${titleWithHelp(step.title, whyOpen)}</h2>
    <p class="size"><i class="bar" style="--p:${Math.min(1, step.min / 240).toFixed(3)}" aria-hidden="true"></i><span class="num">${U.fmtMin(step.min)}</span> · ${U.esc(whenText(when))}</p>
    <p class="why why-first" id="why-first"${whyOpen ? '' : ' hidden'}><b>Why this first:</b> ${U.esc(step.why)}</p>
    ${U.feedbackRow('today-' + step.id, 'Today’s step: ' + step.title)}
  </section>
  <div class="today-actions">
    <button class="btn primary big" data-action="start" data-id="${step.id}">${U.icon('play')}Start ${U.fmtMin(step.min)}</button>
    <div class="btn-row">
      <button class="btn" data-action="mark-done" data-id="${step.id}">${U.icon('check')}Done</button>
      <button class="btn" data-action="not-now" aria-haspopup="dialog">Not now</button>
    </div>
  </div>
  <form class="ask-form ask-today" data-form="ask-today">
    <div class="ask-head"><label class="field" for="ask-text">${U.icon('buoy')}I’m stuck? Tell Unstuck</label>
      <button type="button" class="linkbtn" data-action="stuck" aria-haspopup="dialog">or pick a reason</button></div>
    <div><input type="text" id="ask-text" name="ask-text" autocomplete="off" enterkeyhint="send" placeholder="For example: I can’t focus"></div>
    <button class="iconbtn send" type="submit" aria-label="Ask">${U.icon('arrow')}</button>
  </form>
  ${progressBlock(st, step)}
  ${U.savedLine()}`;
}

function after(st) {
  clearInterval(tick);
  if (!st.timer || st.timer.paused) return;
  let lastMin = null;
  tick = setInterval(() => {
    const t = U.state.timer;
    if (!t) return clearInterval(tick);
    const remaining = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
    const clock = document.getElementById('clock'), arc = document.getElementById('timer-arc');
    if (clock) clock.textContent = clockText(remaining);
    const pct = Math.round(100 * (1 - remaining / t.totalSec));
    if (arc) arc.setAttribute('stroke-dashoffset', String(100 - pct));
    const ring = document.querySelector('.ring');
    if (ring) ring.setAttribute('aria-valuenow', String(pct));
    const m = Math.ceil(remaining / 60);
    if (m !== lastMin && remaining > 0 && remaining % 60 === 0) U.announce(`${m} minutes left`);
    lastMin = m;
    if (remaining === 0) { clearInterval(tick); U.announce('Time is up.'); U.render(); }
  }, 1000);
}

U.screens.today = { title: 'Today', render, after };

/* ---------- Actions ---------- */
/* Redesign (after P12, "too wordy"): the reason for the step is one tap away, on a ? next to the title */
U.actions['why-first'] = () => {
  const id = U.nextStep() && U.nextStep().id;
  U.ui.whyOpen = U.ui.whyOpen === id ? null : id;
  if (U.ui.whyOpen) U.log('why-first', id);
  U.ui.heroId = id;   // no entrance animation when only the reason opens
  U.render();
};
U.startTimer = function (title, min, stepId) {
  U.state.timer = { stepId, title, totalSec: min * 60, endsAt: Date.now() + min * 60000, remaining: min * 60, paused: false };
  U.log('start', stepId || title);   // G1: time from opening to pressing Start
  U.ui.flash = null;
  U.save();
  if (U.route() !== 'today') U.go('today'); else U.render(true);
};

U.actions['start'] = (el) => {
  const s = U.state.steps.find((x) => x.id === el.dataset.id);
  U.startTimer(s.title, s.min, s.id);
};
U.actions['timer-pause'] = () => {
  const t = U.state.timer;
  if (t.paused) { t.endsAt = Date.now() + t.remaining * 1000; t.paused = false; }
  else { t.remaining = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000)); t.paused = true; }
  U.save(); U.render();
};
U.actions['timer-more'] = () => {
  const t = U.state.timer;
  t.totalSec += 300; t.endsAt = Date.now() + 300000; t.paused = false;
  U.save(); U.render();
};
U.actions['timer-stop'] = () => {
  U.state.timer = null; U.save(); U.render(true);
  U.toast('Timer stopped. The step is still on your list.');
};
U.actions['timer-done'] = () => {
  const t = U.state.timer;
  U.state.timer = null;
  if (t.stepId) finishStep(t.stepId);
  else { U.ui.flash = `Starter done: “${t.title}”. You’re on your way.`; U.log('starter-done', t.title); U.save(); U.render(true); }
};
function finishStep(id) {
  U.snapshot('step marked done');
  const s = U.state.steps.find((x) => x.id === id);
  s.done = true;
  U.log('done', id);
  U.ui.flash = `Step done: “${s.title}”. Well done for starting.`;
  U.save(); U.render(true);
  U.toast('Step marked done.', true);
}
U.actions['mark-done'] = (el) => finishStep(el.dataset.id);

/* Not now: a sheet with two new times and a skip. No warnings, no guilt. */
U.actions['not-now'] = () => {
  U.openSheet(() => `<div class="sheet-head"><h2 id="nn-h">When suits you better?</h2>
      <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
    <p class="muted" style="margin-top:.25rem">No problem. I’ll move this step and check your plan still fits.</p>
    <ul class="actions-list">
      ${U.DATA.notNow.map((o) => `<li><button class="row-btn" data-action="not-now-pick" data-id="${o.id}">${U.icon('clock')}<span>${U.esc(o.label)}${o.hint ? `<span class="muted small" style="display:block">${U.esc(o.hint)}</span>` : ''}</span></button></li>`).join('')}
      <li><button class="row-btn" data-action="skip-step">${U.icon('arrow')}<span>Skip this step for now</span></button></li>
    </ul>`, 'nn-h');
};
U.actions['not-now-pick'] = (el) => {
  const opt = U.DATA.notNow.find((o) => o.id === el.dataset.id);
  const step = U.nextStep();
  U.closeSheet();
  U.ui.flash = null; U.ui.replanning = true;
  U.render();
  U.announce('Replanning your week.');
  setTimeout(() => {
    U.snapshot('step moved');
    U.state.replan[step.id] = opt.when;
    U.log('not-now', `${step.id} -> ${opt.when}`);
    U.ui.replanning = false;
    U.save(); U.render(true);
    U.toast(`${opt.note} Your plan still fits before ${U.DATA.assignment.dueShort}.`, true);
  }, 1100);
};
U.actions['skip-step'] = () => {
  const step = U.nextStep();
  U.closeSheet();
  U.snapshot('step skipped');
  U.state.skipped.push(step.id);
  U.log('skip', step.id);
  U.save(); U.render(true);
  U.toast('Skipped for now. It stays in your list of steps.', true);
};
U.actions['unskip'] = () => {
  U.snapshot('skipped steps brought back');
  U.state.skipped = [];
  U.save(); U.render(true);
};
U.actions['do-now'] = () => {
  const step = U.nextStep();
  U.snapshot('step moved to now');
  U.state.replan[step.id] = 'Today, now';
  U.save(); U.render(true);
};
