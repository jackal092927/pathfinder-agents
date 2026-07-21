# Pathfinder — judging evidence

Pathfinder turns a student's vague research goal into a feasible, reviewable launch plan through a transparent multi-agent case conference.

This document is a capture checklist for the demo video and screenshots. The four headings below use the equally weighted criteria in the [OpenAI Build Week official rules](https://openai.devpost.com/rules).

## Stage-one viability

| Requirement | Evidence to show |
| --- | --- |
| Education track | Start with a student who wants to begin undergraduate research but does not know how to turn an interest into a first project. |
| Required tools | Say in the audio that Codex was the engineering collaborator and that GPT-5.6 powers the role-based reasoning when an API key is configured. Show the model/mode disclosure in the product. |
| Working project | Complete one uninterrupted run from student input to the final launch plan. Do not rely on slides alone. |

## 1. Technological Implementation

Official question: How thoroughly and skillfully does the project use Codex, and is the implementation working and non-trivial?

Visible evidence:

- Submit one student brief and show the agent activity rather than only the final prose.
- Keep the distinct specialist roles visible: Goal Mapper, Path Scout, and Feasibility & Safety Critic.
- Show that the agents contribute different findings: a measurable first target, low-friction opportunity categories, and feasibility/safety checks.
- Show the synthesis step reconciling those findings into one structured plan, including at least one constraint or caveat raised by the Feasibility & Safety Critic.
- In the narration, identify one product decision made by the human builder and one implementation area accelerated by Codex.

Strong one-line narration:

> Codex helped me build and test the full product under the Build Week deadline; GPT-5.6 performs the specialist reasoning and synthesis instead of producing one undifferentiated chatbot answer.

Repository evidence for judges:

- A zero-dependency smoke test sends a realistic student brief to the local endpoint and validates the returned plan.
- The server exposes one clear generation boundary, making the live model path and deterministic demo fallback testable through the same contract.
- The commit history and required Codex `/feedback` session ID establish when and how the project was built.

## 2. Design

Official question: Is this a complete, coherent product experience rather than a technical proof of concept?

Visible evidence:

- Begin on the student-facing intake, with a realistic example already filled in or entered quickly.
- Show a legible progression from brief, to agent case conference, to one consolidated deliverable.
- Pause on the final plan long enough to show that it is scannable: recommended project, immediate next steps, weekly milestones, resources, and questions to take to a human mentor.
- Show that uncertainty is communicated as a product feature: assumptions and items to verify should be clearly separated from recommendations.
- If time permits, show the page at a narrow width to demonstrate that the experience remains usable on a student laptop or phone.

The design story is: one anxious, open-ended question becomes one calm, actionable artifact without forcing the student to manage several chat windows.

## 3. Potential Impact

Official question: Does the project credibly solve a specific real problem for a real audience?

Audience and problem:

- Primary audience: undergraduates, especially first-generation and transfer students, who want to explore research but lack an informal map of how to begin.
- Concrete problem: “I am interested in a topic” is far from “I have a feasible first project, a learning sequence, and a useful question for a mentor.”
- Current failure mode: generic AI advice can be ambitious, ungrounded, and difficult to act on; limited advising time is then spent rebuilding context.

Visible evidence:

- Use a constrained student profile: limited prior experience, a fixed number of hours per week, and a concrete interest.
- Point to the plan's short first action and bounded timeline, not just its long-term aspiration.
- Point to the Feasibility & Safety Critic and advisor questions as evidence that the product supports human advising instead of pretending to replace it.
- State that the demo uses synthetic student data and public/example resources; no protected student record is required.

Credible impact claim:

> Pathfinder helps a student arrive at office hours with a feasible starting plan and better questions, so scarce mentor time can focus on judgment and relationships.

## 4. Quality of the Idea

Official question: Is the concept creative, novel, and meaningfully different from existing ideas?

Visible evidence:

- Contrast the case conference with a generic “ask a chatbot” interaction: the product exposes specialist perspectives and their reconciliation.
- Highlight constructive disagreement. A promising research direction must survive a separate feasibility review before it becomes the recommendation.
- Highlight the output boundary: the system produces a research-launch artifact with decisions, milestones, caveats, and mentor questions—not an endless chat transcript.
- Highlight the collaboration model: multiple agents improve one student plan; they are not decorative personas generating parallel copies of the same answer.

Memorable differentiator:

> It is a research advising case conference in your browser, designed to prepare—not replace—the conversation with a human mentor.

## Recommended 100-second evidence sequence

| Time | What the judge sees | Criterion supported |
| --- | --- | --- |
| 0:00–0:12 | The student problem and the promise | Potential Impact |
| 0:12–0:27 | A constrained synthetic student brief is submitted | Design, Impact |
| 0:27–0:48 | Three specialist agents contribute distinct reasoning | Technological Implementation, Idea |
| 0:48–1:08 | Feasibility & Safety Critic flags constraints and synthesis resolves them | Technological Implementation, Idea |
| 1:08–1:28 | Final project, milestones, next action, caveats, and mentor questions | Design, Impact |
| 1:28–1:40 | Codex/GPT-5.6 build story and repository/test disclosure | Technological Implementation |

## Accuracy and safety guardrails for the submission

- Do not imply affiliation with or endorsement by Fresno State or OpenAI.
- Do not describe example links or synthetic content as verified institutional guidance.
- Do not claim that the product replaces faculty, academic advisers, accessibility staff, mental-health professionals, or immigration advisers.
- Do not use a real student's personal information in the demo.
- If the live API is unavailable while recording, clearly label the deterministic path as Demo Mode; do not imply that a prerecorded fixture is a live GPT-5.6 response.

## Final capture check

- [ ] One continuous working run is visible.
- [ ] Audio explicitly covers both what was built and how Codex and GPT-5.6 were used.
- [ ] At least two distinct agent contributions are readable.
- [ ] A Feasibility & Safety Critic caveat is readable.
- [ ] The final plan contains a next action, milestones, and human-mentor questions.
- [ ] The video is under three minutes and publicly viewable on YouTube.
- [ ] No private student data, copyrighted music, or unauthorized third-party branding appears.
