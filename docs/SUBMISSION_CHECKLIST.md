# Build Week Submission Checklist

Official deadline: **Tuesday, July 21, 2026 at 5:00 PM Pacific / 8:00 PM Eastern.** Official requirements: [OpenAI Build Week on Devpost](https://openai.devpost.com/).

## Fill these first

- **Repository:** https://github.com/jackal092927/pathfinder-agents
- **Working demo:** https://jackal092927.github.io/pathfinder-agents/ (deterministic public UI; live GPT-5.6 setup in README)
- **Public YouTube video:** https://youtu.be/hoB5-kQkIrk
- **Codex `/feedback` Session ID:** 019f870c-54f5-7a02-91fb-4284a18eb9b6
- **Devpost project page:** https://devpost.com/software/pathfinder-w8qbuk
- **Submitter/team name:** Jackal X. (individual)

## 1. Working project

- [ ] Install from a fresh checkout using the README instructions.
- [ ] Confirm the app opens without relying on an uncommitted local file.
- [x] Confirm a full synthetic profile run reaches a final plan.
- [x] Confirm the interface reports `mode: live` / **Live GPT-5.6 Terra** for the recorded demonstration, not deterministic demo mode.
- [x] Confirm the API key is server-side and absent from source, browser output, screenshots, and commit history.
- [x] Confirm loading, empty-input, and API-error states are understandable.
- [x] Confirm no real student information is used.

## 2. Repository

- [x] Push the latest tested commit.
- [ ] Choose one accepted access path:
  - [x] Make the repository public and include an appropriate license; **or**
  - [ ] Keep it private and share it with `testing@devpost.com` and `build-week-event@openai.com`.
- [ ] Verify the repository URL in a private/incognito browser window.
- [x] Confirm the README includes zero-dependency Node 22 setup, sample data, run instructions, Codex's role, key human decisions, and GPT-5.6 Terra's role.
- [x] Remove any inaccurate technology, feature, or deployment claim from the README and Devpost copy.
- [x] Confirm `.env`, `.env.local`, API keys, and private files are ignored.

## 3. Demo video

- [x] Generate a 1080p video at `output/video/pathfinder-demo.mp4` with disclosed AI narration.
- [x] Follow `docs/DEMO_SCRIPT.md` and record the working project.
- [x] Keep the video below 3:00.
- [x] Show the project actually running, not only slides or mockups.
- [x] Explain in the audio how **Codex** was used.
- [x] Explain in the audio how **GPT-5.6** was used.
- [x] Verify no keys, personal information, notifications, or private tabs are visible.
- [x] Upload to YouTube and set visibility to **Public**.
- [ ] Watch the uploaded version once and verify audio, legibility, and duration.
- [ ] Open the video URL in a private/incognito window.

## 4. Codex evidence

- [ ] In the Codex session where most core functionality was built, run `/feedback`.
- [ ] Copy the returned Session ID exactly.
- [ ] Paste it into the Devpost field.
- [ ] Keep the session ID in the placeholder at the top of this checklist for recovery.

## 5. Devpost form

- [ ] Join/sign in to the OpenAI Build Week challenge.
- [ ] Create or open the Pathfinder submission.
- [ ] Select the **Education** category.
- [ ] Copy the polished sections from `docs/DEVPOST_SUBMISSION.md`.
- [ ] Add the repository URL.
- [ ] Add the working demo URL if available; otherwise ensure local judging steps are complete.
- [x] Add the public YouTube URL.
- [x] Add the Codex `/feedback` Session ID.
- [ ] List technologies exactly as used in the final repository.
- [ ] Add team members only with their correct Devpost accounts.
- [ ] Check every required consent, eligibility, and official-rules field yourself.

## 6. Final five-minute audit

- [ ] Project name is consistently **Pathfinder**.
- [ ] Category is consistently **Education**.
- [ ] The description says what works now; future ideas appear only under “What's next.”
- [ ] No text claims that the project is deployed, submitted, institutionally approved, or tested with students unless that is true.
- [ ] Repository, demo, and video links open without your logged-in session.
- [x] Save the Devpost draft.
- [x] Click the final **Submit** button before the deadline.
- [x] Confirm Devpost shows a submitted state, not merely a saved draft.
- [ ] Save a screenshot or confirmation URL for your records.
