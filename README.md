# Unstuck prototype (Task 5)

A high-fidelity HTML/CSS/JavaScript prototype. The AI is **scripted**: every participant sees the same sample semester and the same AI output, including the planted test issues ([scope](../docs/scope.md)). Nothing is sent over the network; state is kept only in the browser (localStorage).

## Usability test mode

For Task 6, run `python3 testing/test-server.py` and send participants `http://<laptop address>:8316/?reset#/test`. See [testing/test-kit.md](../testing/test-kit.md).

## Run it
Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8316 --bind 127.0.0.1 --directory prototype
```

Then go to http://localhost:8316.

- **Reset for the next test participant:** open `index.html?reset` (or `http://localhost:8316/?reset`). This clears all saved state and starts at Welcome. To start a task on a given screen, add its route, e.g. `?reset#/steps` or `?reset#/plan`.
- **Timing for G1** (time to start): every action is stored with a timestamp in `U.state.events`. `open` is the first event; `start` is the moment the participant presses Start. Settings → "For the test moderator" shows the G1 time and copies the log.

## What's built (all screens, 2026-11-28)

| Screen | Route | Status |
|---|---|---|
| 1 Welcome & privacy | `#/welcome` | ✅ Sketch C7. Continue privately or create a mock account (FR1); what is stored, in plain words; a tick to agree that the AI can be wrong. Shown on the first visit to the bare address |
| 2 Import deadlines | `#/deadlines` | ✅ Sketch C1. Upload the syllabus (or "Try the sample syllabus"), paste its text, or take a photo. **Loading**, **review**, **error** (the photo is too blurry: paste or upload instead) and **done** (the deadlines list). Each deadline shows the line it came from and gets one tick; tap it to edit or reject. One press of "Add all 8 deadlines" adds them (with Undo). **Uncertain:** the Week 7 quiz has no day, so the AI asks (Mon 1 Dec, Wed 3 Dec or not sure) and "Accept" waits for the answer |
| 3 Availability | `#/availability` | ✅ Classes, work hours, study block length and best study times; the week drawn as seven columns of time. Plan, Make it smaller and Today use it (FR9). Free time scales with these choices |
| 4 Make it smaller | `#/steps` | ✅ All 6 AI steps fit on one phone screen (390 × 844). Each step's bar is as long as its time, and the total is drawn against the free time. **One action per step on the screen: a tick to accept it.** Tapping a step opens its sheet: change the time, why, make it even smaller (step 1), edit, split, remove, feedback. **Planted issue 2:** step 5's tick is an amber "?", and the AI's question "Is 4 h right for step 5?" sits right under the step (as on Import) with "Yes, 4 h" and "Change time"; "Accept all" moves you to it until it is answered. "⋯" holds why these steps, make a new set (asks first if you made changes, with Undo) and feedback |
| 5 Plan | `#/plan` | ✅ Sketch C3. Blocks by day around hatched classes and work, one tick per block; a block's sheet has why, move to a free time, remove, feedback. **Planted issue 3:** the Wednesday block is during the work shift; the AI flags it under the block ("Move it to 9:30 pm, after work?" with Move / Keep) and approving waits for the answer. The student's other deadlines that week (e.g. the week 7 quiz) are shown on their day. **Safe failure:** if the steps need more time than is free, it offers more study time, shorter steps or a drafted message asking the instructor for more time. Undo everywhere |
| 6 Today: start | `#/today` | ✅ One step with an AI label and a "Why now" line; **one main action, Start**, with Done and Not now under it and "I'm stuck" as a link; Not now opens a sheet (later today / tomorrow / skip) with a "replanning" state and Undo; timer (pause, +5 min, I'm done, stop); "That's all for today"; the assignment's progress as one bar |
| 6a I'm stuck | sheet from Today | ✅ Too big / Brief is unclear / No time / No energy, each with its own scripted help, a reason and feedback; "Brief is unclear" restates the brief, flags what's missing and drafts an editable question for the instructor; free text that isn't understood gets a clarifying question |
| 6b AI boundary | I'm stuck and Quick add | ✅ "Write my intro for me" (and similar) → a kind refusal with the reason, a 10-minute starter, and "Refused by mistake? Report a problem" |
| Quick add with voice | **+** in the top bar of Today and Plan | ✅ Type or say a deadline ("lab report due next Friday"); the AI shows how it read it before anything is added, asks for a day when it finds none, and refuses requests to write the work. The mic uses the browser's speech recognition (Chrome) and falls back to typing with a clear message. A note says voice may send audio online |
| 7 Settings (was My data) | `#/settings` | ✅ Text size (normal / large), your week, what the AI will and won't do, report a problem and your reports, and **Delete everything** (asks first, can't be undone, starts again at Welcome) |

