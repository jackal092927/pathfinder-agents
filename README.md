# Pathfinder

**A multi-agent research and learning pathway planner with an optional, AI-guided Research Circle.**

Pathfinder turns a student's broad goal—such as “I want to explore AI for education this semester”—into a realistic, reviewable action plan. Instead of asking one model for a generic answer, Pathfinder gives several specialized agents distinct responsibilities, lets them challenge one another's assumptions, and synthesizes their work into one coherent pathway. A student can also enable a Research Circle that places the plan into a structured, explicitly synthetic peer discussion before it is shared with a mentor.

Built for the **Education** track of [OpenAI Build Week](https://openai.devpost.com/).

**[Try the interactive demo](https://jackal092927.github.io/pathfinder-agents/)** · [Submission materials](docs/DEVPOST_SUBMISSION.md)

## Demo videos

### Latest product demo

[![Watch the Pathfinder Research Circle updated product demo](docs/assets/pathfinder-research-circle-demo.png)](https://youtu.be/0Ulrd_lnjSA)

*Post-deadline product update — click the preview to watch the Research Circle demo on YouTube.*

**Official Build Week submission demo (submitted July 21, 2026):** [Watch the submitted demo](https://youtu.be/hoB5-kQkIrk)

## Why Pathfinder

Students often know the direction they want to move in but not the next concrete step. Useful guidance is scattered across course catalogs, research pages, advising resources, and informal advice. A single generated answer can sound confident while overlooking prerequisites, workload, or uncertainty.

Pathfinder is designed around a small “student success case conference.” Each agent examines the same goal through a different lens. The result is not an autonomous academic decision; it is a structured starting point a student can discuss with an instructor, mentor, or advisor.

## What the demo does

1. A student provides a goal, current background, weekly time budget, and constraints.
2. Three specialist agents work in parallel on goal framing, path design, and feasibility.
3. A final synthesizer reconciles their structured contributions.
4. The app produces a student-friendly pathway with milestones, immediate next actions, and items that require human confirmation.
5. If the student enables the Research Circle, the app adds three synthetic peer perspectives, an AI facilitator prompt, and a shared collaboration brief.

The output is intentionally practical: students should leave with something they can begin this week, not another wall of advice.

## Multi-agent collaboration

| Agent | Responsibility | Contribution to the final plan |
| --- | --- | --- |
| Goal Mapper | Interprets the student's goal, context, interests, and constraints | A clear success target and student-centered priorities |
| Path Scout | Sequences skills, milestones, and a manageable research direction | A realistic learning and project pathway |
| Feasibility & Safety Critic | Looks for overload, hidden prerequisites, unsupported assumptions, and risks | Revisions, caveats, and items to verify |
| Pathway Editor | Reconciles the three specialist reports | One coherent plan with immediate next steps |

This separation makes disagreement useful. The planner can propose an ambitious path, while the critic can reduce its scope or flag that an institutional detail must be confirmed by a person.

## Optional Research Circle

The Research Circle is a guided collaboration prototype layered on top of the completed plan. It is optional: disabling **Add a Research Circle** preserves the original individual planning flow. When enabled, it displays three fictional peer roles, each visibly labeled as a synthetic student:

| Synthetic peer role | Contribution to the ledger |
| --- | --- |
| Question Framer | Turns the first move into a bounded working question |
| Evidence Scout | Identifies an evidence or public-resource lead from the plan |
| Critical Reviewer | Adds a constructive challenge based on a guardrail or scope boundary |

Their Question, Evidence, and Challenge entries appear in a numbered discussion ledger. An AI facilitator prompt asks the group to examine an unresolved question and name evidence that could change its mind. Alongside the ledger, a working brief keeps three things distinct: working agreements, open questions that still require judgment, and next-owner assignments derived from the four-week plan.

The current student can add a Question, Evidence, Challenge, or Connection to the ledger. That note is held only in the current browser-page session, is included when the plan is copied, and is cleared by a reload or a new run. Adding it does not trigger another model call or automatically rewrite the shared brief; the interface marks that human synthesis is still required.

This is an interaction model for future student collaboration, not a claim of deployed multiplayer infrastructure. The prototype has no real student accounts, shared rooms, invitations, real-time synchronization, or cross-session persistence.

## Architecture

```mermaid
flowchart LR
    A["Student goal and constraints"] --> B["Orchestrator"]
    B --> C["Goal Mapper"]
    B --> D["Path Scout"]
    B --> E["Feasibility and Safety Critic"]
    C --> G["Pathway Editor"]
    D --> G
    E --> G
    G --> H["Research Launch Plan"]
    H --> I{"Research Circle enabled?"}
    I -->|No| J["Individual plan"]
    I -->|Yes| K["Synthetic Question / Evidence / Challenge ledger"]
    K --> L["Facilitator prompt and shared brief"]
    L --> M["Session-local student contribution"]
```

The browser renders the student intake, agent activity, plan, and optional Circle. `POST /api/plan` runs three GPT-5.6 Terra specialist calls in parallel, then performs one structured-output synthesis call. When the request includes `collaborationMode: "circle"`, the response also receives a structured synthetic Circle derived from the synthesized plan; legacy requests remain unchanged. A zero-dependency Node server keeps the OpenAI API key away from the browser, serves the static experience, and exposes `GET /api/health` for a quick readiness check. If no key is present or the upstream API is unavailable, a clearly labeled deterministic demo mode preserves a testable UI flow without pretending a live model ran.

## Run locally

### Prerequisites

- Node.js 22
- An OpenAI API key with access to GPT-5.6 Terra for live mode

### Setup

The project has no package dependencies. Export your key and start the server:

```bash
export OPENAI_API_KEY="your_api_key_here"
npm run dev
```

`node server.mjs` is the equivalent direct command.

Open [http://localhost:3000](http://localhost:3000). You can set a different port with `PORT=4000 node server.mjs`.

For UI-only evaluation, `node server.mjs` without a key uses the visibly labeled deterministic demo mode. Use a live key and confirm **Live GPT-5.6 Terra** mode before recording or evaluating the model workflow. Use the included sample profile or another synthetic student scenario; do not enter protected student records or other sensitive information.

Run the zero-dependency smoke checks in a second terminal:

```bash
node tests/smoke.mjs
```

## Sample scenario

Use this synthetic profile for a quick evaluation:

- **Goal:** Explore a small AI-for-education research project this semester and prepare to approach a faculty mentor.
- **Background:** Introductory Python, one statistics course, no prior research experience.
- **Time available:** 5 hours per week for a 4-week launch sprint.
- **Constraints:** Needs a low-cost plan and a first deliverable within two weeks.

A useful run should produce a scoped first project, sequenced weekly milestones, realistic cautions, questions to confirm with a mentor, and a concrete action the student can take immediately. With the Research Circle enabled, it should also show three explicitly synthetic peer roles, one Question/Evidence/Challenge sequence, a facilitator prompt, a working brief, and a student-added ledger entry that remains local to the current session.

## Deploy

The repository includes a Vercel-compatible handler at `api/plan.mjs` and static files in `public/`. To deploy:

1. Import the repository into Vercel.
2. Add `OPENAI_API_KEY` as an encrypted environment variable.
3. Deploy and test one complete planning run.
4. Never place the API key in a browser-exposed environment variable or commit it to the repository.

Deployment is optional for local judging; the repository contains the setup path needed to run the project.

The [GitHub Pages link](https://jackal092927.github.io/pathfinder-agents/) is a clearly labeled deterministic product demo because static hosting cannot protect an API key or run the server-side orchestration. Use local live mode to evaluate or record the GPT-5.6 workflow.

## How Codex and GPT-5.6 were used

### Codex during development

Codex accelerated the implementation loop: it helped scaffold the app, translate the product concept into agent roles and structured interfaces, implement the orchestration and UI, find integration issues, test the runnable flow, and prepare the submission documentation. The human builder retained the key product decisions: the student audience, the case-conference metaphor, the safety boundary, what each agent is accountable for, and what constitutes a useful final plan.

### GPT-5.6 at runtime

GPT-5.6 Terra powers the reasoning inside the live agent workflow. The Goal Mapper, Path Scout, and Feasibility & Safety Critic receive the same student context but different objectives and run in parallel. A fourth model call—the Pathway Editor stage—uses structured output to synthesize their contributions into one pathway. This is more than several differently worded chatbot responses: the specialists have complementary responsibilities, and the critic's findings can change the synthesized plan.

The Build Week demonstration should be run in the interface's live GPT-5.6 Terra mode, not deterministic demo mode.

## Safety, privacy, and responsible use

- Pathfinder is an educational planning aid, not an academic advisor, counselor, admissions officer, accessibility office, or immigration/legal service.
- The interface asks for goals and constraints, not student IDs, grades, medical information, or protected education records.
- The demo uses synthetic data and does not require institutional system access.
- Research Circle peer names and contributions are explicitly synthetic; they do not represent real classmates or a live group discussion.
- Recommendations that depend on current courses, policies, faculty availability, or campus services are marked for human verification.
- The critic is instructed to surface uncertainty and workload risk rather than invent missing facts.
- Students remain in control: the plan and Circle brief are drafts to edit and discuss with a trusted human.

## Current limitations

- The demo does not authenticate users or connect to a student information system.
- The Research Circle does not yet support real classmates, invitations, comments between devices, real-time synchronization, or persistent rooms. User-added contributions live only in the current page session.
- Synthetic Circle entries and the facilitator prompt are scaffolds derived from the plan; they are not evidence of a real student consensus.
- It does not claim that suggested opportunities, policies, or people are currently available.
- It does not replace source-grounded retrieval from an institution's official catalog and resource pages.
- Agent specialization improves coverage and inspectability, but it does not eliminate model error.

## Why it fits the judging criteria

- **Technological implementation:** a real, runnable multi-agent workflow with distinct prompts, structured handoffs, critique, and synthesis.
- **Design:** one focused student journey from uncertainty to an actionable, readable plan, with an optional structured peer-discussion layer.
- **Potential impact:** makes research and self-directed learning more approachable while modeling how students can question, source, challenge, and divide the next work.
- **Quality of the idea:** connects two accountable collaboration patterns: an AI specialist case conference and a student-led Research Circle that preserves unresolved questions rather than manufacturing consensus.

## Repository guide

- `server.mjs` — zero-dependency local Node server
- `api/plan.mjs` — Vercel-compatible server-side model orchestration
- `public/` — browser experience and static assets
- `tests/smoke.mjs` — zero-dependency end-to-end API smoke test
- `docs/DEVPOST_SUBMISSION.md` — copy-ready submission text
- `docs/DEMO_SCRIPT.md` — a recording script under three minutes
- `docs/YOUTUBE_UPLOAD.md` — copy-ready public-video title and description
- `docs/SUBMISSION_CHECKLIST.md` — final submission checklist

## Status

Pathfinder is a Build Week prototype. It is intentionally narrow, uses synthetic student data, and demonstrates the complete path from student intake to a multi-agent research launch plan and optional synthetic Research Circle. It does not yet provide a persistent, authenticated multi-student platform.
