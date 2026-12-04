/* Screen 6a: "I'm stuck" helper (a bottom sheet over Today).
   Screen 6b: the AI boundary. If the student asks the AI to write the work, it says no kindly
   and offers the next smallest step instead. All replies are scripted (see data.js).
   Style: no chat bubbles. The reply sits under a hairline, marked with a text label. */
U.ui = U.ui || {};

function starter(step, startLabel, extra = '') {
  return `<div class="starter">
    <p class="title">${U.esc(step.title)}</p>
    <p class="size"><i class="bar" style="--p:${Math.min(1, step.min / 60).toFixed(3)}" aria-hidden="true"></i><span class="num">${U.fmtMin(step.min)}</span></p>
    <div class="btn-row">
      <button class="btn primary" data-action="stuck-start" data-value="${step.min}" data-id="${U.esc(step.title)}">${U.icon('play')}${startLabel}</button>
      ${extra}
    </div></div>`;
}
const youSaid = (t) => `<p class="you-said"><span class="visually-hidden">You said: </span><span aria-hidden="true">You: </span>“${U.esc(t)}”</p>`;

function reply() {
  const u = U.ui.stuck;
  if (u.thinking) return `<div class="loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span><span>Thinking…</span></div>`;

  // 6b: the AI boundary
  if (u.typed && u.boundary) {
    const b = U.DATA.boundary;
    return youSaid(u.typed) + `<div class="reply" role="status">
        <p>${U.aiTag('AI reply.')} ${U.esc(b.reply)}</p>
        ${starter(b.step, `Start ${U.fmtMin(b.step.min)}`, `<button class="btn" data-action="close-sheet">Not now</button>`)}
        <p class="why"><b>Why:</b> ${U.esc(b.because)}</p>
        <p><button class="linkbtn quiet" data-action="report" data-label="The AI refused a request: ${U.esc(u.typed)}" aria-haspopup="dialog">Refused by mistake? Report a problem</button></p>
      </div>`;
  }
  // Typed something the scripted AI still doesn't understand (FR6). Redesign (Task 7, P9): never a dead
  // end. The options are right here in the reply, and a 5-minute starter works whatever the reason.
  if (u.typed && !u.blocker) {
    const any = U.DATA.stuck.energy.step;
    const opts = Object.entries(U.DATA.stuck).map(([k, v]) =>
      `<button class="choice" data-action="stuck-pick" data-id="${k}">${U.esc(v.label)}</button>`).join('');
    return youSaid(u.typed) + `<div class="reply" role="status">
        <p>${U.aiTag('AI reply.')} I didn’t quite catch what’s blocking you. Is it one of these?</p>
        <div class="choices in-reply" role="group" aria-label="Closest reason">${opts}</div>
        <p style="margin-top:1rem">Or don’t decide. A tiny start helps with most blocks:</p>
        ${starter(any, `Start ${U.fmtMin(any.min)}`)}
      </div>`;
  }
  if (!u.blocker) return '';

  const r = U.DATA.stuck[u.blocker] || U.DATA.stuckTyped[u.blocker];
  let body = (u.typed ? `<p class="heard">Sounds like: <b>${U.esc(r.label.toLowerCase())}</b>. Not right? Pick an option above.</p>` : '')
    + `<p>${U.aiTag('AI reply.')} ${U.esc(r.reply)}</p>`;
  if (u.blocker === 'unclear') {
    body += `<ul class="plain">${r.plain.map((p) => `<li>${U.esc(p)}</li>`).join('')}</ul>
      <div class="question"><b>Not in the brief</b> ${U.esc(r.gap)}</div>
      <div style="margin-top:1rem"><label class="field" for="q-instructor">A question you could send your instructor (edit it first)</label>
        <textarea id="q-instructor" name="instructor-question" autocomplete="off">${U.esc(u.question != null ? u.question : r.question)}</textarea>
        <div class="btn-row" style="margin-top:.5rem"><button class="btn" data-action="copy-question">${U.icon('copy')}Copy question</button></div></div>
      <details class="brief"><summary class="linkbtn">Show the original brief</summary>
        <p class="small muted">${U.esc(U.DATA.assignment.brief)}</p></details>`;
  } else {
    body += starter(r.step, `Start ${U.fmtMin(r.step.min)}`, `<button class="btn" data-action="stuck-use" data-value="${r.step.min}" data-id="${U.esc(r.step.title)}">Add to today</button>`);
  }
  return (u.typed ? youSaid(u.typed) : '') + `<div class="reply" role="status">
      ${body}
      <p class="why"><b>Why:</b> ${U.esc(r.because)}</p>
      ${U.feedbackRow('stuck-' + u.blocker, 'I’m stuck help: ' + r.label)}
      <p class="small muted">Not what you need? Pick another option above.</p>
    </div>`;
}

