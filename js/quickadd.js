/* Quick add (on Today and Plan): type or say a deadline in your own words, e.g. "lab report due next Friday".
   The mic uses the browser's speech recognition where it exists (Chrome); typing always works.
   The scripted AI reads the text and shows how it understood it before anything is added (FR3, FR4, FR5).
   No date found -> it asks (FR6). "Write my intro for me" -> the AI boundary (6b, FR7). */
U.ui = U.ui || {};

(() => {
  const NBSP = ' ';
  const TODAY = new Date(2025, 10, 28);   // the scripted "today", Fri 28 Nov (the sample semester's weekdays follow this calendar)
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const FULL_DOW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const FULL_MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const label = (d) => `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
  const addDays = (n) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + n);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* Scripted reading of the text: title, day, time, course. Not a real language model. */
  function read(text) {
    const t = text.toLowerCase();
    let date = null, cut = t.length;
    const mark = (re) => { const m = t.match(re); if (m && m.index < cut) cut = m.index; return m; };
    let m;
    if ((m = mark(/\b(due|by|on|for)?\s*today\b/))) date = TODAY;
    else if ((m = mark(/\b(due|by|on|for)?\s*tomorrow\b/))) date = addDays(1);
    else if ((m = mark(/\b(?:due|by|on|for)?\s*(?:next|this)?\s*(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\b/))) {
      const i = FULL_DOW.findIndex((d) => d.startsWith(m[1].slice(0, 3)));
      let n = (i - TODAY.getDay() + 7) % 7; if (n === 0) n = 7;
      date = addDays(n);
    } else if ((m = mark(/\b(?:due|by|on)?\s*(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)) ||
               (m = mark(/\b(?:due|by|on)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/))) {
      const [day, mon] = /\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
      const mi = FULL_MON.findIndex((x) => x.startsWith(mon));
      date = new Date(mi < 6 ? 2026 : 2025, mi, Number(day));
    }
    const tm = t.match(/\b(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
    if (tm && tm.index < cut) cut = tm.index;
    const dueWord = t.search(/\s(due|by)\b/);
    if (dueWord > -1 && dueWord < cut) cut = dueWord;
    let title = text.slice(0, cut).replace(/[\s,.:;-]+$/, '').trim();
    title = title ? title.charAt(0).toUpperCase() + title.slice(1) : 'New deadline';
    const course = /\bbio/.test(t) ? 'Biology' : /\bstat/.test(t) ? 'Statistics' : /\bpsych/.test(t) ? 'Psychology' : null;
    return { title, date: date ? label(date) : null, time: tm ? `${Number(tm[1])}:${tm[2] || '00'}${NBSP}${tm[3]}` : '', course, said: text };
  }
  /* Only a request for the AI to produce the work is refused, not a task the student adds for themselves */
  function isBoundary(text, parsed) {
    const t = text.toLowerCase();
    if (!U.isWriteRequest(t)) return false;
    return /\bfor me\b|\b(can|could|will|would) you\b/.test(t) || (!parsed.date && /^\s*(please\s+)?(write|draft|do|finish|make|create|generate)\b/.test(t));
  }

  function result() {
    const q = U.ui.quick;
    if (q.thinking) return `<div class="loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span><span>Reading it…</span></div>`;
    if (q.boundary) {
      const b = U.DATA.boundary;
      return `<div class="reply" role="status"><p>${U.aiTag('AI reply.')} ${U.esc(b.reply)}</p>
        <div class="starter"><p class="title">${U.esc(b.step.title)}</p>
          <p class="size"><i class="bar" style="--p:.17" aria-hidden="true"></i><span class="num">${U.fmtMin(b.step.min)}</span></p>
          <div class="btn-row"><button class="btn primary" data-action="stuck-start" data-value="${b.step.min}" data-id="${U.esc(b.step.title)}">${U.icon('play')}Start ${U.fmtMin(b.step.min)}</button></div></div>
        <p class="why"><b>Why:</b> ${U.esc(b.because)}</p>
        <p><button class="linkbtn quiet" data-action="report" data-label="The AI refused a quick add: ${U.esc(q.text)}" aria-haspopup="dialog">Refused by mistake? Report a problem</button></p></div>`;
    }
    const p = q.parsed;
    if (!p) return '';
    if (!p.date) {
      const opts = [addDays(1), addDays(3), addDays(7)].map(label);
      return `<div class="reply" role="status"><p>${U.aiTag('AI reply.')} I read “${U.esc(p.title)}”, but I can’t find a date.</p>
        <div class="question"><b>When is it due?</b>
          <div class="choices col" role="group" aria-label="When is it due?" style="margin-top:.5rem">
            ${opts.map((d, i) => `<button class="choice" data-action="quick-date" data-value="${d}"><b>${d}</b>${i === 0 ? ' <span>Tomorrow</span>' : ''}</button>`).join('')}
            <button class="choice" data-action="quick-date" data-value=""><b>No date</b> <span>Add it without one</span></button>
          </div></div></div>`;
    }
    return `<div class="reply" role="status"><p>${U.aiTag('AI suggestion.')} I read this as:</p>
      <div class="quick-card">
        <p class="title">${U.esc(p.title)}</p>
        <p class="muted">${p.course ? U.esc(p.course) + ' · ' : ''}Due ${U.esc(p.date)}${p.time ? ', ' + p.time : ''}</p>
      </div>
      <p class="small muted" style="margin-top:.5rem">Not right? Change the words above and check again.</p>
      ${U.feedbackRow('quick-' + p.title.toLowerCase().replace(/\W+/g, '-'), 'Quick add: ' + q.text)}
      <button class="btn primary big" data-action="quick-add">Add to deadlines</button></div>`;
  }

  function sheet() {
    const q = U.ui.quick;
    return `<div class="sheet-head"><h2 id="quick-h">Quick add</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <p class="muted" style="margin-top:.125rem">Type or say a deadline in your own words.</p>
      <form class="ask-form" data-form="quick" novalidate>
        <div><label class="field" for="quick-text">What’s due, and when?</label>
          <input type="text" id="quick-text" name="quick-add" autocomplete="off" enterkeyhint="go" value="${U.esc(q.text)}" placeholder="For example: essay due next Friday…"${q.empty ? ' aria-invalid="true" aria-describedby="quick-err"' : ''}></div>
        <button class="iconbtn send mic" type="button" data-action="quick-mic" aria-pressed="${!!q.listening}" aria-label="${q.listening ? 'Stop listening' : 'Say it'}"${SR ? ' aria-describedby="voice-note"' : ''}>${U.icon('mic')}</button>
      </form>
      ${SR ? '<p class="small muted voice-note" id="voice-note">Voice uses your browser’s speech service, which may send the audio online. Typing stays on this device.</p>' : ''}
      <p class="mic-status" role="status">${q.listening ? `<span class="dot" aria-hidden="true"></span>Listening… say it now.` : q.micMsg ? U.esc(q.micMsg) : ''}</p>
      ${q.empty ? '<p class="form-error" id="quick-err">Type or say what’s due first.</p>' : ''}
      ${!q.parsed && !q.boundary && !q.thinking ? `<button class="btn primary big" data-action="quick-check">Check it</button>` : ''}
      <div id="quick-result">${result()}</div>`;
  }

  U.openQuick = function () {
    U.ui.quick = { text: '', parsed: null, boundary: false, thinking: false, listening: false, micMsg: '' };
    U.log('quick-open', U.route());
    U.openSheet(sheet, 'quick-h');
    const i = document.getElementById('quick-text'); if (i) i.focus();
  };
  U.actions['quick'] = () => U.openQuick();

  function check() {
    const q = U.ui.quick, v = document.getElementById('quick-text').value.trim();
    q.text = v; q.empty = !v; q.parsed = null; q.boundary = false;
    if (!v) { U.renderSheet(); document.getElementById('quick-text').focus(); return; }
    const p = read(v);
    q.thinking = true; U.renderSheet();
    setTimeout(() => {
      q.thinking = false;
      if (isBoundary(v, p)) { q.boundary = true; U.log('boundary', v.slice(0, 60)); }
      else { q.parsed = p; U.log('quick-read', v.slice(0, 60)); }
      U.renderSheet();
    }, 600);
  }
  U.actions['quick-check'] = check;
  document.addEventListener('submit', (e) => { if (e.target.dataset.form === 'quick') { e.preventDefault(); check(); } });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'quick-text' || !U.ui.quick) return;
    const q = U.ui.quick; q.text = e.target.value;
    if (q.parsed || q.boundary || q.empty) {   // the words changed: the old reading no longer applies
      q.parsed = null; q.boundary = false; q.empty = false;
      const pos = e.target.selectionStart; U.renderSheet();
      const i = document.getElementById('quick-text'); i.focus(); i.setSelectionRange(pos, pos);
    }
  });
  U.actions['quick-date'] = (el) => {
    const q = U.ui.quick;
    q.parsed = { ...q.parsed, date: el.dataset.value || null, noDate: !el.dataset.value };
    if (!el.dataset.value) { addDeadline(); return; }
    U.renderSheet();
  };
  function addDeadline() {
    const p = U.ui.quick.parsed, st = U.state;
    U.snapshot('quick add');
    st.imp.done = st.imp.done || [];
    st.imp.from = st.imp.from || 'quick add';
    st.imp.done.push({ id: 'q' + Date.now(), title: p.title, course: p.course || 'No course', date: p.date, time: p.time, weight: '', page: '', source: `Quick add: “${U.ui.quick.text}”`, notSure: !p.date, quick: true });
    U.log('quick-add', p.title);
    U.closeSheet(); U.save(); U.render();
    U.toast(`Added: ${p.title}${p.date ? ', due ' + p.date : ''}.`, true);
  }
  U.actions['quick-add'] = addDeadline;

  /* Voice: the browser's speech recognition, if it has one. Typing always works. */
  let rec = null;
  U.actions['quick-mic'] = () => {
    const q = U.ui.quick;
    if (q.listening && rec) { rec.stop(); return; }
    if (!SR) { q.micMsg = 'Voice isn’t available in this browser. Type it instead.'; U.renderSheet(); document.getElementById('quick-text').focus(); return; }
    rec = new SR();
    rec.lang = navigator.language || 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const said = [...ev.results].map((r) => r[0].transcript).join(' ');
      q.text = said; const i = document.getElementById('quick-text'); if (i) i.value = said;
      if (ev.results[ev.results.length - 1].isFinal) { q.listening = false; U.log('quick-voice', said.slice(0, 60)); check(); }
    };
    rec.onerror = (ev) => {
      q.listening = false;
      q.micMsg = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'The microphone is blocked. Type it instead, or allow the microphone in your browser.'
        : ev.error === 'no-speech' ? 'I didn’t hear anything. Try again, or type it.' : 'Voice didn’t work this time. Type it instead.';
      U.renderSheet();
    };
    rec.onend = () => { if (q.listening) { q.listening = false; U.renderSheet(); } };
    try { rec.start(); q.listening = true; q.micMsg = ''; U.renderSheet(); }
    catch (e) { q.micMsg = 'Voice didn’t work this time. Type it instead.'; U.renderSheet(); }
  };

  /* The quick add button sits in the top bar of Today and Plan */
  U.topQuick = () => `<a class="brand brand-top" href="#/today" translate="no">${U.mark()}Unstuck</a>
    <span class="top-right"><button class="iconbtn quick-btn" data-action="quick" aria-haspopup="dialog" aria-label="Quick add: type or say a deadline">${U.icon('plus')}<span class="quick-text" aria-hidden="true">Add deadline</span></button></span>`;
  U.screens.today.top = U.topQuick;
  U.screens.plan.top = U.topQuick;
})();
