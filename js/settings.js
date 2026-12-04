/* Screen 7: Settings (with your data). What is stored and where, text size, your week, the AI's limits,
   your reports, and "Delete everything" (FR10), which asks first and cannot be undone.
   A closed section at the end gives the test moderator the G1 timing (opening the app to pressing Start). */
U.ui = U.ui || {};

(() => {
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  function stored(st) {
    const deadlines = st.imp.done ? st.imp.done.length : 0;
    const steps = U.activeSteps().length;
    const planned = Object.values(st.blocks).filter((b) => b.status === 'accepted').length;
    const rows = [
      ['inbox', 'Deadlines', deadlines ? `${plural(deadlines, 'deadline')} from ${st.imp.from}` : 'None imported yet'],
      ['list', 'Steps', `${plural(steps, 'step')} for the lab report`],
      ['calendar', 'Plan', planned ? `${plural(planned, 'accepted block')}` : 'Not approved yet'],
      ['clock', 'Your week', `${plural(st.avail.classes.length, 'class', 'classes')}, ${plural(st.avail.work.length, 'work shift')}`],
      ['flag', 'Reports and feedback', `${plural(st.reports.length, 'report')}, ${plural(Object.values(st.feedback).filter(Boolean).length, 'rating')}`],
    ];
    return `<ul class="stored-list">${rows.map(([i, t, d]) => `<li>${U.icon(i)}<span><b>${t}</b><span class="meta">${U.esc(d)}</span></span></li>`).join('')}</ul>`;
  }

  function g1(st) {
    const open = st.events.find((e) => e.type === 'open'), start = st.events.find((e) => e.type === 'start');
    const secs = open && start ? Math.round((start.t - open.t) / 1000) : null;
    return `<details class="moderator" data-key="mod"${U.ui.setOpen && U.ui.setOpen.mod ? ' open' : ''}><summary class="linkbtn quiet">For the test moderator</summary>
      <p class="small" style="margin-top:.25rem">Time from opening the app to the first Start (goal G1): <b class="num">${secs == null ? 'not yet' : secs + ' s'}</b>.
        ${plural(st.events.length, 'event')} logged on this device.</p>
      <button class="btn sm" data-action="copy-log" style="margin-top:.5rem">${U.icon('copy')}Copy the event log</button>
    </details>`;
  }

  function render(st) {
    const acc = st.account === 'account' ? 'Mock account (prototype). Using your plan on other devices is planned for the full app.' : 'No account: private mode';
    const fold = (key, title, sub, body) => `<details class="set-sec fold" data-key="${key}"${U.ui.setOpen && U.ui.setOpen[key] ? ' open' : ''}>
        <summary><span><span class="fold-h">${title}</span><span class="meta">${sub}</span></span>${U.icon('chevron')}</summary>${body}</details>`;
    return `<div class="head">
        <h1>Settings</h1>
        <p class="lede">Your data stays on this device. It is never used to train AI or shared with your instructors.</p>
      </div>
      <section class="set-sec" aria-labelledby="pref-h"><h2 id="pref-h">Preferences</h2>
        <fieldset class="seg"><legend class="field">Text size</legend>
          <div class="seg-opts two-opts">${[['normal', 'Normal'], ['large', 'Large']].map(([v, l]) => `<label class="seg-opt"><input type="radio" name="text-size" value="${v}"${st.prefs.text === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="seg" style="margin-top:1rem"><legend class="field">Theme</legend>
          <div class="seg-opts three-opts">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Same as phone']].map(([v, l]) => `<label class="seg-opt"><input type="radio" name="theme" value="${v}"${(st.prefs.theme || 'light') === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
        </fieldset>
        <ul class="actions-list" style="margin-top:1rem">
          <li><a class="row-btn" href="#/availability">${U.icon('clock')}<span class="entry-text"><span>Your week and study blocks</span><span class="meta">${st.prefs.blockMin}-minute blocks · ${U.esc((st.prefs.times || []).join(' and '))} study</span></span></a></li>
        </ul>
      </section>
      ${fold('data', 'Your data', 'What is stored on this device', `${stored(st)}
        <p class="small muted" style="margin-top:.5rem">${U.icon('lock', 'inline')} ${acc}</p>`)}
      ${fold('ai', 'How the AI works', 'What it does and doesn’t do', `<ul class="ai-facts">
          <li>Every AI suggestion is labelled and waits for your OK.</li>
          <li>It can be wrong. Check dates and times against your syllabus.</li>
          <li>It won’t write work for you to hand in. It helps you start.</li>
        </ul>`)}
      <section class="set-sec tight" aria-label="Feedback">
        <ul class="actions-list">
          <li><button class="row-btn" data-action="report" data-label="Unstuck in general" aria-haspopup="dialog">${U.icon('flag')}<span>Report a problem</span></button></li>
        </ul>
        ${st.reports.length ? `<details class="reports" data-key="rep"${U.ui.setOpen && U.ui.setOpen.rep ? ' open' : ''}><summary class="linkbtn quiet">Your reports (${st.reports.length})</summary>
          <ul>${st.reports.map((r) => `<li><b>${U.esc(r.about || 'General')}</b><span>${U.esc(r.text || 'No note')}</span></li>`).join('')}</ul></details>` : ''}
      </section>
      <section class="set-sec danger-zone" aria-labelledby="del-h"><h2 id="del-h">Delete everything</h2>
        <p style="margin-top:.375rem">Removes your deadlines, steps, plan, week, reports and settings from this device.</p>
        <button class="btn danger big" data-action="delete-all" aria-haspopup="dialog">${U.icon('trash')}Delete everything</button>
      </section>
      ${g1(st)}`;
  }
  U.screens.settings = { title: 'Settings', render };
  /* Keep open sections open when the screen re-renders */
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.tagName !== 'DETAILS' || !d.closest('#main') || !d.dataset.key) return;
    U.ui.setOpen = { ...(U.ui.setOpen || {}), [d.dataset.key]: d.open };
  }, true);

  /* Theme (Task 7, P7 and P8 asked for dark mode) */
  document.addEventListener('change', (e) => {
    if (e.target.name !== 'theme') return;
    U.state.prefs.theme = e.target.value;
    U.log('theme', e.target.value);
    U.applyPrefs(); U.save(); U.render();
    const el = document.querySelector(`[name="theme"][value="${e.target.value}"]`); if (el) el.focus();
    U.announce(e.target.value === 'dark' ? 'Dark theme on.' : e.target.value === 'light' ? 'Light theme on.' : 'Theme follows your phone.');
  });
  document.addEventListener('change', (e) => {
    if (e.target.name !== 'text-size') return;
    U.state.prefs.text = e.target.value;
    U.applyPrefs(); U.save(); U.render();
    const el = document.querySelector(`[name="text-size"][value="${e.target.value}"]`); if (el) el.focus();
    U.announce(e.target.value === 'large' ? 'Large text on.' : 'Normal text size.');
  });

  /* Delete everything: confirm first, say exactly what goes, no undo */
  U.actions['delete-all'] = () => {
    U.openSheet(() => `<div class="sheet-head"><h2 id="del-sheet-h">Delete everything?</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <p style="margin-top:.5rem">This deletes your deadlines, steps, plan, week, reports and settings from this device.</p>
      <p class="warn">${U.icon('alert')}<span>You can’t undo this.</span></p>
      <button class="btn danger solid big" data-action="delete-confirm">Delete everything</button>
      <button class="btn big" data-action="close-sheet" style="margin-top:.625rem">Cancel</button>`, 'del-sheet-h');
  };
  U.actions['delete-confirm'] = () => {
    U.closeSheet(true);
    U.reset();   // replaces everything stored with a fresh, empty start
    U.ui = {};
    U.go('welcome');
    setTimeout(() => U.toast('Everything is deleted from this device.'), 60);
  };
  U.actions['copy-log'] = () => {
    const t = JSON.stringify(U.state.events, null, 1);
    const ok = () => U.toast('Event log copied.');
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => U.toast('Copy failed. Open the browser console and run copy(U.state.events).'));
    else U.toast('Copy failed. Open the browser console and run copy(U.state.events).');
  };
})();
