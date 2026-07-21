# Devpost Submission Copy

Replace every bracketed placeholder before submitting. Keep links and status claims factual.

## Core fields

**Project name**

Pathfinder

**Tagline**

A multi-agent case conference that turns a student's research goal into a realistic learning pathway.

**Track**

Education

**Repository URL**

https://github.com/jackal092927/pathfinder-agents

**Demo / try-it URL**

https://jackal092927.github.io/pathfinder-agents/

The public URL is a clearly labeled deterministic interaction demo. Run the repository locally with `OPENAI_API_KEY` to evaluate the live GPT-5.6 Terra multi-agent workflow.

**Public YouTube video**

[ADD PUBLIC YOUTUBE URL]

**Codex `/feedback` Session ID**

[ADD SESSION ID FROM THE CODEX SESSION THAT BUILT MOST CORE FUNCTIONALITY]

## Short description

Pathfinder is a multi-agent research and learning pathway planner for students. A student describes a goal, background, time budget, and constraints. Three specialized GPT-5.6 Terra agents map the goal, scout a learning-and-research path, and critique feasibility and safety in parallel. A fourth model call synthesizes their work into one practical plan with milestones, immediate next steps, risks, and questions to verify with a human mentor.

## Inspiration

Many students are interested in research but do not know how to move from a broad interest to a manageable first project. The relevant guidance is fragmented, and students who are new to research may not yet know which questions to ask. One-shot AI advice can sound polished while overlooking prerequisites, workload, or uncertainty.

We designed Pathfinder around a “student success case conference”: several specialized perspectives contribute to the plan, a critic challenges unrealistic assumptions, and a synthesizer turns that discussion into an actionable pathway the student can review with a mentor or advisor.

## What it does

Pathfinder collects a small amount of non-sensitive context: the student's goal, background, available time, and constraints. It then runs a visible multi-agent workflow:

1. The Goal Mapper defines what success means for this student.
2. The Path Scout sequences skills, milestones, and a manageable research direction.
3. The Feasibility & Safety Critic identifies overload, missing prerequisites, unsupported assumptions, and details that require human confirmation.
4. The Pathway Editor reconciles those contributions into one Research Launch Plan.

The final result emphasizes what the student can do this week, what to do next, and what not to assume. It is a planning aid, not a replacement for an advisor or an institutional source of truth.

## How we built it

Pathfinder uses a browser-based student intake and results experience connected to a zero-dependency Node 22 server. `POST /api/plan` passes a shared student profile to three role-specific GPT-5.6 Terra agents in parallel, then gives their contributions to a fourth structured-output synthesis call. `GET /api/health` reports readiness. The UI distinguishes live model results from a deterministic fallback mode, makes the collaboration legible, and renders the result as a plan rather than a chat transcript.

Codex was part of the development workflow throughout: it helped scaffold the application, define structured contracts between the agents, implement the interface and orchestration, identify integration problems, test the end-to-end path, and prepare the documentation. The human builder made the key decisions about the audience, scope, safety boundaries, agent responsibilities, and product experience.

## Challenges we ran into

The hardest design problem was making “multi-agent” materially useful rather than decorative. If every agent simply answers the same question, the result is slower but not better. We gave each specialist a separate accountability and passed the feasibility critic's work into synthesis so its findings can change the final recommendation.

We also had to balance ambition with student safety. Pathfinder avoids pretending to know private student records or current institutional facts. It uses synthetic demo data, asks for minimal context, and flags details that should be confirmed with a faculty member, advisor, or official source.

## Accomplishments that we're proud of

- A complete journey from an uncertain student goal to an actionable plan.
- Agent roles that have different responsibilities and structured handoffs.
- A critique step that can narrow an overly ambitious pathway.
- A product experience that exposes collaboration without overwhelming the student with raw model output.
- A clear safety boundary for a high-trust education context.

## What we learned

Multi-agent systems are most useful when collaboration is designed around accountable perspectives, not the number of agents. A strong synthesis also needs visible uncertainty: the best educational plan is not the most confident one, but the one that distinguishes immediate actions from facts that require verification.

We also learned that product constraints improve model behavior. Asking for a first two-week deliverable, a weekly time budget, and explicit risks produces a more useful student plan than an open-ended request for “advice.”

## What's next for Pathfinder

- Add source-grounded retrieval from official course catalogs, faculty pages, and campus resource directories.
- Let a student compare two pathways and explain the tradeoffs.
- Add an advisor review mode with comments and student-controlled revisions.
- Evaluate plan quality with students and educators, including usefulness, workload realism, uncertainty calibration, and accessibility.
- Explore multilingual intake while keeping the final plan grounded in verified institutional sources.

## Built with

- Codex
- GPT-5.6 Terra
- OpenAI API
- JavaScript
- Node.js 22
- HTML / CSS

Remove or add technologies in this list to match the final repository exactly.

## Safety note

Pathfinder is a prototype educational planning aid. It should not be used for decisions involving academic standing, admissions, financial aid, disability accommodations, mental health, immigration, or other regulated/high-stakes matters. Students should verify institutional details with official sources and qualified people.
