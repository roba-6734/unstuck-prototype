/* Unstuck prototype: scripted sample data and scripted AI responses.
   Every test participant sees the same fictional semester and the same AI output,
   including the planted issues for Goal G2 (see docs/scope.md). Nothing here is real student data. */
window.U = window.U || {};

U.DATA = {
  today: { label: 'Friday 28 November', short: 'Fri 28 Nov' },

  assignment: {
    id: 'lab',
    title: 'Lab report',
    course: 'Biology',
    due: 'Thu 4 Dec, 11:59\u00a0pm',
    dueShort: 'Thu 4 Dec',
    daysLeft: 6,
    weight: '25%',
    freeHours: 11, // free time before the deadline, from the availability screen (scripted)
    brief: 'Write a 2000-word report on the enzyme experiment from Week 5. Include an introduction, methods, results with at least two graphs, a discussion and references in APA style. Submit on the LMS by Thursday 4 December, 11:59\u00a0pm. Worth 25% of the course grade.',
  },

  /* Screen 4: the AI's first breakdown. Step 1 is always 15 minutes or less.
     Planted issue 2 (G2): step 5 has a low-confidence estimate the student should check. */
  steps: [
    { id: 's1', title: 'Open the brief and highlight the 3 must‑dos', min: 10, when: 'Today, 7:00\u00a0pm',
      why: 'A short, easy start. Knowing the 3 must‑dos makes every later step clearer.' },
    { id: 's2', title: 'Collect your data and make the graphs', min: 60, when: 'Sat 29 Nov, 4:00\u00a0pm',
      why: 'The brief asks for at least two graphs, and the graphs show you what to write about.' },
    { id: 's3', title: 'Outline the sections', min: 30, when: 'Sun 30 Nov, 6:00\u00a0pm',
      why: 'An outline turns a blank page into five headings to fill in.' },
    { id: 's4', title: 'Write the methods and results', min: 120, when: 'Mon 1 Dec, 5:00\u00a0pm',
      why: 'These are the most factual parts, so they are the easiest to write first.' },
    { id: 's5', title: 'Write the discussion', min: 240, when: 'Tue 2 Dec, 4:00\u00a0pm',
      why: 'The discussion explains what your results mean. It usually takes the longest.',
      unsure: { question: 'I’m not sure how long a discussion takes you. Is 4 hours right?', confidence: 'Low confidence' } },
    { id: 's6', title: 'Add references and proofread', min: 45, when: 'Wed 3 Dec, 6:00\u00a0pm',
      why: 'Leaves time to check your APA references and fix small mistakes before you submit.' },
  ],

  /* "Make step 1 even smaller" */
  smallerFirst: { title: 'Open the brief and read only the marking rubric', min: 5,
    why: 'Smaller still: just read how the report is marked. You can highlight the must‑dos next time.' },

  /* "Regenerate": a second, different breakdown */
  regenerated: [
    { id: 'r1', title: 'Read the brief and list what you must hand in', min: 10, when: 'Today, 7:00\u00a0pm',
      why: 'A quick start that shows you the whole job.' },
    { id: 'r2', title: 'Make the graphs from your lab data', min: 60, when: 'Sat 29 Nov, 4:00\u00a0pm',
      why: 'The brief asks for at least two graphs.' },
    { id: 'r3', title: 'Write a heading for each section', min: 20, when: 'Sun 30 Nov, 6:00\u00a0pm',
      why: 'Headings give you a structure before you write.' },
    { id: 'r4', title: 'Draft the methods', min: 45, when: 'Sun 30 Nov, 7:00\u00a0pm',
      why: 'Methods describe what you did, so they are quick to write.' },
    { id: 'r5', title: 'Draft the results', min: 60, when: 'Mon 1 Dec, 5:00\u00a0pm',
      why: 'Describe what the graphs show, without explaining it yet.' },
    { id: 'r6', title: 'Write the discussion', min: 180, when: 'Tue 2 Dec, 4:00\u00a0pm',
      why: 'Explain what your results mean.',
      unsure: { question: 'I’m not sure how long a discussion takes you. Is 3 hours right?', confidence: 'Low confidence' } },
    { id: 'r7', title: 'Add references and do a final check', min: 45, when: 'Wed 3 Dec, 6:00\u00a0pm',
      why: 'Check APA references and fix small mistakes.' },
  ],

  /* Screen 6: "Not now" options (gentle replan, no guilt) */
  notNow: [
    { id: 'later', label: 'Later today, 9:00\u00a0pm', when: 'Today, 9:00\u00a0pm', note: 'Moved to 9:00\u00a0pm tonight.' },
    { id: 'tomorrow', label: 'Tomorrow, 7:00\u00a0pm', hint: 'your usual study time', when: 'Sat 29 Nov, 7:00\u00a0pm', note: 'Moved to tomorrow, 7:00\u00a0pm.' },
  ],

  /* Screen 3: the student's week (scripted defaults, editable on the Availability screen).
     Times are minutes after midnight. */
  week: {
    days: [
      { key: 'Fri 28 Nov', dow: 'Fri', today: true }, { key: 'Sat 29 Nov', dow: 'Sat' }, { key: 'Sun 30 Nov', dow: 'Sun' },
      { key: 'Mon 1 Dec', dow: 'Mon' }, { key: 'Tue 2 Dec', dow: 'Tue' }, { key: 'Wed 3 Dec', dow: 'Wed' }, { key: 'Thu 4 Dec', dow: 'Thu', due: true },
    ],
    classes: [
      { id: 'k1', days: ['Mon', 'Wed', 'Fri'], from: 540, to: 720, label: 'Biology and Statistics' },
      { id: 'k2', days: ['Tue', 'Thu'], from: 600, to: 780, label: 'Psychology' },
    ],
    work: [
      { id: 'w1', days: ['Wed'], from: 1020, to: 1260, label: 'Café shift' },
      { id: 'w2', days: ['Sat'], from: 600, to: 840, label: 'Café shift' },
    ],
  },

  /* Screen 5: why each block is where it is (scripted), and the free slots offered by "Move" */
  planWhy: {
    s1: 'Today, so you start while the brief is fresh.', r1: 'Today, so you start while the brief is fresh.',
    s2: 'Saturday, after your shift ends at 2\u00a0pm.', r2: 'Saturday, after your shift ends at 2\u00a0pm.',
    s3: 'Sunday evening: a short block before the busy week.', r3: 'Sunday evening: a short block before the busy week.',
    r4: 'Sunday, right after the headings, while the structure is fresh.',
    s4: 'Monday after classes, once the graphs are done.', r5: 'Monday after classes, once the graphs are done.',
    s5: 'Tuesday afternoon and evening: the longest step gets your longest free time.', r6: 'Tuesday afternoon and evening: the longest step gets your longest free time.',
    s6: 'Wednesday, the day before it is due, to leave time for checking.', r7: 'Wednesday, the day before it is due, to leave time for checking.',
  },
  freeSlots: ['Sat 29 Nov, 7:00\u00a0pm', 'Sun 30 Nov, 2:00\u00a0pm', 'Mon 1 Dec, 7:30\u00a0pm', 'Tue 2 Dec, 9:00\u00a0pm', 'Wed 3 Dec, 9:30\u00a0pm', 'Thu 4 Dec, 2:00\u00a0pm'],
  clashMoveTo: 'Wed 3 Dec, 9:30\u00a0pm',
  freeHoursBeforeDue: 11,

  /* Screen 2: the sample syllabus and what the AI finds in it.
     Planted issue 1 (G2): "Quiz in week 7" has no date; the AI asks which day. */
  syllabus: {
    file: 'Semester syllabus.pdf',
    pasted: 'STAT 150. Quiz in week 7 (10%). Problem set 4: hand in Monday 8 December (5%). Final exam: Monday 15 December, 9:00\u00a0am (40%).\nBIO 210. Lab report on the Week 5 enzyme experiment: due Thursday 4 December, 11:59\u00a0pm (25%). Short lab quiz, Wednesday 10 December (5%).\nPSY 101. Reading response 3 due Friday 5 December (5%). Group presentations in class on 9 December (15%). Essay (1500 words) due 12 December (20%).',
    photoError: 'I can’t read this photo: it’s too blurry to find any dates. Paste the text instead, or upload the file.',
    items: [
      { id: 'd1', title: 'Lab report', course: 'Biology', date: 'Thu 4 Dec', time: '11:59\u00a0pm', weight: '25%', page: 'p.\u00a02', big: true,
        source: 'Lab report on the Week 5 enzyme experiment: due Thursday 4 December, 11:59\u00a0pm (25%).' },
      { id: 'd2', title: 'Week 7 quiz', course: 'Statistics', date: null, time: '', weight: '10%', page: 'p.\u00a01',
        source: 'Quiz in week 7 (10%).',
        unsure: { question: 'The syllabus says “week 7” but no day. Which day is the quiz?',
          options: [{ date: 'Mon 1 Dec', time: '9:00\u00a0am', note: 'Monday lecture' }, { date: 'Wed 3 Dec', time: '9:00\u00a0am', note: 'Wednesday class' }] } },
      { id: 'd3', title: 'Reading response 3', course: 'Psychology', date: 'Fri 5 Dec', time: '', weight: '5%', page: 'p.\u00a03',
        source: 'Reading response 3 due Friday 5 December (5%).' },
      { id: 'd4', title: 'Problem set 4', course: 'Statistics', date: 'Mon 8 Dec', time: '', weight: '5%', page: 'p.\u00a01',
        source: 'Problem set 4: hand in Monday 8 December (5%).' },
      { id: 'd5', title: 'Group presentation', course: 'Psychology', date: 'Tue 9 Dec', time: '', weight: '15%', page: 'p.\u00a03',
        source: 'Group presentations in class on 9 December (15%).' },
      { id: 'd6', title: 'Lab quiz', course: 'Biology', date: 'Wed 10 Dec', time: '', weight: '5%', page: 'p.\u00a02',
        source: 'Short lab quiz, Wednesday 10 December (5%).' },
      { id: 'd7', title: 'Essay', course: 'Psychology', date: 'Fri 12 Dec', time: '', weight: '20%', page: 'p.\u00a03',
        source: 'Essay (1500 words) due 12 December (20%).' },
      { id: 'd8', title: 'Final exam', course: 'Statistics', date: 'Mon 15 Dec', time: '9:00\u00a0am', weight: '40%', page: 'p.\u00a01',
        source: 'Final exam: Monday 15 December, 9:00\u00a0am (40%).' },
    ],
  },

  /* Screen 6a: "I'm stuck" helper. One scripted answer per blocker. */
  stuck: {
    big: {
      label: 'Too big',
      reply: 'Let’s make it smaller. Forget the whole step for now. Just do this:',
      step: { title: 'Open the brief and read only the marking rubric', min: 5 },
      because: 'You said the step feels too big, so this one is half the size.',
    },
    unclear: {
      label: 'Brief is unclear',
      reply: 'Here is the brief in plain words. Check it against the real brief: I can get things wrong.',
      plain: [
        'Write up the enzyme experiment you did in Week 5.',
        'It needs 5 parts: introduction, methods, results (with 2 or more graphs), discussion and references.',
        'About 2000 words. Hand it in on the LMS by Thursday, 11:59\u00a0pm.',
      ],
      gap: 'One thing the brief doesn’t say: whether the 2000 words include the reference list.',
      question: 'Hello, for the enzyme lab report, does the 2000-word limit include the reference list? Thank you.',
      because: 'You said the brief is unclear, so I restated it and found the part that is actually missing.',
    },
    time: {
      label: 'No time',
      reply: 'Only have a few minutes? Here is a 5-minute version you can do now. The rest moves to your next free slot.',
      step: { title: 'Highlight just one must-do in the brief', min: 5 },
      because: 'You said you have no time, so I made it fit 5 minutes and kept the plan on track.',
    },
    energy: {
      label: 'No energy',
      reply: 'Low energy is normal after a long day. Try a 5-minute starter:',
      step: { title: 'Open the brief and just read the headings', min: 5 },
      because: 'You said you have no energy, so this needs no thinking, only opening and reading.',
    },
  },
  /* Typed only (no button of its own): the most common thing students type (test P9) */
  /* Names for the two halves when a step is split (P6) */
  splitNames: {
    s1: ['Read the brief', 'Highlight the 3 must‑dos'],
    s2: ['Collect your data', 'Make the graphs'],
    s3: ['List the section headings', 'Add 2–3 points under each heading'],
    s4: ['Write the methods', 'Write the results'],
    s5: ['Draft the discussion', 'Revise the discussion'],
    s6: ['Add the references', 'Proofread the report'],
  },
  stuckTyped: {
    focus: {
      label: 'Can’t focus',
      reply: 'Focus comes after you start, not before. Put your phone in another room and try one tiny step:',
      step: { title: 'Open the brief and just read the headings', min: 5 },
      because: 'You said you can’t focus, so this is short enough to finish before your mind wanders.',
    },
  },

  /* Screen 6b: the AI boundary. The AI plans and coaches; it never writes the work. */
  boundary: {
    reply: 'I can’t write work you’ll hand in as yours. That part has to come from you, and it’s how you learn it. But I can help you start it:',
    step: { title: 'List 3 things your introduction must say', min: 10 },
    because: 'The work you submit has to be your own. Unstuck plans and coaches, but never writes it.',
  },
};

