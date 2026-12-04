/* Screen 4: Make it smaller. The AI splits the assignment into steps with editable time estimates.
   Step 1 is 15 minutes or less. All steps fit on one phone screen, and each step has ONE action on the
   screen: a tick to accept it. Tapping a step opens its sheet: change the time, why, edit, split, remove.
   Planted issue 2 (G2): one estimate has low confidence. Its tick is a "?", and the AI's question sits right
   under the step (as on Import): "Yes" keeps the time, "Change time" opens the sheet.
   "Accept all" sends you to it until it is answered. */
U.ui = U.ui || {};

const TICK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const isUnsure = (s) => s.unsure && !s.resolved && s.status !== 'removed';
const findStep = (id) => U.state.steps.find((s) => s.id === id);

/* Bars share one scale: the longest step (at least 4 h) fills --bar-max */
function barScale() { return Math.max(240, ...U.activeSteps().map((s) => s.min)); }

function stepItem(s, n, firstId, scale) {
  const removed = s.status === 'removed', accepted = s.status === 'accepted';
  const here = s.id === firstId, ask = isUnsure(s);
  const cls = ['step', here ? 'here' : '', ask ? 'ask' : '', removed ? 'removed' : ''].join(' ').trim();
  const time = ask ? `${U.fmtMin(s.min)}? Not sure` : U.fmtMin(s.min);
  const size = removed ? '<span>Removed</span>'
    : `<i class="bar${ask ? ' ask' : ''}" style="--p:${(s.min / scale).toFixed(3)}" aria-hidden="true"></i><span class="num">${time}</span>${here ? ' · <span class="here-tag">Start here</span>' : ''}`;

  let action;
  if (removed) action = `<button class="btn sm put-back" data-action="restore" data-id="${s.id}">Put back</button>`;
  else if (ask) action = `<button class="tick ask" data-action="open-step" data-id="${s.id}" aria-haspopup="dialog" aria-label="Answer the AI’s question about step ${n}’s time"><span class="box" aria-hidden="true">?</span></button>`;
  // Redesign (UI review, P6): once the steps are approved, the box only shows real progress (done), not "accepted"
  else if (U.state.stepsApproved) action = s.done ? `<span class="tick" aria-hidden="true"><span class="box done">${TICK}</span></span>` : '';
  else action = `<button class="tick" data-action="toggle-accept" data-id="${s.id}" aria-pressed="${accepted}" aria-label="Accept step ${n}"><span class="box">${TICK}</span><span class="tick-label" aria-hidden="true">${accepted ? 'Accepted' : 'Accept'}</span></button>`;

  const note = ask ? `<li class="ask-note step-q" id="ask-${s.id}">
      <p class="hint" id="ask-q-${s.id}">${U.icon('alert')}<span><b>Is ${U.fmtMin(s.min)} right for step ${n}?</b> ${U.esc(s.unsure.question.replace(/\s*Is .*\?$/, ''))}</span></p>
      <div class="btn-row">
        <button class="btn sm" data-action="step-yes" data-id="${s.id}" aria-describedby="ask-q-${s.id}">Yes, ${U.fmtMin(s.min)}</button>
        <button class="btn sm" data-action="open-step" data-id="${s.id}" aria-haspopup="dialog" aria-describedby="ask-q-${s.id}">Change time</button>
      </div></li>` : '';
  return `<li class="${cls}">
    <span class="n" aria-hidden="true">${removed ? '–' : n}</span>
    <button class="step-body" data-action="open-step" data-id="${s.id}" aria-haspopup="dialog"${removed ? ' disabled' : ''}>
      <span class="visually-hidden">${removed ? 'Removed step' : `Step ${n}`}: </span><span class="title">${U.esc(s.title)}</span>
      <span class="size">${size}</span>
    </button>
    ${action}
  </li>${note}`;
}

