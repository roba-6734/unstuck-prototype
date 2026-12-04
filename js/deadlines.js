/* Screen 2: Import deadlines (the Deadlines tab). Sketch C1.
   Upload the syllabus, paste its text, or take a photo. The scripted AI "reads" it and lists the deadlines.
   Every deadline shows the line it came from and is confirmed on its own: one tick each, tap for edit or reject.
   Nothing is added silently. The "Week 7" quiz has no day, so the AI asks instead of guessing (FR6, FR7),
   and "Accept the other N" waits until it is answered. A photo is too blurry to read: the error says what to do.
   States: start, loading, review (success + uncertain), error, done (the deadlines list). */
U.ui = U.ui || {};

(() => {
  const SYL = () => U.DATA.syllabus;
  const imp = () => U.state.imp;
  const LOAD_MS = 1400;

  /* One deadline as the review shows it: the AI's item plus the student's changes */
  const itemOf = (d) => ({ ...d, status: 'suggested', ...(imp().items[d.id] || {}) });
  const MONTH = { Nov: 11, Dec: 12, Jan: 13 };
  const dateKey = (it) => { if (!it.date) return 1201.5; const [, d, m] = it.date.split(' '); return (MONTH[m] || 99) * 100 + (Number(d) || 99); };
  const byDate = (a, b) => dateKey(a) - dateKey(b);
  const items = () => SYL().items.map(itemOf).sort(byDate);
  const askOpen = (it) => it.unsure && !it.date && !it.notSure && it.status !== 'rejected';
  const patch = (id, obj) => { imp().items[id] = { ...(imp().items[id] || {}), ...obj }; };

  function dateCol(it) {
    if (!it.date) return `<span class="dl-date ask" aria-hidden="true"><span class="dow">?</span><span class="date">${it.quick ? 'No date' : 'Week 7'}</span></span>`;
    const [dow, ...rest] = it.date.split(' ');
    return `<span class="dl-date" aria-hidden="true"><span class="dow">${dow}</span><span class="date">${rest.join(' ')}</span></span>`;
  }
  /* Day and time are picked, not typed: the phone shows its own picker, and a typo can't become a deadline.
     Values stay in the app's text format ("Thu 4 Dec", "11:59 pm"). The sample calendar follows 2025. */
  const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const opt = (v, label, sel) => `<option value="${U.esc(v)}"${norm(v) === norm(sel) ? ' selected' : ''}>${U.esc(label)}</option>`;
  function dayOptions(sel) {
    const out = [opt('', 'No date yet', sel || '')], seen = [];
    for (let i = 0; i < 49; i++) {   // seven weeks from today, Fri 28 Nov
      const d = new Date(2025, 10, 28 + i);
      const v = `${d.toLocaleDateString('en-GB', { weekday: 'short' })} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}`;
      seen.push(norm(v)); out.push(opt(v, i === 0 ? v + ' (today)' : v, sel));
    }
    if (sel && !seen.includes(norm(sel))) out.splice(1, 0, opt(sel, sel, sel));   // keep a date outside the list
    return out.join('');
  }
  function timeOptions(sel) {
    const vals = [];
    for (let m = 7 * 60; m <= 23 * 60 + 30; m += 30) vals.push(U.fmtClock(m));
    vals.push(U.fmtClock(23 * 60 + 59));
    const out = [opt('', 'No time', sel || ''), ...vals.map((v) => opt(v, v, sel))];
    if (sel && !vals.some((v) => norm(v) === norm(sel))) out.splice(1, 0, opt(sel, sel, sel));
    return out.join('');
  }
  const whenText = (it) => it.date ? `${it.date}${it.time ? ', ' + it.time : ''}` : it.quick ? 'no date yet' : it.notSure ? 'Week 7, day to confirm' : 'Week 7, which day?';
  const metaText = (it) => [it.quick && it.course === 'No course' ? 'Added by you' : U.esc(it.course), it.weight ? `${it.weight} of grade` : '', it.time]
    .filter(Boolean).join(' · ') + (it.notSure ? ` · <span class="amber">${it.quick ? 'Add a date' : 'Day to confirm'}</span>` : '');

  function itemRow(it) {
    if (it.status === 'rejected') {
      return `<li class="dl-item rejected">${dateCol(it)}
        <span class="step-body"><span class="title">${U.esc(it.title)}</span><span class="meta">Not added</span></span>
        <button class="btn sm" data-action="imp-restore" data-id="${it.id}" aria-label="Put back: ${U.esc(it.title)}">Put back</button></li>`;
    }
    const ask = askOpen(it);
    const tick = ask
      ? `<span class="tick ask" aria-hidden="true"><span class="box">?</span></span>`
      : `<button class="tick" data-action="imp-toggle" data-id="${it.id}" aria-pressed="${it.status === 'accepted'}" aria-label="Accept: ${U.esc(it.title)}, ${U.esc(whenText(it))}"><span class="box">${U.icon('check')}</span><span class="tick-label" aria-hidden="true">${it.status === 'accepted' ? 'Accepted' : 'Accept'}</span></button>`;
    const row = `<li class="dl-item${ask ? ' ask' : ''}">${dateCol(it)}
      <button class="step-body" data-action="imp-open" data-id="${it.id}" aria-haspopup="dialog">
        <span class="title">${U.esc(it.title)}<span class="visually-hidden">, ${U.esc(whenText(it))}</span></span>
        <span class="meta">${U.esc(it.course)} · ${it.weight} of grade${it.time ? ' · ' + it.time : ''}${it.notSure ? ' · <span class="amber">Day to confirm</span>' : ''}</span>
        <span class="src">${it.page}: “${U.esc(it.source)}”</span>
      </button>${tick}</li>`;
    if (!ask) return row;
    const opts = it.unsure.options.map((o, i) =>
      `<button class="choice" data-action="imp-pick" data-id="${it.id}" data-value="${i}"><b>${o.date}</b> <span>${o.time} · ${U.esc(o.note)}</span></button>`).join('');
    return row + `<li class="ask-note" id="ask-${it.id}">
      <p class="hint" id="ask-q-${it.id}">${U.icon('alert')}<span>${U.esc(it.unsure.question)}</span></p>
      <div class="choices col" role="group" aria-labelledby="ask-q-${it.id}">${opts}
        <button class="choice" data-action="imp-notsure" data-id="${it.id}"><b>Not sure</b> <span>Add it without a day</span></button></div></li>`;
  }

  /* ---------- States ---------- */
  function startView() {
    const u = U.ui.imp || {};
    return `<div class="head">
        <h1>Add your deadlines</h1>
        <p class="lede">Upload your syllabus. I’ll find the dates, and you check each one. Nothing is added until you say yes.</p>
      </div>
      <div class="import-actions">
        <button class="btn primary big" data-action="imp-upload">${U.icon('upload')}Upload your syllabus</button>
        <input type="file" id="syl-file" name="syllabus" accept=".pdf,.doc,.docx,.txt,image/*" hidden>
        <p class="center"><button class="linkbtn quiet" data-action="imp-sample">No file to hand? Try the sample syllabus</button></p>
      </div>
      <ul class="actions-list">
        <li><button class="row-btn" data-action="imp-paste-toggle" aria-expanded="${!!u.paste}" aria-controls="paste-form">${U.icon('copy')}<span>Paste the text instead</span></button>
          ${u.paste ? `<form class="paste-form" id="paste-form" data-form="imp-paste" novalidate>
            <label class="field" for="syl-text">Your syllabus text</label>
            <textarea id="syl-text" name="syllabus-text" autocomplete="off" rows="6" placeholder="For example: Essay due 12 December (20%)…"${u.empty ? ' aria-invalid="true" aria-describedby="syl-empty"' : ''}>${U.esc(u.text || '')}</textarea>
            ${u.empty ? '<p class="form-error" id="syl-empty">Paste the text first, or try the sample text.</p>' : ''}
            <button class="btn primary big" type="submit">Find deadlines</button>
            <p class="center"><button class="linkbtn quiet" type="button" data-action="imp-sample-text">Use the sample text</button></p>
          </form>` : ''}</li>
        <li><button class="row-btn" data-action="imp-photo">${U.icon('camera')}<span>Take a photo of a printed page</span></button></li>
      </ul>
      <p class="private-note">${U.icon('lock')}<span>Your file is read on this device. It isn’t uploaded or used to train AI.</span></p>
      ${imp().done ? `<p style="margin-top:1rem"><a href="#/deadlines" data-action="imp-cancel">Back to your deadlines</a></p>` : ''}`;
  }

  function loadingView() {
    const u = U.ui.imp;
    return `<div class="head"><h1>Reading ${U.esc(u.name)}…</h1></div>
      <div class="loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span><span>${u.photo ? 'Looking for dates in the photo…' : 'Finding dates, times and weights…'}</span></div>`;
  }

  function errorView() {
    return `<div class="head"><h1>I can’t read this photo</h1>
        <p class="lede">${U.esc(SYL().photoError.replace(/^I can’t read this photo: /, '').replace(/^./, (c) => c.toUpperCase()))}</p></div>
      <div class="import-actions">
        <button class="btn primary big" data-action="imp-paste-open">${U.icon('copy')}Paste the text instead</button>
        <button class="btn big" data-action="imp-upload">Upload the file</button>
        <input type="file" id="syl-file" name="syllabus" accept=".pdf,.doc,.docx,.txt,image/*" hidden>
      </div>
      ${U.feedbackRow('import-photo', 'Import: could not read the photo')}`;
  }

  function reviewView() {
    const all = items(), live = all.filter((i) => i.status !== 'rejected');
    const pending = live.filter((i) => i.status !== 'accepted');
    const ask = live.find(askOpen);
    const hint = U.ui.impTried && ask ? `<p class="hint" id="imp-hint" role="status">${U.icon('alert')}<span>Answer the question about the ${U.esc(ask.title.toLowerCase())} first.</span></p>` : '';
    // One press adds them: the button ticks any still unticked and adds all of them (with Undo)
    // Redesign (Task 7, P2 and P9 pressed Add all first): while the AI's question is open, the button says so
    const label = !live.length ? '' : ask ? `${U.icon('alert')}Answer 1 question first`
      : `Add ${pending.length && live.length > 1 ? 'all ' : ''}${live.length} deadline${live.length === 1 ? '' : 's'}`;
    return `<div class="head">
        <p class="course">From ${U.esc(imp().from)}</p>
        <h1>I found ${all.length} deadlines</h1>
        <p class="ai-line">${U.aiTag('AI suggestion.')} Check each one against the line it came from.</p>
      </div>
      <ol class="dl-list" aria-label="Deadlines found">${all.map(itemRow).join('')}</ol>
      ${U.feedbackRow('import-review', 'Import: the deadlines found')}
      <div class="flow-foot above-tabs">${hint}
        ${label ? `<button class="btn primary big" data-action="${pending.length ? 'imp-accept-rest' : 'imp-add'}"${hint ? ' aria-describedby="imp-hint"' : ''}>${label}</button>`
          : `<button class="btn big" data-action="imp-restart">Start again</button>`}
      </div>`;
  }

  function doneView() {
    const list = [...imp().done].sort(byDate);
    const rows = list.map((it) => `<li class="dl-item">${dateCol(it)}
      <div class="step-body"><span class="title">${U.esc(it.title)}<span class="visually-hidden">, ${U.esc(whenText(it))}</span></span>
        <span class="meta">${metaText(it)}</span>
        ${it.id === U.DATA.assignment.id || it.big ? `<a class="next-link" href="#/steps">${U.state.stepsApproved ? 'See its steps' : 'Break it into steps'}${U.icon('arrow')}</a>` : ''}</div></li>`).join('');
    return `<div class="head">
        <p class="course">${list.length} deadline${list.length === 1 ? '' : 's'}${imp().from !== 'quick add' ? ' · from ' + U.esc(imp().from) : ''}</p>
        <h1>Deadlines</h1>
      </div>
      <ol class="dl-list done" aria-label="Your deadlines">${rows}</ol>
      <ul class="actions-list" style="margin-top:1rem">
        <li><button class="row-btn" data-action="imp-restart">${U.icon('plus')}<span>Import another syllabus</span></button></li>
      </ul>
      ${U.state.availSet ? '' : `<div class="flow-foot above-tabs"><a class="btn primary big" href="#/availability">Next: add your classes and work</a></div>`}`;
  }

  function render() {
    const u = U.ui.imp || {};
    if (u.loading) return loadingView();
    if (u.error) return errorView();
    if (u.again || !imp().from) return startView();
    if (imp().done && !imp().reviewing) return doneView();
    return reviewView();
  }
  U.screens.deadlines = { title: 'Deadlines', render };

  /* ---------- Item sheet: source, edit, reject ---------- */
  function itemSheet() {
    const it = items().find((i) => i.id === U.ui.impId);
    if (!it) return '';
    const e = U.ui.impEdit;
    const head = `<div class="sheet-head"><p class="muted small">Deadline · ${U.aiTag()}</p>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <h2 id="imp-h">${U.esc(it.title)}</h2>
      <p class="muted" style="margin-top:.375rem">${U.esc(it.course)} · ${U.esc(whenText(it))} · ${it.weight} of grade</p>
      <blockquote class="source"><p>“${U.esc(it.source)}”</p><footer>${U.esc(imp().from)}, ${it.page}</footer></blockquote>`;
    if (e) {
      return head + `<form class="edit-form" data-form="imp-edit" novalidate>
        <label class="field" for="imp-title">Name</label>
        <input type="text" id="imp-title" name="deadline-name" autocomplete="off" value="${U.esc(e.title)}"${e.err ? ' aria-invalid="true" aria-describedby="imp-title-err"' : ''}>
        ${e.err ? '<p class="form-error" id="imp-title-err">Give the deadline a name.</p>' : ''}
        <div class="two">
          <div><label class="field" for="imp-date">Day</label>
            <select id="imp-date" name="deadline-day">${dayOptions(e.date)}</select></div>
          <div><label class="field" for="imp-time">Time</label>
            <select id="imp-time" name="deadline-time">${timeOptions(e.time)}</select></div>
        </div>
        <div class="btn-row" style="margin-top:1.25rem"><button class="btn" type="button" data-action="imp-edit-cancel">Cancel</button><button class="btn primary" type="submit">Save</button></div>
      </form>`;
    }
    return head + `<ul class="actions-list">
        <li><button class="row-btn" data-action="imp-edit" data-id="${it.id}">${U.icon('edit')}<span>Edit name or date</span></button></li>
        <li><button class="row-btn danger" data-action="imp-reject" data-id="${it.id}">${U.icon('x')}<span>Not a deadline: don’t add it</span></button></li>
      </ul>
      ${U.feedbackRow('imp-' + it.id, 'Import: ' + it.title)}
      ${askOpen(it) ? `<button class="btn primary big" data-action="close-sheet">Answer the question</button>`
        : it.status === 'accepted' ? `<button class="btn primary big" data-action="close-sheet">Done</button>`
        : `<button class="btn primary big" data-action="imp-accept" data-id="${it.id}">Accept this deadline</button>`}`;
  }

  /* ---------- Actions ---------- */
  const save = (msg, undoable = true) => { U.save(); U.render(); if (msg) U.toast(msg, undoable); };

  function read(name, photo) {
    U.ui.imp = { loading: true, name, photo };
    U.log('import-start', photo ? 'photo' : name);
    U.render(true);
    setTimeout(() => {
      if (photo) { U.ui.imp = { error: true }; U.log('import-error', 'photo'); }
      else {
        U.ui.imp = {};
        U.state.imp = { from: name, items: {}, done: imp().done || null, reviewing: true };
        U.log('import-found', String(SYL().items.length));
      }
      U.save(); U.render(true);
    }, LOAD_MS);
  }
  U.actions['imp-upload'] = () => document.getElementById('syl-file').click();
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'syl-file' || !e.target.files.length) return;
    const f = e.target.files[0];
    read(f.name, /^image\//.test(f.type));
  });
  U.actions['imp-sample'] = () => read(SYL().file, false);
  U.actions['imp-photo'] = () => read('your photo', true);
  U.actions['imp-paste-toggle'] = () => {
    const u = (U.ui.imp = U.ui.imp || {});
    u.paste = !u.paste; u.empty = false;
    U.render();
    if (u.paste) document.getElementById('syl-text').focus();
  };
  U.actions['imp-paste-open'] = () => { U.ui.imp = { paste: true, again: !!imp().from }; U.render(true); document.getElementById('syl-text').focus(); };
  U.actions['imp-sample-text'] = () => {
    const t = document.getElementById('syl-text');
    t.value = SYL().pasted; U.ui.imp.text = t.value; U.ui.imp.empty = false;
    U.render(); document.getElementById('syl-text').focus();
  };
  document.addEventListener('input', (e) => { if (e.target.id === 'syl-text' && U.ui.imp) U.ui.imp.text = e.target.value; });
  document.addEventListener('submit', (e) => {
    const f = e.target.dataset.form;
    if (f === 'imp-paste') {
      e.preventDefault();
      const v = document.getElementById('syl-text').value.trim();
      if (!v) { U.ui.imp.empty = true; U.render(); document.getElementById('syl-text').focus(); return; }
      read('your pasted text', false);
    }
    if (f === 'imp-edit') {
      e.preventDefault();
      const title = document.getElementById('imp-title').value.trim();
      const date = document.getElementById('imp-date').value.trim(), time = document.getElementById('imp-time').value.trim();
      if (!title) { U.ui.impEdit = { title, date, time, err: true }; U.renderSheet(); document.getElementById('imp-title').focus(); return; }
      U.snapshot('deadline edited');
      patch(U.ui.impId, { title, date: date || null, time, status: 'accepted', notSure: !date && imp().items[U.ui.impId]?.notSure });
      U.log('import-edit', U.ui.impId);
      U.ui.impEdit = null; U.closeSheet(); save('Saved and accepted.');
    }
  });
  U.actions['imp-open'] = (el) => { U.ui.impId = el.dataset.id; U.ui.impEdit = null; U.openSheet(itemSheet, 'imp-h'); };
  U.actions['imp-edit'] = () => {
    const it = items().find((i) => i.id === U.ui.impId);
    U.ui.impEdit = { title: it.title, date: it.date, time: it.time };
    U.renderSheet(); document.getElementById('imp-title').focus();
  };
  U.actions['imp-edit-cancel'] = () => { U.ui.impEdit = null; U.renderSheet(); };
  U.actions['imp-toggle'] = (el) => {
    const on = itemOf(SYL().items.find((d) => d.id === el.dataset.id)).status !== 'accepted';
    U.snapshot(on ? 'deadline accepted' : 'deadline not accepted');
    patch(el.dataset.id, { status: on ? 'accepted' : 'suggested' });
    U.log(on ? 'import-accept' : 'import-unaccept', el.dataset.id);
    save(null); U.announce(on ? 'Accepted.' : 'No longer accepted.');
  };
  U.actions['imp-accept'] = (el) => {
    U.snapshot('deadline accepted');
    patch(el.dataset.id, { status: 'accepted' });
    U.closeSheet(); save(null); U.announce('Accepted.');
  };
  U.actions['imp-reject'] = (el) => {
    U.snapshot('deadline not added');
    patch(el.dataset.id, { status: 'rejected' });
    U.log('import-reject', el.dataset.id);
    U.closeSheet(); save('Not added.');
  };
  U.actions['imp-restore'] = (el) => { U.snapshot('deadline put back'); patch(el.dataset.id, { status: 'suggested' }); save(null); U.announce('Put back.'); };
  U.actions['imp-pick'] = (el) => {
    const it = SYL().items.find((d) => d.id === el.dataset.id), o = it.unsure.options[Number(el.dataset.value)];
    U.snapshot('quiz day picked');
    patch(it.id, { date: o.date, time: o.time, notSure: false, status: 'accepted' });
    U.log('import-clarify', o.date);
    save(`Week 7 quiz set to ${o.date}.`);
  };
  U.actions['imp-notsure'] = (el) => {
    U.snapshot('quiz day left open');
    patch(el.dataset.id, { notSure: true, status: 'accepted' });
    U.log('import-clarify', 'not sure');
    save('Added without a day. I’ll ask again closer to week 7.');
  };
  U.actions['imp-accept-rest'] = () => {
    const ask = items().find((i) => i.status !== 'rejected' && askOpen(i));
    if (ask) {
      U.ui.impTried = true; U.log('import-accept-blocked');
      U.render();
      const b = document.querySelector(`#ask-${ask.id} .choice`);
      if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
      return;
    }
    U.snapshot('deadlines added');
    items().forEach((i) => { if (i.status !== 'rejected') patch(i.id, { status: 'accepted' }); });
    U.ui.impTried = false; U.log('import-accept-rest');
    addAccepted();
  };
  U.actions['imp-add'] = () => { U.snapshot('deadlines added'); addAccepted(); };
  function addAccepted() {
    const add = items().filter((i) => i.status === 'accepted');
    const kept = (imp().done || []).filter((d) => !add.some((a) => a.id === d.id));
    imp().done = [...kept, ...add];
    imp().reviewing = false;
    U.log('import-added', String(add.length));
    U.ui.imp = {};
    U.save(); U.render(true);
    U.toast(`${add.length} deadline${add.length === 1 ? '' : 's'} added.`, true);
  }
  U.actions['imp-restart'] = () => { U.ui.imp = { again: true }; U.render(true); };
  U.actions['imp-cancel'] = () => { U.ui.imp = {}; U.render(true); };
})();
