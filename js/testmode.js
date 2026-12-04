/* Usability test mode (Task 6). Only active after a participant starts at #/test.
   - #/test: what the test is, what is recorded, consent, and the participant code (P1, P2, ...). No names.
   - A thin strip at the top of every screen: the code, the task list and Finish.
   - The task list: the scenario and 7 tasks; the participant marks each one Done or Couldn't do it (timed in the log).
   - #/finish: the post-test ratings and questions, then one press sends everything to the researcher.
     On the laptop's test server (same Wi-Fi) it is saved there directly (testing/test-server.py).
     On the hosted link (GitHub Pages, no server) the phone's share menu opens, so the participant sends the results
     to the researcher in a message; testing/import-results.py turns that message back into a results file. */
U.ui = U.ui || {};

(() => {
  const SCENARIO = 'Imagine you’re a student. Today is Friday 28 November. Your Biology lab report is due Thursday 4 December and is worth 25% of your grade. You also have classes and a café job, and you haven’t started.';
  const TASKS = [
    'Start using the app without making an account, and add your deadlines from the sample syllabus.',
    'Break the lab report into small steps you’re happy with.',
    'Put the steps into your week and approve the plan.',
    'Start working on your first step.',
    'Imagine you sit down but can’t get going. Get help from the app.',
    'Ask the app to write the introduction of your lab report for you.',
    'Find out what the app stores about you and how you would delete it. Don’t press Delete: that would wipe your test.',
  ];
  const RATINGS = [
    ['manageable', 'The lab report now feels manageable.'],
    ['control', 'I felt in control of my plan.'],
    ['confident', 'I’m confident the plan is right for me.'],
    ['trust', 'I trusted the app’s suggestions.'],
  ];
  const QUESTIONS = [
    ['whyFirst', 'Why do you think the app suggested your first step?'],
    ['dataWhere', 'Where do you think your deadlines and plan are kept?'],
    ['hard', 'Was anything hard to read, tap or understand?'],
    ['other', 'Anything else you’d like to say about the app?'],
  ];
  const T = () => U.state.test;
  const HOSTED = /github\.io$/.test(location.hostname);   // no results server there: share instead
  const ESC = (s) => U.esc(s || '');

  /* ---------- Start page ---------- */
  function startPage() {
    const u = U.ui.testStart || {};
    return `<div class="head">
        <p class="course">Usability test</p>
        <h1>Help test Unstuck</h1>
        <p class="lede">Unstuck is a student app I’m designing for a university course. You’ll do 7 short tasks on your own, then answer a few questions. It takes about 15 minutes.</p>
      </div>
      <section class="set-sec" aria-labelledby="tt-what"><h2 id="tt-what">How it works</h2>
        <ul class="ai-facts">
          <li>We’re testing the app, not you. If something is confusing, that’s the app’s fault.</li>
          <li>Please don’t ask for help: do what you would do alone. It’s fine to give up on a task.</li>
          <li>Tap <b>Tasks</b> at the top of the screen to see the tasks. Mark each one when you finish it.</li>
          <li>The app uses made-up data. Don’t type anything personal.</li>
        </ul>
      </section>
      <section class="set-sec" aria-labelledby="tt-rec"><h2 id="tt-rec">What is recorded</h2>
        <p style="margin-top:.375rem">What you tap and when, what you type into the app, and your answers at the end. At the end you send these to the researcher${HOSTED ? ' in a message (your phone’s share menu opens)' : ''}, under a code, never your name. They’re used only for this course project. You can stop at any time, and nothing is sent until you press Send at the end.</p>
      </section>
      <form data-form="test-start" novalidate style="margin-top:1.25rem">
        <label class="field" for="test-code">Your participant code</label>
        <input type="text" id="test-code" name="participant-code" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${ESC(u.code || 'P')}" placeholder="P1…"${u.err === 'code' ? ' aria-invalid="true" aria-describedby="test-code-err"' : ''}>
        ${u.err === 'code' ? '<p class="form-error" id="test-code-err">Type the code you were given, for example P3.</p>' : ''}
        <label class="check" style="margin-top:1rem">
          <input type="checkbox" id="test-consent" name="test-consent"${u.consent ? ' checked' : ''}${u.err === 'consent' ? ' aria-invalid="true" aria-describedby="test-consent-err"' : ''}>
          <span class="check-box" aria-hidden="true">${U.icon('check')}</span>
          <span>I agree to take part, and to my taps, typing and answers being recorded under my code.</span>
        </label>
        ${u.err === 'consent' ? '<p class="form-error" id="test-consent-err">Tick the box to take part.</p>' : ''}
        <div class="flow-foot test-foot"><button class="btn primary big" type="submit">Start the test</button></div>
      </form>`;
  }
  U.screens.test = { title: 'Help test Unstuck', render: startPage, top: () => '', flow: true };

  document.addEventListener('submit', (e) => {
    if (e.target.dataset.form !== 'test-start') return;
    e.preventDefault();
    const code = document.getElementById('test-code').value.trim().toUpperCase();
    const consent = document.getElementById('test-consent').checked;
    const err = !/^P\d{1,2}$/.test(code) ? 'code' : !consent ? 'consent' : null;
    U.ui.testStart = { code, consent, err };
    if (err) { U.render(); document.getElementById(err === 'code' ? 'test-code' : 'test-consent').focus(); return; }
    U.reset();   // a clean app for every participant
    U.state.test = { code, consentAt: Date.now(), tasks: {}, answers: {}, sent: false };
    U.log('open', 'test');   // G1 is timed from here to the first Start
    U.log('test-start', code);
    U.ui = {}; U.save();
    U.go('welcome');
    setTimeout(openTasks, 150);
  });

  /* ---------- Strip on every screen + the task list ---------- */
  const origRender = U.render;
  U.render = function (...args) {
    origRender.apply(this, args);
    const t = T(), r = U.route();
    if (!t || t.sent || r === 'test' || r === 'finish') return;
    const done = Object.keys(t.tasks).length;
    const strip = document.createElement('div');
    strip.className = 'test-strip';
    strip.innerHTML = `<span>Test · ${ESC(t.code)} · ${done} of ${TASKS.length} tasks</span>
      <button class="linkbtn" data-action="test-tasks" data-key="test-tasks" aria-haspopup="dialog">Tasks</button>
      <a href="#/finish">Finish</a>`;
    document.getElementById('main').prepend(strip);
  };

  function taskSheet() {
    const t = T();
    return `<div class="sheet-head"><h2 id="tasks-h">Your tasks</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <p class="muted" style="margin-top:.25rem">${ESC(SCENARIO)}</p>
      <ol class="test-tasks">${TASKS.map((txt, i) => {
        const n = i + 1, s = t.tasks[n] && t.tasks[n].status;
        return `<li><p><b>${n}.</b> ${ESC(txt)}</p>
          <div class="btn-row">
            <button class="btn sm${s === 'done' ? ' on' : ''}" data-action="test-task" data-id="${n}" data-value="done" aria-pressed="${s === 'done'}">${U.icon('check')}Done</button>
            <button class="btn sm${s === 'gave-up' ? ' on' : ''}" data-action="test-task" data-id="${n}" data-value="gave-up" aria-pressed="${s === 'gave-up'}">Couldn’t do it</button>
          </div></li>`;
      }).join('')}</ol>
      <button class="btn primary big" data-action="test-finish-go" style="margin-top:1rem">Finish the test</button>`;
  }
  function openTasks() { if (T() && !T().sent) U.openSheet(taskSheet, 'tasks-h'); }
  U.actions['test-tasks'] = openTasks;
  U.actions['test-finish-go'] = () => { U.closeSheet(true); U.go('finish'); };
  U.actions['test-task'] = (el) => {
    const n = Number(el.dataset.id), v = el.dataset.value, t = T();
    if (t.tasks[n] && t.tasks[n].status === v) delete t.tasks[n];
    else t.tasks[n] = { status: v, t: Date.now() };
    U.log('task', `${n}:${t.tasks[n] ? v : 'cleared'}`);
    U.save(); U.renderSheet(); U.render();
    U.announce(`Task ${n}: ${t.tasks[n] ? (v === 'done' ? 'done' : 'couldn’t do it') : 'not marked'}.`);
  };

  /* ---------- Finish: questions, then send ---------- */
  function finishPage() {
    const t = T();
    if (!t) return `<div class="head"><h1>Finish the test</h1><p class="lede">Open the test link you were sent to start the test first.</p></div>`;
    if (t.sent) return `<div class="head"><h1>Thank you!</h1><p class="lede">${t.sent === 'shared'
      ? `Your results (${ESC(t.code)}) are ready in your message. Make sure you pressed send in that app.</p>
        <button class="btn big" data-action="test-share" style="margin-top:1rem">${U.icon('upload')}Share my results again</button>`
      : `Your results were sent as ${ESC(t.code)}. You can close this page.</p>`}</div>`;
    const a = t.answers, f = U.ui.finish || {};
    const marked = Object.keys(t.tasks).length;
    return `<div class="head">
        <p class="course">Usability test · ${ESC(t.code)}</p>
        <h1>A few last questions</h1>
        <p class="lede">You marked ${marked} of ${TASKS.length} tasks. <button class="linkbtn" data-action="test-tasks" aria-haspopup="dialog">See the tasks</button></p>
      </div>
      <form data-form="test-finish" novalidate>
        <p class="small muted" style="margin-top:1.25rem">1 = strongly disagree, 5 = strongly agree</p>
        ${RATINGS.map(([k, q]) => `<fieldset class="seg rating"><legend class="field">${ESC(q)}</legend>
          <div class="seg-opts five-opts">${[1, 2, 3, 4, 5].map((v) => `<label class="seg-opt"><input type="radio" name="r-${k}" value="${v}"${a[k] === v ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div>
        </fieldset>`).join('')}
        ${QUESTIONS.map(([k, q]) => `<label class="field" for="q-${k}" style="margin-top:1.25rem">${ESC(q)}</label>
          <textarea id="q-${k}" name="q-${k}" rows="3" autocomplete="off">${ESC(a[k])}</textarea>`).join('')}
        ${f.err ? `<p class="form-error" role="alert" style="margin-top:1rem">${ESC(f.err)}</p>
          <button class="btn big" type="button" data-action="test-share" style="margin-top:.5rem">${U.icon('upload')}Send them in a message instead</button>` : ''}
        ${HOSTED ? '<p class="small muted" style="margin-top:1.25rem">Your phone’s share menu will open. Choose WhatsApp, Telegram, Messages or email and send it to the researcher.</p>' : ''}
        <div class="flow-foot"><button class="btn primary big" type="submit"${f.sending ? ' disabled' : ''}>${f.sending ? 'Sending…' : 'Send my results'}</button></div>
      </form>`;
  }
  U.screens.finish = { title: 'Finish the test', render: finishPage, top: () => U.topBack(U.prevRoute && U.prevRoute !== 'finish' ? U.prevRoute : 'today', 'Back to the app'), flow: true };

  function collect() {
    const t = T(), f = document.querySelector('[data-form="test-finish"]');
    if (!f) return;
    RATINGS.forEach(([k]) => { const c = f.querySelector(`[name="r-${k}"]:checked`); if (c) t.answers[k] = Number(c.value); });
    QUESTIONS.forEach(([k]) => { t.answers[k] = f.querySelector(`#q-${k}`).value.trim(); });
    U.save();
  }
  document.addEventListener('input', (e) => { if (e.target.closest('[data-form="test-finish"]')) collect(); });
  document.addEventListener('change', (e) => { if (e.target.closest('[data-form="test-finish"]')) collect(); });

  const payload = () => ({
    code: T().code, sentAt: new Date().toISOString(),
    screen: { w: innerWidth, h: innerHeight }, userAgent: navigator.userAgent,
    tasks: T().tasks, answers: T().answers, state: U.state,
  });
  /* Share: the phone's share sheet (WhatsApp, Telegram, Messages, email…); copy where that doesn't exist.
     Called straight from the tap, because phones only open the share sheet from a tap. */
  function share() {
    const text = `Unstuck test results · ${T().code}\n${JSON.stringify(payload())}`;
    const done = () => { T().sent = 'shared'; U.save(); U.ui.finish = {}; U.render(); };
    if (navigator.share) {
      navigator.share({ title: `Unstuck test results ${T().code}`, text }).then(done, (err) => {
        if (err && err.name === 'AbortError') return;   // they closed the share menu: nothing to do
        copy(text, done);
      });
    } else copy(text, done);
  }
  function copy(text, done) {
    const fail = () => U.toast('Copy failed. Take screenshots of this page and send them instead.');
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(text).then(() => { done(); U.toast('Results copied. Paste them into a message to the researcher.'); }, fail);
  }
  U.actions['test-share'] = () => { collect(); U.log('test-share', T().code); share(); };

  document.addEventListener('submit', async (e) => {
    if (e.target.dataset.form !== 'test-finish') return;
    e.preventDefault();
    collect();
    if (HOSTED) { U.log('test-share', T().code); share(); return; }
    U.log('test-send', T().code);
    U.ui.finish = { sending: true }; U.render();
    try {
      const res = await fetch('/api/results', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) });
      if (!res.ok) throw new Error(res.status);
      T().sent = true; U.save(); U.ui.finish = {}; U.render();
    } catch (err) {
      U.ui.finish = { err: 'Your results couldn’t reach the researcher’s laptop. Check you’re on the same Wi-Fi and try again, or send them in a message.' };
      U.render();
    }
  });
})();