U.totalBlock = totalBlock;
function totalBlock(noNote = false) {
  const a = U.DATA.assignment, active = U.activeSteps();
  const total = U.totalMin(), free = U.freeHours() * 60, over = total > free;
  const base = Math.max(total, free);
  const segs = active.map((s) => `<i${isUnsure(s) ? ' class="ask"' : ''} style="width:${(100 * s.min / base).toFixed(2)}%"></i>`).join('');
  const used = (100 * total / base).toFixed(2);
  const label = over
    ? `Only ${U.freeHours()} h free before ${a.dueShort}`
    : `${U.freeHours()} h free before ${a.dueShort.split(' ')[0]}`;
  return `<div class="total${over ? ' over' : ''}" aria-live="polite">
    <p class="total-line"><strong>${U.fmtMin(total)} of work</strong><span>${U.esc(label)}</span></p>
    <div class="stack" style="--used:${used}%" aria-hidden="true">${segs}${over ? `<span class="free-mark" style="left:${(100 * free / total).toFixed(2)}%"></span>` : ''}</div>
    ${over && !noNote ? `<p class="small" style="margin-top:.5rem">That’s more than your free time. Shorten a step, or plan extra time.</p>` : ''}
  </div>`;
}

function render(st) {
  const a = U.DATA.assignment;
  const active = U.activeSteps();
  const head = `<div class="head">
    <p class="course">${U.esc(a.course)} · due ${U.esc(a.dueShort)} · ${U.esc(a.weight)} of grade</p>
    <h1>${U.esc(a.title)}, in ${active.length} steps</h1>
    <p class="ai-line">${U.aiTag(st.regenerated ? 'New AI suggestion.' : 'AI suggestion.')} Tap a step to change it.</p>
  </div>`;
  if (U.ui.regenerating) {
    return head + `<div class="loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span><span>Making a new set of steps…</span></div>`;
  }
  const scale = barScale();
  const firstId = active.length ? active[0].id : null;
  let n = 0;
  const items = st.steps.map((s) => stepItem(s, s.status === 'removed' ? 0 : ++n, firstId, scale)).join('');

  const pending = active.filter((s) => s.status !== 'accepted');
  const unsure = active.find(isUnsure);
  const label = !pending.length ? 'Plan these steps'
    : unsure ? `${U.icon('alert')}Answer 1 question first`   // Redesign (Task 7): say why before the press
    : pending.length === active.length ? `Accept all ${active.length} steps`
    : `Accept the other ${pending.length} step${pending.length === 1 ? '' : 's'}`;
  const hint = U.ui.restTried && unsure && pending.length
    ? `<p class="hint" id="rest-hint" role="status">${U.icon('alert')}Answer the question on step ${active.indexOf(unsure) + 1} first.</p>` : '';

  return head + totalBlock() + `
  <ol class="steps" aria-label="Steps">${items}</ol>
  <div class="flow-foot">
    ${hint}
    <button class="btn primary big" data-action="${pending.length ? 'accept-rest' : 'to-plan'}"${hint ? ' aria-describedby="rest-hint"' : ''}>${label}</button>
  </div>`;
}

function stepsTop() {
  return U.topBack('today', 'Today',
    `<button class="iconbtn" data-action="steps-more" aria-haspopup="dialog" aria-label="More: why these steps, new steps, feedback">${U.icon('dots')}</button>`);
}

U.screens.steps = { title: 'Make it smaller', render, top: stepsTop, flow: true };