/* What a typed message says is blocking the student (screen 6a). Scripted keyword rules, not a real
   classifier. Redesign (Task 7, test P9): before, nothing typed was understood, not even the box's own
   example "I can't focus". Returns a key of U.DATA.stuck or U.DATA.stuckTyped, or null. */
U.matchBlocker = function (text) {
  const t = String(text).toLowerCase().replace(/[’‘]/g, "'");
  const rules = [
    ['big', /\btoo (big|much|long|hard)\b|overwhelm|\bhuge\b|so much to do|don'?t know (where|how) to (start|begin)|where (do i|to|should i) (start|begin)|\bscared\b|\bstress/],
    ['unclear', /unclear|confus|don'?t (understand|get)|do not (understand|get)|not sure what|what (does|do) .*\b(mean|want)|\binstructions?\b|\bbrief\b|\brubric\b|requirements?/],
    ['focus', /\bfocus|concentrat|distract|my phone|\bscroll|mind (keeps|wanders|is wandering)/],
    ['energy', /\btired\b|exhaust|sleepy|no energy|low energy|\bdrained\b|burn(ed|t)? ?out|motivat|\blazy\b|can'?t be bothered|don'?t feel like|don'?t want to/],
    ['time', /no time|not enough time|\bbusy\b|work all day|\bmy shift\b|running out of time|only have \d+|\bno spare\b/],
  ];
  const hit = rules.find(([, re]) => re.test(t));
  return hit ? hit[0] : null;
};

/* Requests that ask the AI to produce the work itself (screen 6b). Scripted, not a real classifier. */
U.isWriteRequest = function (text) {
  const t = String(text).toLowerCase();
  // Asking how to do it yourself is fine: "how do I write my intro?" is not a request for the AI to write it
  if (/\bhow (do|can|should) i\b|\bhow to\b|\bhelp me (understand|start|plan|organi[sz]e)\b|\bwhat (should|do) i\b/.test(t)) return false;
  const verb = /\b(write|do|finish|draft|complete|generate|make|create|paraphrase|rewrite)\b/;
  const thing = /\b(intro|introduction|essay|report|discussion|conclusion|paragraph|assignment|section|abstract|methods|results|homework|it|this)\b/;
  const forMe = /\b(for me|my|me a)\b/;
  return verb.test(t) && thing.test(t) && (forMe.test(t) || /\b(write|draft)\b/.test(t));
};
