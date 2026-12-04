/* Screen 3: Availability & preferences. Classes, work hours, study block length and the best times to study.
   No AI here: it is the structured input the AI plans around (FR3), and the plan says which choice it used (FR9).
   The week is drawn as seven columns of time, busy hours hatched, so the free time is visible at a glance.
   Changes apply at once and can be undone; the footer takes you back to where you came from. */
U.ui = U.ui || {};

(() => {
  const DOWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const TIMES = { morning: ['Morning', '8\u00a0am–12\u00a0pm'], afternoon: ['Afternoon', '12–5\u00a0pm'], evening: ['Evening', '5–11\u00a0pm'] };
  const BLOCKS = [25, 45, 60, 90];
  const TOP = 480, SPAN = 900;   // the week strip shows 8:00 am to 11:00 pm
  const KIND = { classes: ['class', 'Classes'], work: ['work hours', 'Work'] };
  // UI review: outside onboarding the button just finishes editing (the header arrow already goes back)

  const av = () => U.state.avail;
  const daysText = (days) => DOWS.filter((d) => days.includes(d)).join(', ');

  function strip() {
    const times = U.state.prefs.times || [];
    const cols = U.DATA.week.days.map((d) => {
      const busy = [...av().classes, ...av().work].filter((e) => e.days.includes(d.dow));
      const win = times.map((t) => { const [a, b] = { morning: [480, 720], afternoon: [720, 1020], evening: [1020, 1380] }[t];
        return `<i class="win" style="top:${(100 * (a - TOP) / SPAN).toFixed(1)}%;height:${(100 * (b - a) / SPAN).toFixed(1)}%"></i>`; }).join('');
      const segs = busy.map((e) => `<i class="busy-seg" style="top:${(100 * (Math.max(e.from, TOP) - TOP) / SPAN).toFixed(1)}%;height:${(100 * (Math.min(e.to, TOP + SPAN) - Math.max(e.from, TOP)) / SPAN).toFixed(1)}%"></i>`).join('');
      return `<div class="col${d.today ? ' today' : ''}${d.due ? ' due' : ''}"><div class="track">${win}${segs}</div><span>${d.due ? U.icon('flag') : ''}${d.dow.slice(0, 2)}</span></div>`;
    }).join('');
    return `<figure class="week-strip">
      <p class="total-line"><strong>About ${U.freeHours()} h free</strong><span>to study before ${U.esc(U.DATA.assignment.dueShort)}</span></p>
      <div class="cols" aria-hidden="true">${cols}</div>
      <figcaption class="legend"><span><i class="key busy-seg"></i>Classes and work</span><span><i class="key win"></i>Your study times</span><span class="due-key">${U.icon('flag')}Due</span></figcaption>
    </figure>`;
  }

  function entryRows(kind) {
    const list = av()[kind];
    return `<ul class="entries">${list.map((e) => `<li><button class="row-btn entry" data-action="av-open" data-id="${e.id}" data-value="${kind}" aria-haspopup="dialog">
        <span class="entry-text"><span class="title">${U.esc(e.label)}</span><span class="meta num">${daysText(e.days)} · ${U.fmtRange(e.from, e.to)}</span></span>${U.icon('edit')}</button></li>`).join('')}
      <li><button class="row-btn add" data-action="av-open" data-value="${kind}" aria-haspopup="dialog">${U.icon('plus')}<span>Add ${KIND[kind][0]}</span></button></li></ul>`;
  }

  function render(st) {
    const from = U.prevRoute;
    const onboarding = from === 'deadlines' || !from || from === 'welcome';
    const times = st.prefs.times || [];
    return `<div class="head">
        <h1>Your week</h1>
        <p class="lede">I plan study time around your classes and work. Change them any time.</p>
      </div>
      ${strip()}
      <section class="av-sec" aria-labelledby="cl-h"><h2 id="cl-h">Classes</h2>${entryRows('classes')}</section>
      <section class="av-sec" aria-labelledby="wk-h"><h2 id="wk-h">Work</h2>${entryRows('work')}</section>
      <section class="av-sec" aria-labelledby="pr-h"><h2 id="pr-h">How you like to study</h2>
        <fieldset class="seg">
          <legend class="field">Study block length</legend>
          <div class="seg-opts">${BLOCKS.map((b) => `<label class="seg-opt"><input type="radio" name="block-length" value="${b}"${st.prefs.blockMin === b ? ' checked' : ''}><span>${b} min</span></label>`).join('')}</div>
          <p class="small muted" style="margin-top:.5rem">Longer steps are split into blocks this long, with 10‑minute breaks.</p>
        </fieldset>
        <fieldset class="seg">
          <legend class="field">Best times to study</legend>
          <div class="chips">${Object.entries(TIMES).map(([k, [l, h]]) => `<label class="chip"><input type="checkbox" name="study-times" value="${k}"${times.includes(k) ? ' checked' : ''}${U.ui.avTimesErr ? ' aria-describedby="times-err"' : ''}><span>${l}<small>${h}</small></span></label>`).join('')}</div>
          ${U.ui.avTimesErr ? '<p class="form-error" id="times-err">Keep at least one time to study.</p>' : ''}
        </fieldset>
      </section>
      <div class="flow-foot">
        <button class="btn primary big" data-action="av-done">${onboarding ? 'Next: break the lab report into steps' : 'Done'}</button>
      </div>`;
  }
  function top() {
    const from = U.prevRoute && U.prevRoute !== 'availability' && U.prevRoute !== 'welcome' ? U.prevRoute : 'plan';
    const label = { plan: 'Plan', settings: 'Settings', today: 'Today', steps: 'Steps', deadlines: 'Deadlines' }[from] || 'Back';
    return U.topBack(from, label);
  }
  U.screens.availability = { title: 'Your week', render, top, flow: true };

  /* ---------- Entry sheet: add or edit a class or work hours ---------- */
  const timeOptions = (sel) => {
    let out = '';
    for (let m = 360; m <= 1410; m += 30) out += `<option value="${m}"${m === sel ? ' selected' : ''}>${U.fmtClock(m)}</option>`;
    return out;
  };
  function entrySheet() {
    const u = U.ui.av, e = u.draft, kind = u.kind;
    const what = KIND[kind][0];
    return `<div class="sheet-head"><h2 id="av-h">${u.id ? 'Edit' : 'Add'} ${what}</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <form data-form="av-entry" novalidate style="margin-top:1rem">
        <label class="field" for="av-name">Name</label>
        <input type="text" id="av-name" name="entry-name" autocomplete="off" value="${U.esc(e.label)}" placeholder="${kind === 'work' ? 'For example: Café shift…' : 'For example: Chemistry…'}"${u.err === 'name' ? ' aria-invalid="true" aria-describedby="av-err"' : ''}>
        <fieldset class="seg" style="margin-top:1rem"><legend class="field">Days</legend>
          <div class="chips days">${DOWS.map((d) => `<label class="chip"><input type="checkbox" name="days" value="${d}"${e.days.includes(d) ? ' checked' : ''}${u.err === 'days' ? ' aria-describedby="av-err"' : ''}><span>${d}</span></label>`).join('')}</div>
        </fieldset>
        <div class="two">
          <div><label class="field" for="av-from">From</label><select id="av-from" name="from"${u.err === 'time' ? ' aria-invalid="true" aria-describedby="av-err"' : ''}>${timeOptions(e.from)}</select></div>
          <div><label class="field" for="av-to">To</label><select id="av-to" name="to"${u.err === 'time' ? ' aria-invalid="true" aria-describedby="av-err"' : ''}>${timeOptions(e.to)}</select></div>
        </div>
        ${u.err ? `<p class="form-error" id="av-err" role="alert">${{ name: 'Give it a name.', days: 'Pick at least one day.', time: 'The end time must be after the start time.' }[u.err]}</p>` : ''}
        ${u.id ? `<ul class="actions-list" style="margin-top:1rem"><li><button class="row-btn danger" type="button" data-action="av-remove">${U.icon('trash')}<span>Remove</span></button></li></ul>` : ''}
        <button class="btn primary big" type="submit">Save</button>
      </form>`;
  }
  U.actions['av-open'] = (el) => {
    const kind = el.dataset.value, id = el.dataset.id;
    const e = id ? av()[kind].find((x) => x.id === id) : { label: '', days: [], from: kind === 'work' ? 1020 : 540, to: kind === 'work' ? 1260 : 720 };
    U.ui.av = { kind, id: id || null, draft: U.clone(e), err: null };
    U.openSheet(entrySheet, 'av-h');
  };
  document.addEventListener('submit', (ev) => {
    if (ev.target.dataset.form !== 'av-entry') return;
    ev.preventDefault();
    const f = ev.target, u = U.ui.av;
    const d = { ...u.draft, label: f.querySelector('#av-name').value.trim(), days: [...f.querySelectorAll('[name=days]:checked')].map((x) => x.value),
      from: Number(f.querySelector('#av-from').value), to: Number(f.querySelector('#av-to').value) };
    u.draft = d;
    u.err = !d.label ? 'name' : !d.days.length ? 'days' : d.to <= d.from ? 'time' : null;
    if (u.err) {
      U.renderSheet();
      const first = { name: '#av-name', days: '[name=days]', time: '#av-to' }[u.err];
      document.querySelector('#sheet-root ' + first).focus();
      return;
    }
    U.snapshot(u.id ? 'change to your week' : 'new entry in your week');
    const list = av()[u.kind];
    if (u.id) Object.assign(list.find((x) => x.id === u.id), d);
    else list.push({ ...d, id: u.kind.charAt(0) + Date.now() });
    U.log('avail-save', u.kind);
    U.closeSheet(); U.save(); U.render();
    U.toast(`${u.id ? 'Saved' : 'Added'}. About ${U.freeHours()} h free to study.`, true);
  });
  U.actions['av-remove'] = () => {
    const u = U.ui.av;
    U.snapshot('removed from your week');
    av()[u.kind] = av()[u.kind].filter((x) => x.id !== u.id);
    U.log('avail-remove', u.kind);
    U.closeSheet(); U.save(); U.render();
    U.toast(`Removed. About ${U.freeHours()} h free to study.`, true);
  };
  /* A re-render replaces the inputs: put focus back on the one that changed */
  const refocus = (t) => { const el = document.querySelector(`#main [name="${t.name}"][value="${t.value}"]`); if (el) el.focus(); };
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.name === 'block-length') {
      U.snapshot('block length changed');
      U.state.prefs.blockMin = Number(t.value);
      U.log('pref-block', t.value);
      U.save(); U.render(); refocus(t); U.announce(`Study blocks are now ${t.value} minutes.`);
    }
    if (t.name === 'study-times') {
      const picked = [...document.querySelectorAll('[name=study-times]:checked')].map((x) => x.value);
      if (!picked.length) { t.checked = true; U.ui.avTimesErr = true; U.render(); refocus(t); return; }
      U.snapshot('study times changed');
      U.ui.avTimesErr = false;
      U.state.prefs.times = picked;
      U.log('pref-times', picked.join(','));
      U.save(); U.render(); refocus(t); U.announce(`About ${U.freeHours()} hours free to study.`);
    }
  });
  U.actions['av-done'] = () => {
    U.state.availSet = true; U.save();
    const from = U.prevRoute;
    U.go(!from || from === 'deadlines' || from === 'welcome' ? 'steps' : from);
  };
})();