/* ---------- The step sheet: everything except the tick ---------- */
function stepSheet() {
  const s = findStep(U.ui.stepId);
  if (!s) return '';
  const active = U.activeSteps(), n = active.indexOf(s) + 1;
  const first = active[0] && active[0].id === s.id;
  const ask = isUnsure(s);
  const changed = U.ui.sheetMin0 !== s.min;
  const title = U.ui.editTitle
    ? `<h2 id="step-h" class="visually-hidden">Edit step ${n}</h2>
       <label class="field" for="t-${s.id}" style="margin-top:.75rem">Step text</label>
       <input type="text" id="t-${s.id}" name="step-title" autocomplete="off" value="${U.esc(s.title)}" data-enter="save-title" data-id="${s.id}" data-autofocus>
       <div class="btn-row" style="margin-top:.625rem"><button class="btn sm" data-action="cancel-edit">Cancel</button><button class="btn sm primary" data-action="save-title" data-id="${s.id}">Save text</button></div>`
    : `<h2 id="step-h">${U.esc(s.title)}</h2>`;
  const q = ask ? `<div class="question" role="group" aria-label="The AI’s question"><b>Is ${U.fmtMin(s.min)} right for you?</b> ${U.esc(s.unsure.question.replace(/\s*Is .*\?$/, ''))} Change the time below if not.</div>` : '';
  const down = s.min > 30 ? 15 : 5, up = s.min >= 30 ? 15 : 5;
  let primary;
  if (ask) primary = `<button class="btn primary big" data-action="sheet-accept" data-id="${s.id}">Yes, ${U.fmtMin(s.min)} is right</button>`;
  else if (s.status === 'accepted') primary = `<button class="btn primary big" data-action="close-sheet">Done</button>`;
  else primary = `<button class="btn primary big" data-action="sheet-accept" data-id="${s.id}">${changed ? `Accept with ${U.fmtMin(s.min)}` : 'Accept this step'}</button>`;
  const smaller = first && s.min > 5 && s.title !== U.DATA.smallerFirst.title;

  return `<div class="sheet-head"><p class="muted small">Step ${n} of ${active.length} · ${U.aiTag()}</p>
      <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
    ${title}
    ${q}
    <div class="time-row" role="group" aria-label="Time for this step">
      <span class="field" style="margin:0">Time</span>
      <div class="stepper">
        <button class="iconbtn" data-action="min-change" data-id="${s.id}" data-value="-${down}" aria-label="${down} minutes less"${s.min <= 5 ? ' disabled' : ''}>${U.icon('minus')}</button>
        <output aria-live="polite">${U.fmtMin(s.min)}</output>
        <button class="iconbtn" data-action="min-change" data-id="${s.id}" data-value="${up}" aria-label="${up} minutes more">${U.icon('plus')}</button>
      </div>
    </div>
    ${first && s.min > 15 ? `<p class="hint" style="margin-top:.625rem">${U.icon('alert')}A first step works best at 15 minutes or less. You can still keep this.</p>` : ''}
    <p class="why"><b>Why this step:</b> ${U.esc(s.why)}</p>
    <ul class="actions-list">
      ${smaller ? `<li><button class="row-btn" data-action="smaller" data-id="${s.id}">${U.icon('minus')}Make it even smaller</button></li>` : ''}
      <li><button class="row-btn" data-action="edit-title" data-id="${s.id}">${U.icon('edit')}Edit the text</button></li>
      <li><button class="row-btn" data-action="split" data-id="${s.id}">${U.icon('split')}Split in two</button></li>
      <li><button class="row-btn danger" data-action="remove" data-id="${s.id}">${U.icon('trash')}Remove this step</button></li>
    </ul>
    ${U.feedbackRow('step-' + s.id, 'Step: ' + s.title)}
    ${primary}`;
}
U.actions['open-step'] = (el) => {
  const s = findStep(el.dataset.id);
  U.ui.stepId = s.id; U.ui.sheetMin0 = s.min; U.ui.editTitle = false;
  U.log('open-step', s.id);
  U.openSheet(stepSheet, 'step-h');
};

/* ---------- Actions ---------- */
const commit = (msg, undoable = true) => { U.save(); U.render(); if (msg) U.toast(msg, undoable); };