function sheet() {
  const u = U.ui.stuck;
  const choices = Object.entries(U.DATA.stuck).map(([k, v]) =>
    `<button class="choice" data-action="stuck-pick" data-id="${k}" aria-pressed="${u.blocker === k}">${U.esc(v.label)}</button>`).join('');
  return `<div class="sheet-head"><h2 id="stuck-h">What’s blocking you?</h2>
      <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
    <p class="muted" style="margin-top:.125rem">Pick one. There’s no wrong answer.</p>
    <div class="choices" role="group" aria-label="What’s blocking you">${choices}</div>
    <form class="ask-form" data-form="stuck-ask">
      <div><label class="field" for="stuck-text">Or say it in your own words</label>
        <input type="text" id="stuck-text" name="stuck-text" autocomplete="off" enterkeyhint="send" placeholder="For example: I can’t focus…"${u.empty ? ' aria-invalid="true" aria-describedby="stuck-empty"' : ''}></div>
      <button class="iconbtn send" type="submit" aria-label="Send">${U.icon('arrow')}</button>
    </form>
    ${u.empty ? '<p class="form-error" id="stuck-empty">Type what’s blocking you, or pick an option above.</p>' : ''}
    <div id="stuck-reply">${reply()}</div>`;
}

U.openStuck = function (text) {
  U.ui.stuck = { blocker: null, typed: '', boundary: false, thinking: false, question: null };
  U.log('stuck-open', text ? 'ask-today' : '');
  U.openSheet(sheet, 'stuck-h');
  if (text) understand(text);
};
/* A typed message: a request to write the work (6b), a blocker in the student's own words, or neither */
function understand(v) {
  const u = U.ui.stuck;
  u.typed = v; u.empty = false; u.boundary = U.isWriteRequest(v);
  u.blocker = u.boundary ? null : U.matchBlocker(v);
  U.log(u.boundary ? 'boundary' : u.blocker ? 'stuck-typed-understood' : 'stuck-typed', (u.blocker ? u.blocker + ': ' : '') + v.slice(0, 60));
  think(() => {});
}
U.actions['stuck'] = () => U.openStuck();

function think(then) {
  U.ui.stuck.thinking = true; U.renderSheet();
  setTimeout(() => { U.ui.stuck.thinking = false; then(); U.renderSheet(); }, 650);
}
U.actions['stuck-pick'] = (el) => {
  const u = U.ui.stuck;
  u.blocker = el.dataset.id; u.typed = ''; u.boundary = false; u.empty = false;
  U.log('stuck', u.blocker);
  think(() => {});
};
document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'stuck-ask') return;
  e.preventDefault();
  const v = document.getElementById('stuck-text').value.trim();
  const u = U.ui.stuck;
  u.empty = !v;
  if (!v) { U.renderSheet(); document.getElementById('stuck-text').focus(); return; }
  understand(v);
});
/* Redesign (Task 7, P9 and P2 on task 6): a visible "Ask Unstuck" box on Today opens the same helper */
document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'ask-today') return;
  e.preventDefault();
  const input = document.getElementById('ask-text'), v = input.value.trim();
  if (!v) { U.openStuck(); return; }   // nothing typed: show the reasons to pick from
  input.value = '';
  U.openStuck(v);
});
U.actions['stuck-start'] = (el) => {
  U.closeSheet();
  U.startTimer(el.dataset.id, Number(el.dataset.value), null);
};
U.actions['stuck-use'] = (el) => {
  const next = U.nextStep();
  U.snapshot('smaller step added');
  const i = U.state.steps.indexOf(next);
  U.state.steps.splice(i, 0, { id: 'x' + Date.now(), title: el.dataset.id, min: Number(el.dataset.value), when: 'Today',
    why: 'You asked for a smaller start.', status: 'accepted', done: false, resolved: true });
  U.log('stuck-use', el.dataset.id);
  U.closeSheet(); U.render(true);
  U.toast('Added as today’s step. The original step comes right after.', true);
};
U.actions['copy-question'] = () => {
  const t = document.getElementById('q-instructor');
  U.ui.stuck.question = t.value;
  const done = () => U.toast('Question copied. Paste it into an email or the LMS.');
  if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, () => { t.select(); U.toast('Select the text and copy it.'); });
  else { t.select(); document.execCommand('copy'); done(); }
};
document.addEventListener('input', (e) => {
  if (e.target.id === 'q-instructor' && U.ui.stuck) U.ui.stuck.question = e.target.value;
});
