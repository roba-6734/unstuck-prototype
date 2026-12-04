/* Screen 1: Welcome & privacy (sketch C7). No AI on this screen: consent and privacy come first.
   Continue privately (no account) or create an account (a mock form, FR1). Says plainly what is stored,
   and asks the student to agree that the AI can be wrong and that they check its suggestions.
   Redesign (Task 7, P11): "How it works" replaces the decorative bars, so first-time users know what the app does.
   Shown on the first visit to the bare address; a moderator can still open any screen directly. */
U.ui = U.ui || {};

(() => {
  const promises = [
    ['lock', 'Your deadlines and plan stay on this device.'],
    ['check', 'Never used to train AI.'],
    ['check', 'Never shared with your instructors.'],
    ['trash', 'Delete everything at any time, in Settings.'],
  ];

  /* "See an example" (P11: didn't understand what the app does): one big assignment splits into small steps,
     right here, before the student commits to anything. Uses the sample lab report's first three steps. */
  function example(play) {
    const steps = U.DATA.steps.slice(0, 3), total = steps.reduce((t, s) => t + s.min, 0);
    return `<span class="how-example${play ? ' play' : ''}" id="how-example" role="group" aria-label="Example">
      <span class="ex-task"><b>Lab report</b> · due Thu, 2000 words</span>
      <span class="ex-bar" aria-hidden="true">${steps.map((s, i) => `<i style="--i:${i};flex:${s.min}"></i>`).join('')}</span>
      <span class="ex-steps">${steps.map((s, i) => `<span class="ex-step" style="--i:${i}"><span>${U.esc(s.title)}</span><span class="num">${U.fmtMin(s.min)}</span></span>`).join('')}</span>
      <span class="small muted ex-note">The first 3 of 6 steps. You check and change them.</span></span>`;
  }

  function render(st) {
    const w = U.ui.welcome || {};
    // Motion plays once per visit (not on every re-render), and never for people who ask for reduced motion (CSS)
    const play = !U.ui.welcomePlayed; U.ui.welcomePlayed = true;
    const ex = U.ui.example, exPlay = ex === 'opening'; if (exPlay) U.ui.example = 'open';
    return `<div class="welcome">
      <p class="wordmark" translate="no">${U.mark(play ? 'play' : '')}Unstuck</p>
      <h1>Big assignment? Find your first step.</h1>
      <p class="lede">Small steps that fit your week. I won’t write the work for you.</p>
      <section class="how${play ? ' play' : ''}" aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        <ol>
          <li style="--i:0"><span class="n" aria-hidden="true">1</span><span>Add your deadlines</span></li>
          <li style="--i:1"><span class="n" aria-hidden="true">2</span><span>Break assignments into small steps
            <button type="button" class="linkbtn example-toggle" data-action="welcome-example" aria-expanded="${!!ex}" aria-controls="how-example">${ex ? 'Hide the example' : 'See an example'}</button>
            ${ex ? example(exPlay) : ''}</span></li>
          <li style="--i:2"><span class="n" aria-hidden="true">3</span><span>Build a plan around your week</span></li>
        </ol>
      </section>

      <section class="private" aria-labelledby="private-h">
        ${U.icon('shield')}
        <div><h2 id="private-h">Private by default.</h2>
          <p>Your plan stays on your device and is never used to train AI.</p>
          <button type="button" class="linkbtn" data-action="welcome-privacy" aria-haspopup="dialog">Learn about your privacy</button></div>
      </section>

      <form class="consent" data-form="welcome" novalidate>
        <label class="check">
          <input type="checkbox" id="consent" name="consent"${st.consent ? ' checked' : ''}${w.err ? ' aria-invalid="true" aria-describedby="consent-err"' : ''}>
          <span class="check-box" aria-hidden="true">${U.icon('check')}</span>
          <span>I understand the AI can be wrong, and I’ll check its suggestions.</span>
        </label>
        <div class="flow-foot">
          ${w.err ? `<p class="hint" id="consent-err" role="status">${U.icon('alert')}<span>Tick the box above to continue.</span></p>` : ''}
          <button class="btn primary big" type="submit">Continue privately</button>
          <p class="small muted center" style="margin-top:.375rem">No account needed</p>
          <button class="btn big" type="button" data-action="welcome-account" aria-haspopup="dialog" style="margin-top:.5rem">Create an account</button>
        </div>
      </form>
    </div>`;
  }
  U.screens.welcome = { title: 'Welcome', render, top: () => '', flow: true };

  function enter(how) {
    U.state.welcomed = true; U.state.consent = true; U.state.account = how;
    U.log('welcome', how);
    U.ui.welcome = {};
    U.save(); U.go('deadlines');
  }
  function consented() {
    const c = document.getElementById('consent');
    if (c && c.checked) return true;
    U.ui.welcome = { err: true }; U.render();
    const box = document.getElementById('consent');
    box.closest('.check').scrollIntoView({ block: 'center' }); box.focus({ preventScroll: true });
    return false;
  }
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'consent') return;
    U.state.consent = e.target.checked;
    if (e.target.checked && U.ui.welcome && U.ui.welcome.err) { U.ui.welcome = {}; U.render(); }
    U.save();
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.dataset.form;
    if (f === 'welcome') { e.preventDefault(); if (consented()) enter('private'); }
    if (f === 'account') {
      e.preventDefault();
      const name = document.getElementById('acc-name').value.trim(), email = document.getElementById('acc-email').value.trim();
      const err = !name ? 'name' : !/^\S+@\S+\.\S+$/.test(email) ? 'email' : null;
      U.ui.account = { name, email, err };
      if (err) { U.renderSheet(); document.getElementById('acc-' + err).focus(); return; }
      U.closeSheet();
      enter('account');
      U.toast('Account created. This is a mock: your data still stays on this device.');
    }
  });

  /* Mock account form (FR1). Nothing is sent anywhere. */
  function accountSheet() {
    const a = U.ui.account || {};
    const errAttr = (k) => (a.err === k ? ` aria-invalid="true" aria-describedby="acc-${k}-err"` : '');
    return `<div class="sheet-head"><h2 id="acc-h">Create an account</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <p class="muted" style="margin-top:.25rem">In the full app, an account lets you open your deadlines and plan on any of your devices. In this prototype it’s a mock: nothing leaves this device.</p>
      <form data-form="account" novalidate style="margin-top:1rem">
        <label class="field" for="acc-name">Your first name</label>
        <input type="text" id="acc-name" name="given-name" autocomplete="given-name" value="${U.esc(a.name || '')}"${errAttr('name')}>
        ${a.err === 'name' ? '<p class="form-error" id="acc-name-err">Add your first name.</p>' : ''}
        <label class="field" for="acc-email" style="margin-top:1rem">Email</label>
        <input type="email" id="acc-email" name="email" autocomplete="email" inputmode="email" spellcheck="false" value="${U.esc(a.email || '')}" placeholder="name@example.com…"${errAttr('email')}>
        ${a.err === 'email' ? '<p class="form-error" id="acc-email-err">Check the email address, for example name@example.com.</p>' : ''}
        <button class="btn primary big" type="submit">Create account</button>
      </form>`;
  }
  U.actions['welcome-example'] = () => {
    U.ui.example = U.ui.example ? null : 'opening';
    if (U.ui.example) U.log('welcome-example', '');
    U.render();
  };
  /* The full privacy promises, one tap from Welcome (the short block shows only the first two) */
  function privacySheet() {
    return `<div class="sheet-head"><h2 id="priv-h">Your privacy</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <ul class="stored-list">${promises.map(([i, t]) => `<li>${U.icon(i)}<span>${t}</span></li>`).join('')}</ul>
      <div class="btn-row" style="margin-top:1rem"><button class="btn" data-action="close-sheet">Got it</button></div>`;
  }
  U.actions['welcome-privacy'] = () => { U.log('welcome-privacy', ''); U.openSheet(privacySheet, 'priv-h'); };
  U.actions['welcome-account'] = () => {
    if (!consented()) return;
    U.ui.account = {};
    U.openSheet(accountSheet, 'acc-h');
  };
})();