U.actions['toggle-accept'] = (el) => {
  const s = findStep(el.dataset.id);
  U.snapshot(s.status === 'accepted' ? 'step un-accepted' : 'step accepted');
  s.status = s.status === 'accepted' ? 'suggested' : 'accepted';
  U.log(s.status === 'accepted' ? 'accept' : 'unaccept', s.id);
  commit(null);
  U.announce(s.status === 'accepted' ? 'Step accepted.' : 'Step no longer accepted.');
};
U.actions['sheet-accept'] = (el) => {
  const s = findStep(el.dataset.id);
  U.snapshot('step accepted');
  s.status = 'accepted';
  if (s.unsure && !s.resolved) { s.resolved = true; U.log('unsure', `${s.id}:yes=${s.min}`); }
  U.log('accept', s.id);
  U.closeSheet(); commit(null);
  U.announce(`Step accepted with ${U.fmtMin(s.min)}.`);
};
U.actions['step-yes'] = (el) => {   // the inline answer to the AI's question: keep its time and accept the step
  const s = findStep(el.dataset.id);
  U.snapshot('step accepted');
  s.status = 'accepted'; s.resolved = true;
  U.log('unsure', `${s.id}:yes=${s.min}`); U.log('accept', s.id);
  commit(null);
  U.announce(`Step accepted with ${U.fmtMin(s.min)}.`);
};
U.actions['accept-rest'] = () => {
  const unsure = U.activeSteps().find(isUnsure);
  if (unsure) {
    // Planted issue 2: nothing is approved while the AI's question is open
    U.ui.restTried = true; U.log('accept-rest-blocked');
    U.render();
    const q = document.querySelector(`#ask-${unsure.id} .btn`);
    if (q) { q.closest('.ask-note').scrollIntoView({ block: 'center' }); q.focus({ preventScroll: true }); }
    return;
  }
  U.snapshot('accepted the rest');
  U.activeSteps().forEach((s) => { s.status = 'accepted'; });
  U.log('accept-rest');
  commit('All steps accepted.');
};
U.actions['remove'] = (el) => {
  U.snapshot('step removed');
  findStep(el.dataset.id).status = 'removed';
  U.log('remove', el.dataset.id);
  U.closeSheet(); commit('Step removed.');
};
U.actions['restore'] = (el) => {
  U.snapshot('step put back');
  findStep(el.dataset.id).status = 'suggested';
  commit(null); U.announce('Step put back.');
};
U.actions['edit-title'] = () => { U.ui.editTitle = true; U.renderSheet(); const f = document.querySelector('#sheet-root [data-autofocus]'); if (f) { f.focus(); f.select(); } };
U.actions['cancel-edit'] = () => { U.ui.editTitle = false; U.renderSheet(); const h = document.getElementById('step-h'); if (h) { h.tabIndex = -1; h.focus(); } };
U.actions['save-title'] = (el) => {
  const id = el.dataset.id, v = document.getElementById('t-' + id).value.trim();
  U.ui.editTitle = false;
  if (v && v !== findStep(id).title) { U.snapshot('step edited'); findStep(id).title = v; U.log('edit', id); U.save(); U.render(); U.toast('Step text saved.', true); }
  U.renderSheet();
  const h = document.getElementById('step-h'); if (h) { h.tabIndex = -1; h.focus(); }
};
U.actions['min-change'] = (el) => {
  const s = findStep(el.dataset.id);
  const next = Math.max(5, Math.min(600, s.min + Number(el.dataset.value)));
  if (next === s.min) return;
  U.snapshot('time changed');
  s.min = next;
  if (s.unsure && !s.resolved) { s.resolved = true; U.log('unsure', `${s.id}:changed`); }
  U.log('time', `${s.id}=${s.min}`);
  U.save(); U.render();
};
const lowerFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);
U.actions['split'] = (el) => {
  const i = U.state.steps.findIndex((s) => s.id === el.dataset.id), s = U.state.steps[i];
  U.snapshot('step split');
  const a = Math.max(5, Math.round(s.min / 2 / 5) * 5), b = Math.max(5, s.min - a);
  // Redesign (P6: "part 1 / part 2" said nothing): each half gets a name that says what to do
  const names = (U.DATA.splitNames || {})[s.id] || [`Start: ${lowerFirst(s.title)}`, `Finish: ${lowerFirst(s.title)}`];
  const parts = [
    { ...U.clone(s), id: s.id + 'a', title: names[0], min: a, status: 'suggested' },
    { ...U.clone(s), id: s.id + 'b', title: names[1], min: b, status: 'suggested', unsure: null },
  ];
  U.state.steps.splice(i, 1, ...parts);
  U.log('split', s.id);
  U.closeSheet(); commit('Step split in two.');
};
U.actions['smaller'] = (el) => {
  U.snapshot('first step made smaller');
  const s = findStep(el.dataset.id), sm = U.DATA.smallerFirst;
  Object.assign(s, { title: sm.title, min: sm.min, why: sm.why });
  U.log('smaller', s.id);
  U.closeSheet(); commit(`Step 1 is now ${U.fmtMin(sm.min)}.`);
};

