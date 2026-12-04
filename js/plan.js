/* Screen 5: Plan. The AI places the steps as study blocks before the deadline, around classes and work.
   Layout follows sketch C3: one row per day, classes and work shown hatched, each block with ONE action
   (a tick to accept it). Tapping a block opens its sheet: why it is there, move it, remove it, feedback.
   Planted issue 3 (G2): one block is placed during the student's work shift. The AI flags it under the
   block ("Move to 9:30 pm?" with Move / Keep), and approving the plan waits until it is answered.
   Safe failure: if the steps need more time than is free, the plan says so and offers three ways out. */
U.ui = U.ui || {};

(() => {
  const NBSP = ' ';
  const week = () => U.DATA.week;

  /* "Sat 29 Nov, 4:00 pm" -> { day: 'Sat 29 Nov', min: 960 } */
  U.parseWhen = function (when) {
    const [d, t = ''] = String(when).split(/,\s*/);
    const day = d === 'Today' ? week().days[0].key : d;
    let min = null;
    const m = t.match(/(\d{1,2}):(\d{2})\s*(am|pm)/i);
    if (m) { let h = Number(m[1]) % 12; if (m[3].toLowerCase() === 'pm') h += 12; min = h * 60 + Number(m[2]); }
    if (min === null) min = 18 * 60 + 30;   // "Today" or "Today, now": the scripted evening
    return { day, min };
  };
  U.fmtClock = function (min, withAp = true) {
    let h = Math.floor(min / 60) % 24; const m = min % 60, ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')}${withAp ? NBSP + ap : ''}`;
  };
  U.fmtRange = (a, b) => `${U.fmtClock(a, (a >= 720) !== (b >= 720))}–${U.fmtClock(b)}`;
  const dowOf = (dayKey) => (week().days.find((d) => d.key === dayKey) || { dow: dayKey.slice(0, 3) }).dow;
  /* A step longer than one block gets 10-minute breaks between its blocks */
  const blockLen = (min) => { const bm = U.state.prefs.blockMin; return min + 10 * Math.max(0, Math.ceil(min / bm) - 1); };

  /* Classes and work on a day, from the Availability screen */
  U.busyOn = function (dayKey) {
    const dow = dowOf(dayKey), av = U.state.avail;
    return [...av.classes.map((e) => ({ ...e, kind: 'class' })), ...av.work.map((e) => ({ ...e, kind: 'work' }))]
      .filter((e) => e.days.includes(dow)).sort((a, b) => a.from - b.from);
  };

  /* All blocks, grouped by day. Blocks on one day never overlap each other. */
  U.planBlocks = function () {
    const st = U.state, out = {};
    U.activeSteps().forEach((s) => {
      const b = st.blocks[s.id] || {};
      const { day, min } = U.parseWhen(st.replan[s.id] || s.when);
      (out[day] = out[day] || []).push({ step: s, day, start: min, len: blockLen(s.min), status: b.status || 'suggested', kept: !!b.kept });
    });
    Object.values(out).forEach((list) => {
      list.sort((a, b) => a.start - b.start);
      const live = list.filter((b) => b.status !== 'removed');
      for (let i = 1; i < live.length; i++) {
        const prev = live[i - 1];
        if (live[i].start < prev.start + prev.len + 10) live[i].start = prev.start + prev.len + 10;
      }
      list.forEach((bl) => {
        bl.end = bl.start + bl.len;
        bl.clashWith = U.busyOn(bl.day).find((e) => bl.start < e.to && bl.end > e.from) || null;
        bl.clash = !!bl.clashWith && !bl.kept && bl.status !== 'removed' && !bl.step.done;
      });
    });
    return out;
  };
  const allBlocks = () => Object.values(U.planBlocks()).flat();
  /* Where to move a clashing block: the scripted "after work" time on the same day (planted issue 3),
     otherwise the next free slot that clashes with nothing */
  const dayIndex = (k) => week().days.findIndex((d) => d.key === k);
  function suggestion(bl) {
    const own = U.parseWhen(U.DATA.clashMoveTo);
    if (own.day === bl.day) return U.DATA.clashMoveTo;
    return U.DATA.freeSlots.find((w) => {
      const p = U.parseWhen(w);
      return dayIndex(p.day) >= dayIndex(bl.day) && !U.busyOn(p.day).some((e) => p.min < e.to && p.min + bl.len > e.from);
    }) || U.DATA.clashMoveTo;
  }
  const moveLabel = (bl, to) => (to.day === bl.day ? U.fmtClock(to.min) : `${to.day}, ${U.fmtClock(to.min)}`);
  const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  function blockRow(bl, scale) {
    const s = bl.step, accepted = bl.status === 'accepted';
    const moved = U.ui.justMoved === s.id;
    const meta = `${U.fmtRange(bl.start, bl.end)}${s.done ? ' · Done' : bl.kept && bl.clashWith ? ' · Kept during ' + U.esc(lower(bl.clashWith.label)) : moved ? ' · <b class="moved-tag">' + U.icon('check') + 'Moved here</b>' : ''}`;
    let action;
    if (s.done) action = `<span class="tick" aria-hidden="true"><span class="box done">${U.icon('check')}</span></span>`;
    else if (bl.clash) action = `<span class="tick ask" aria-hidden="true"><span class="box">!</span></span>`;
    else if (U.state.planApproved) action = '';   // approved: no more "keep" boxes, so blue ticks are never mistaken for done
    else action = `<button class="tick" data-action="toggle-block" data-id="${s.id}" aria-pressed="${accepted}" aria-label="Accept: ${U.esc(s.title)}"><span class="box">${U.icon('check')}</span><span class="tick-label" aria-hidden="true">${accepted ? 'Accepted' : 'Accept'}</span></button>`;
    const row = `<li class="step block${bl.clash ? ' ask' : ''}${s.done ? ' done' : ''}">
      <button class="step-body" data-action="open-block" data-id="${s.id}" aria-haspopup="dialog">
        <span class="title">${U.esc(s.title)}</span>
        <span class="size"><i class="bar${bl.clash ? ' ask' : ''}" style="--p:${Math.min(1, s.min / scale).toFixed(3)}" aria-hidden="true"></i><span class="num">${meta}</span></span>
      </button>
      ${action}
    </li>`;
    if (!bl.clash) return row;
    const to = U.parseWhen(suggestion(bl));
    return row + `<li class="clash-note" id="clash-${s.id}">
      <p class="hint" id="clash-q-${s.id}">${U.icon('alert')}<span>Clashes with your ${U.esc(lower(bl.clashWith.label))}, <span class="nw">${U.fmtRange(bl.clashWith.from, bl.clashWith.to)}</span>. Move it to ${to.day === bl.day ? U.fmtClock(to.min) + ', after work' : U.esc(to.day) + ', ' + U.fmtClock(to.min)}?</span></p>
      <div class="btn-row">
        <button class="btn sm" data-action="clash-move" data-id="${s.id}" aria-label="Move to ${moveLabel(bl, to)}" aria-describedby="clash-q-${s.id}">Move</button>
        <button class="btn sm" data-action="clash-keep" data-id="${s.id}" aria-label="Keep at ${U.fmtClock(bl.start)}" aria-describedby="clash-q-${s.id}">Keep</button>
      </div></li>`;
  }

  const busyRow = (e) => `<li class="busy"><span><span class="visually-hidden">Busy: </span>${e.kind === 'class' ? 'Classes' : U.esc(e.label)} · <span class="num nw">${U.fmtRange(e.from, e.to)}</span></span></li>`;

  function cantFit(total, free) {
    return `<section class="cant-fit" aria-labelledby="fit-h">
      <h2 id="fit-h">This doesn’t fit before ${U.esc(U.DATA.assignment.dueShort)}</h2>
      <p>The steps need ${U.fmtMin(total)}, but you have ${U.fmtMin(free)} free. Pick a way out:</p>
      <ul class="actions-list">
        <li><a class="row-btn" href="#/availability">${U.icon('clock')}<span>Add study time to your week</span></a></li>
        <li><a class="row-btn" href="#/steps">${U.icon('minus')}<span>Make the steps shorter</span></a></li>
        <li><button class="row-btn" data-action="ask-extension" aria-haspopup="dialog">${U.icon('copy')}<span>Ask your instructor for more time</span></button></li>
      </ul>
    </section>`;
  }

  function dayItem(d, byDay, scale) {
    const a = U.DATA.assignment;
    const mine = (byDay[d.key] || []).filter((b) => b.status !== 'removed');
    const due = d.due ? `<li class="due-row">${U.icon('flag')}<span><strong>${U.esc(a.title)} due</strong> · 11:59${NBSP}pm</span></li>` : '';
    // The student's other deadlines that day (from Import or quick add), placed by their time
    const others = ((U.state.imp && U.state.imp.done) || []).filter((it) => it.date === d.key && !it.big)
      .map((it) => ({ t: it.time ? U.parseWhen('x, ' + it.time).min : 1439, k: 2,
        html: `<li class="due-row other">${U.icon('flag')}<span><strong>${U.esc(it.title)}</strong>${it.time ? ' · ' + it.time : ''}</span></li>` }));
    const rows = [...U.busyOn(d.key).map((e) => ({ t: e.from, k: 0, html: busyRow(e) })), ...mine.map((b) => ({ t: b.start, k: 1, html: blockRow(b, scale) })), ...others]
      .sort((x, y) => x.t - y.t || x.k - y.k).map((r) => r.html).join('');
    const [dow, ...date] = d.key.split(' ');
    return `<li class="day${d.today ? ' today' : ''}">
      <h2 class="day-h"><span class="dow">${dow}</span> <span class="date">${d.today ? `Today<span class="visually-hidden">, ${date.join(' ')}</span>` : date.join(' ')}</span></h2>
      <ul class="day-list">${rows}${due}${rows || due ? '' : '<li class="free">Nothing planned</li>'}</ul></li>`;
  }

  function render(st) {
    const a = U.DATA.assignment;
    const byDay = U.planBlocks();
    const scale = Math.max(240, ...U.activeSteps().map((s) => s.min));
    const total = U.totalMin(), free = U.freeHours() * 60;
    const blocks = Object.values(byDay).flat();
    const planned = blocks.filter((b) => b.status !== 'removed' && !b.step.done);
    const pending = planned.filter((b) => b.status !== 'accepted');
    const clash = planned.find((b) => b.clash);
    const removed = blocks.filter((b) => b.status === 'removed');

    // Redesign (Task 7, P11): while the AI's question is open, the button says so and takes you to it
    const label = clash ? `${U.icon('alert')}Answer 1 question first`
      : pending.length === planned.length ? 'Approve the plan' : `Approve the other ${pending.length} block${pending.length === 1 ? '' : 's'}`;
    const hint = U.ui.planTried && clash ? `<p class="hint" id="plan-hint" role="status">${U.icon('alert')}<span>Answer the clash on ${U.esc(clash.day)} first.</span></p>` : '';
    const foot = !planned.length ? ''
      : st.planApproved && !pending.length
      ? `<p class="approved">${U.icon('check')}<span>Plan approved. <a href="#/today">Go to today</a></span></p>`
      : `<div class="flow-foot above-tabs">${hint}
          <button class="btn primary big" data-action="approve-plan"${hint ? ' aria-describedby="plan-hint"' : ''}>${pending.length || clash ? label : 'Approve the plan'}</button></div>`;

    return `<div class="head">
        <p class="course">${U.esc(a.title)} · due ${U.esc(a.due)}</p>
        <h1>Your plan for this week</h1>
        <p class="ai-line">${U.aiTag('AI suggestion.')} ${st.prefs.blockMin}-minute blocks around your classes and work, as you chose (<a href="#/availability">change</a>). Tap a block to move it.</p>
      </div>
      ${U.totalBlock(true)}
      ${total > free ? cantFit(total, free) : ''}
      <ol class="days" aria-label="This week">${week().days.map((d) => dayItem(d, byDay, scale)).join('')}</ol>
      ${removed.length ? `<section class="not-planned" aria-labelledby="np-h"><h2 id="np-h">Not in the plan</h2><ul class="day-list">
        ${removed.map((b) => `<li class="step removed"><span class="step-body"><span class="title">${U.esc(b.step.title)}</span></span><button class="btn sm" data-action="block-restore" data-id="${b.step.id}" aria-label="Put back: ${U.esc(b.step.title)}">Put back</button></li>`).join('')}</ul></section>` : ''}
      ${foot}
      ${U.savedLine()}`;
  }

  U.screens.plan = { title: 'Your plan', render };

  /* ---------- The block sheet ---------- */
  function moveList(bl) {
    const slots = U.DATA.freeSlots.filter((w) => { const p = U.parseWhen(w); return !(p.day === bl.day && p.min === bl.start); });
    return `<ul class="move-list" aria-label="Free times before the deadline">
      ${slots.map((w) => { const p = U.parseWhen(w); return `<li><button class="row-btn" data-action="block-move" data-id="${bl.step.id}" data-value="${U.esc(w)}"><span class="num">${U.esc(p.day)}, ${U.fmtClock(p.min)}</span></button></li>`; }).join('')}
    </ul>`;
  }
  function blockSheet() {
    const bl = allBlocks().find((b) => b.step.id === U.ui.blockId);
    if (!bl) return '';
    const s = bl.step;
    const head = `<div class="sheet-head"><p class="muted small">Study block · ${U.aiTag()}</p>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <h2 id="block-h">${U.esc(s.title)}</h2>
      <p class="muted" style="margin-top:.375rem"><span class="num">${U.esc(bl.day)} · ${U.fmtRange(bl.start, bl.end)}</span> · ${U.fmtMin(s.min)}</p>`;
    const clash = bl.clash ? `<div class="question"><b>Clashes with your ${U.esc(lower(bl.clashWith.label))}</b>
        I placed this during it (${U.fmtRange(bl.clashWith.from, bl.clashWith.to)}). Move it to ${moveLabel(bl, U.parseWhen(suggestion(bl)))}${U.parseWhen(suggestion(bl)).day === bl.day ? ', after work' : ''}, or pick another time.</div>` : '';
    return head + clash + `<p class="why"><b>Why here:</b> ${U.esc(U.DATA.planWhy[s.id] || 'A free time before the deadline, around your classes and work.')}</p>
      <ul class="actions-list">
        <li><button class="row-btn" data-action="block-move-list" aria-expanded="${!!U.ui.moving}">${U.icon('clock')}<span>Move to another time</span></button>
          ${U.ui.moving ? moveList(bl) : ''}</li>
        <li><button class="row-btn danger" data-action="block-remove" data-id="${s.id}">${U.icon('trash')}<span>Remove from the plan</span></button></li>
      </ul>
      ${U.feedbackRow('block-' + s.id, 'Plan block: ' + s.title)}
      ${bl.clash ? `<button class="btn primary big" data-action="clash-move" data-id="${s.id}">Move to ${moveLabel(bl, U.parseWhen(suggestion(bl)))}</button>`
        : bl.status === 'accepted' || s.done ? `<button class="btn primary big" data-action="close-sheet">Done</button>`
        : `<button class="btn primary big" data-action="block-accept" data-id="${s.id}">Accept this block</button>`}`;
  }
  U.actions['open-block'] = (el) => {
    U.ui.blockId = el.dataset.id; U.ui.moving = false;
    U.log('open-block', el.dataset.id);
    U.openSheet(blockSheet, 'block-h');
  };

  /* ---------- Actions ---------- */
  const blockOf = (id) => (U.state.blocks[id] = U.state.blocks[id] || {});
  const done = (msg, undoable = true) => { U.save(); U.render(); if (msg) U.toast(msg, undoable); };

  U.actions['toggle-block'] = (el) => {
    const b = blockOf(el.dataset.id), on = b.status !== 'accepted';
    U.snapshot(on ? 'block accepted' : 'block not accepted');
    b.status = on ? 'accepted' : 'suggested';
    U.log(on ? 'block-accept' : 'block-unaccept', el.dataset.id);
    done(null);
    U.announce(on ? 'Block accepted.' : 'Block no longer accepted.');
  };
  U.actions['block-accept'] = (el) => {
    U.snapshot('block accepted');
    blockOf(el.dataset.id).status = 'accepted';
    U.log('block-accept', el.dataset.id);
    U.closeSheet(); done(null); U.announce('Block accepted.');
  };
  U.actions['block-move-list'] = () => { U.ui.moving = !U.ui.moving; U.renderSheet(); };
  function moveTo(id, when, msg) {
    U.snapshot('block moved');
    U.state.replan[id] = when;
    const b = blockOf(id); b.kept = false; b.status = 'accepted';
    U.log('block-move', `${id} -> ${when}`);
    U.ui.moving = false; U.ui.justMoved = id;   // Redesign (Task 7, P7): show the move where it happened
    if (U.sheet) U.closeSheet();
    done(msg);
  }
  U.actions['block-move'] = (el) => { const p = U.parseWhen(el.dataset.value); moveTo(el.dataset.id, el.dataset.value, `Moved to ${p.day}, ${U.fmtClock(p.min)}.`); };
  U.actions['clash-move'] = (el) => {
    U.log('clash', 'moved');
    const bl = allBlocks().find((b) => b.step.id === el.dataset.id), w = suggestion(bl), to = U.parseWhen(w);
    moveTo(el.dataset.id, w, to.day === bl.day ? `Moved to ${U.fmtClock(to.min)}, after work.` : `Moved to ${to.day}, ${U.fmtClock(to.min)}.`);
  };
  U.actions['clash-keep'] = (el) => {
    U.snapshot('clash kept');
    const b = blockOf(el.dataset.id); b.kept = true; b.status = 'accepted';
    U.log('clash', 'kept');
    if (U.sheet) U.closeSheet();
    done('Kept where it is. I won’t flag it again.');
  };
  U.actions['block-remove'] = (el) => {
    U.snapshot('block removed');
    blockOf(el.dataset.id).status = 'removed';
    U.log('block-remove', el.dataset.id);
    U.closeSheet(); done('Removed from the plan. The step is still in your list.');
  };
  U.actions['block-restore'] = (el) => {
    U.snapshot('block put back');
    blockOf(el.dataset.id).status = 'suggested';
    done(null); U.announce('Block put back in the plan.');
  };
  U.actions['approve-plan'] = () => {
    const clash = allBlocks().find((b) => b.clash);
    if (clash) {   // Planted issue 3: nothing is approved while the clash is unanswered
      U.ui.planTried = true; U.log('approve-blocked');
      U.render();
      const btn = document.querySelector(`#clash-${clash.step.id} .btn`);
      if (btn) { btn.scrollIntoView({ block: 'center' }); btn.focus({ preventScroll: true }); }
      return;
    }
    U.snapshot('plan approved');
    allBlocks().forEach((b) => { if (b.status !== 'removed') blockOf(b.step.id).status = 'accepted'; });
    U.state.planApproved = true; U.ui.planTried = false;
    U.log('plan-approved');
    U.save();
    U.ui.flash = 'Plan approved. Here’s your first step.';
    U.go('today');
  };
  U.actions['ask-extension'] = () => {
    const a = U.DATA.assignment;
    const q = `Hello, I have planned my ${a.title.toLowerCase()} for ${a.course}. It needs about ${U.fmtMin(U.totalMin()).replace(/ /g, ' ')}, but I only have ${U.freeHours()} hours free before ${a.dueShort} because of work. Could I have a short extension? Thank you.`;
    U.openSheet(() => `<div class="sheet-head"><h2 id="ext-h">Ask for more time</h2>
        <button class="iconbtn" data-action="close-sheet" aria-label="Close">${U.icon('x')}</button></div>
      <p class="muted" style="margin-top:.25rem">${U.aiTag('AI draft.')} Edit it so it sounds like you, then send it yourself.</p>
      <label class="field" for="ext-text" style="margin-top:1rem">Message to your instructor</label>
      <textarea id="ext-text" name="extension-message" autocomplete="off" rows="6">${U.esc(q)}</textarea>
      <button class="btn primary big" data-action="copy-extension">${U.icon('copy')}Copy message</button>`, 'ext-h');
  };
  U.actions['copy-extension'] = () => {
    const t = document.getElementById('ext-text');
    const ok = () => { U.closeSheet(); U.toast('Message copied. Paste it into an email or the LMS.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, () => { t.select(); U.toast('Select the text and copy it.'); });
    else { t.select(); document.execCommand('copy'); ok(); }
  };
})();
