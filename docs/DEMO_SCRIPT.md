# Pathfinder Demo Script

**Target length:** 2:20–2:40. The Build Week requirement is a public YouTube video under three minutes. Record the working product, keep the pointer visible, and speak the words **Codex** and **GPT-5.6** clearly in the audio.

## Before recording

- Use the synthetic profile from the README; do not show real student data, email, API keys, browser bookmarks, or notifications.
- Close unrelated windows and increase browser zoom enough for the output to be readable in the video.
- Start from a clean intake screen and verify one complete run immediately before recording.
- If the deployed demo is not ready, record the local app. The repository can provide judging instructions.
- Keep the final YouTube visibility set to **Public**, not Unlisted, unless the submission page explicitly accepts Unlisted.

## Spoken script and screen actions

### 0:00–0:18 — The problem

**Screen:** Pathfinder landing page.

**Say:**

“A student can be excited about research and still have no idea what to do on Monday. Guidance is scattered, and a one-shot AI answer can miss prerequisites or produce an unrealistic plan. Pathfinder is a multi-agent research and learning pathway planner that turns that uncertainty into a concrete first path.”

### 0:18–0:42 — Student intake

**Screen:** Fill or reveal the sample profile: AI for education, introductory Python and statistics, five hours per week, a four-week launch sprint, low cost, first deliverable in two weeks.

**Say:**

“The student gives Pathfinder a goal, current background, time budget, and constraints. This demo uses a synthetic profile and does not need grades, a student ID, or access to a university system.”

**Action:** Click the button that starts the planning run.

### 0:42–1:15 — Multi-agent collaboration

**Screen:** Show the agent activity/progress area. Pause briefly on each role.

**Say:**

“Instead of asking one model for generic advice, Pathfinder runs three specialized GPT-5.6 Terra agents in parallel. The Goal Mapper clarifies what success means for this student. The Path Scout sequences skills, milestones, and a small research direction. The Feasibility and Safety Critic checks workload, hidden prerequisites, and unsupported assumptions. A fourth GPT-5.6 Terra call, shown here as the Pathway Editor, synthesizes their work into one plan.”

### 1:15–1:57 — The result

**Screen:** Scroll through the completed Research Launch Plan. Point to the first deliverable, weekly milestones, risks/caveats, and next action.

**Say:**

“The result is not a stack of chat responses. It is one student-facing pathway. Here is a scoped first deliverable, a realistic four-week sequence, and an immediate action the student can take. The critic also preserves uncertainty by separating recommendations from details that need confirmation with a mentor or official source.”

### 1:57–2:24 — How it was built

**Screen:** Show the app and, if helpful, briefly switch to the architecture diagram in the README. Do not spend time scrolling through code.

**Say:**

“GPT-5.6 Terra powers the role-specific reasoning, critique, and structured synthesis at runtime. I used Codex throughout the build to scaffold the product, define structured handoffs between agents, implement and debug the end-to-end flow, and test the final experience. I made the key product decisions about the student audience, agent responsibilities, and safety boundaries.”

### 2:24–2:38 — Close

**Screen:** Return to the finished plan and project name.

**Say:**

“Pathfinder makes the first step into research more legible, especially for students who do not yet know what to ask. It supports a conversation with an educator; it does not replace one.”

## Recording check

Before uploading, watch the exported video once at normal speed and confirm:

- Total duration is **less than 3:00**.
- The app visibly completes a real run.
- The interface identifies the result as **Live GPT-5.6 Terra**, not deterministic demo mode.
- The final plan is readable for at least several seconds.
- The audio explicitly explains the use of both **Codex** and **GPT-5.6**.
- No secrets, personal information, or unrelated notifications appear.