/* "More" sheet: why these steps, a new set, feedback on the whole suggestion (FR8) */
U.actions['steps-more'] = () => {
  const st = U.state;
  U.openSheet(() => `<div class="sheet-head"><p class="muted small">${U.aiTag()}</p>
      <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
    <h2 id="more-h">Why these steps</h2>
    <p class="why" style="margin-top:.625rem">Your brief asks for 5 sections and at least 2 graphs, so the steps follow the order lab reports are usually written in.
      They are sized to fit the ${st.prefs.blockMin}-minute study blocks you chose. The times are estimates: I can’t know your pace until you tell me.</p>
    <ul class="actions-list">
      <li><button class="row-btn" data-action="regen">${U.icon('refresh')}Make a new set of steps</button></li>
    </ul>
    ${U.feedbackRow('steps-' + (st.regenerated ? 'b' : 'a'), 'The suggested steps')}`, 'more-h');
};
U.actions['regen'] = () => {
  const edited = U.state.steps.some((s) => s.status !== 'suggested') || U.undoStack.length;
  const go = () => {
    U.closeSheet(true);
    U.ui.regenerating = true; U.render(); U.announce('Making a new set of steps.');
    setTimeout(() => {
      U.snapshot('steps regenerated');
      const src = U.state.regenerated ? U.DATA.steps : U.DATA.regenerated;
      U.state.steps = src.map((s) => ({ ...U.clone(s), status: 'suggested', done: false, resolved: false }));
      U.state.regenerated = !U.state.regenerated;
      U.ui.regenerating = false; U.ui.restTried = false;
      U.log('regenerate');
      commit('New steps ready. Your old ones are one Undo away.');
    }, 900);
  };
  if (!edited) return go();
  U.ui.regenGo = go;
  U.openSheet(() => `<h2 id="regen-h">Make a new set of steps?</h2>
    <p style="margin-top:.5rem">Your changes to these steps will be replaced. You can undo this afterwards.</p>
    <div class="btn-row" style="margin-top:1.25rem"><button class="btn" data-action="close-sheet" data-autofocus>Keep my steps</button>
    <button class="btn primary" data-action="regen-confirm">Make new steps</button></div>`, 'regen-h');
};
U.actions['regen-confirm'] = () => U.ui.regenGo && U.ui.regenGo();
U.actions['to-plan'] = () => {
  U.state.stepsApproved = true;
  U.log('steps-approved');
  U.save(); U.go('plan');
};

/* Enter in the title field saves; Escape cancels the edit (not the sheet) */
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if (e.key === 'Enter' && el.dataset && el.dataset.enter) { e.preventDefault(); U.actions[el.dataset.enter](el); }
  if (e.key === 'Escape' && el.dataset && el.dataset.enter) { e.preventDefault(); e.stopPropagation(); U.actions['cancel-edit'](); }
}, true);