On every AI item: a plain text **AI label** ("AI suggestion", "AI reply"), a **reason**, **Helpful? 👍 👎** and **Report a problem** (FR8; reports stay on the device and are never used for training). A report opened from a sheet returns you to that sheet.

## Visual design (v4 "Timeline", 2026-11-28)
History: v1 was plain; v2 was "ink on paper, one highlighter"; v3 was "dark and sleek" (violet/cyan glow on glass). The student found v3 too packed and too much like every other AI app. Three new directions were built as the "Make it smaller" screen at 390 × 844 (`directions/`, screenshots in `directions/shots/`): **A calm list**, **B timeline**, **C warm dark**. The student chose **B**. The directions were made with the design-taste-frontend skill and checked with playwright-cli; each rebuilt screen was then reviewed against the Web Interface Guidelines (web-design-guidelines skill) and the findings fixed.

| Token | Value | Meaning |
|---|---|---|
| Page | `#fbfaf8` (sheets `#ffffff`) | background; no cards, no glass |
| Ink | `#17171b` | text and the one filled button per view |
| Cobalt | `#1f4fd6` | accepted steps, the step to start with, time bars, links, focus |
| Amber | bars `#d48a12`, text `#8a5300` on `#fbefd8` | **only** where the AI is unsure and needs your answer (planted issue 2) |
| Red | `#b3261e` | remove, and a plan that doesn't fit |

- **Type:** Newsreader (serif) for titles and figures; Atkinson Hyperlegible Next for text (designed by the Braille Institute for low-vision readers). Both are self-hosted in `fonts/` under the SIL Open Font License, so the prototype works offline during tests.
- **Time is drawn:** every step has a bar as long as its time, and the total is drawn against the free time. Underestimating time was the top barrier in the survey (9 of 19), and the long amber bar makes the 4 h estimate easy to notice.
- **Calm:** no boxes inside boxes; steps hang on one thin line; one main action per step and per screen; secondary actions live in a sheet.
- **The AI is marked by a text label**, never by a glow, a gradient or sparkle icons.
- **Chosen options** (block length, study times, text size) are cobalt tint with a cobalt border, never ink: ink fill is only for the one main button.
- **Toasts belong to their screen:** moving to another screen clears a toast, so Undo never acts on another screen's change.
- **Motion only in answer to an action:** today's step rises in when it changes, sheets slide up, ticks fill. All of it is off with `prefers-reduced-motion`.
- **Contrast (WCAG AA):** ink on page 17.1 : 1, muted text 6.1 : 1, cobalt 6.4 : 1, white on cobalt 6.7 : 1, amber text on its tint 5.6 : 1, red 6.5 : 1, placeholder 4.6 : 1.
- **Accessibility:** semantic buttons and links, visible focus, skip link, focus moves to the heading on every screen change, sheets are modal dialogs with a focus trap, Escape and a stack (a report opened from a sheet returns to it), live-region announcements, toasts that wait while focused or hovered, 44 px touch targets, non-breaking spaces between numbers and units, and a larger-text mode (Settings → Text size).
- **Layout:** mobile-first with a bottom tab bar (Today, Plan, Deadlines, Settings); at 900 px and wider, a side navigation and sheets as centred dialogs (checked at 390 px and 1280 px). Screenshots of every rebuilt screen are in `screens/`.
- **Light only:** there is no dark variant.
- **Dates:** the sample semester is fictional and its weekdays follow one fixed calendar (Friday 28 November is "today"); dates and times are written out in English rather than formatted for the device's locale, so every participant sees the same thing.

## Files
- `index.html`: page shell
- `css/styles.css`: visual style (colour tokens, components)
- `fonts/`: the two typefaces and their OFL licences
- `js/data.js`: the scripted sample data and AI responses
- `js/app.js`: state, undo, router, dialogs, toasts, shared feedback row
- `js/welcome.js`, `js/deadlines.js`, `js/availability.js`, `js/steps.js`, `js/plan.js`, `js/today.js`, `js/stuck.js`, `js/settings.js`: screens 1, 2, 3, 4, 5, 6, 6a/6b and 7
- `js/quickadd.js`: quick add with voice (on Today and Plan)
- `directions/`: the three style directions shown to the student on 2026-11-28 (static mock-ups, not part of the app)
- `screens/`: screenshots of every screen and its states at 390 × 844, and each screen at 1280 × 800
