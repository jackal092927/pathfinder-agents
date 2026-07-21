const form = document.querySelector("#case-form");
const goalInput = document.querySelector("#goal");
const goalCount = document.querySelector("#goal-count");
const submitButton = document.querySelector("#convene");
const loadExampleButton = document.querySelector("#load-example");
const conferenceTable = document.querySelector("#conference-table");
const runMode = document.querySelector("#run-mode");
const emptyState = document.querySelector("#empty-state");
const result = document.querySelector("#result");
const errorCard = document.querySelector("#error-card");
const copyButton = document.querySelector("#copy-plan");
const collaborationModeInput = document.querySelector("#collaboration-mode");
const circleSection = document.querySelector("#research-circle");
const circleStatus = document.querySelector("#circle-status");
const circleQuestion = document.querySelector("#circle-question");
const circleContributions = document.querySelector("#circle-contributions");
const circleCoachPrompt = document.querySelector("#circle-coach-prompt");
const circleAgreements = document.querySelector("#circle-agreements");
const circleOpenQuestions = document.querySelector("#circle-open-questions");
const circleAssignments = document.querySelector("#circle-assignments");
const circleForm = document.querySelector("#circle-form");
const circleKind = document.querySelector("#circle-kind");
const circleNote = document.querySelector("#circle-note");
const circleError = document.querySelector("#circle-error");

const agentCards = [...document.querySelectorAll(".agent-card")];
let lastPlanText = "";
let lastCircleText = "";
let activeCircle = null;
let sessionContributions = [];

const circleKindLabels = {
  proposal: "Question",
  question: "Question",
  "resource-lead": "Evidence",
  evidence: "Evidence",
  challenge: "Challenge",
  connection: "Connection",
};

const sample = {
  goal: "I’m a transfer student interested in AI and education. I want to finish a small first research project this semester and learn how to approach a faculty mentor.",
  level: "Undergraduate",
  time: "6 hours",
  skills: "Basic Python, one statistics course, curious about learning science",
  context: "First semester after transferring; commuting and working part-time",
};

function setInput(id, value) {
  const node = document.querySelector(`#${id}`);
  if (node) node.value = value;
}

function updateCount() {
  goalCount.textContent = goalInput.value.length;
}

function resetAgentCards() {
  agentCards.forEach((card) => {
    card.classList.remove("working", "complete");
    card.querySelector(".agent-state").textContent = "Ready";
  });
}

function setAgentState(index, state, label) {
  const card = agentCards[index];
  if (!card) return;
  card.classList.remove("working", "complete");
  if (state) card.classList.add(state);
  card.querySelector(".agent-state").textContent = label;
}

function beginConference() {
  resetAgentCards();
  result.hidden = true;
  errorCard.hidden = true;
  emptyState.hidden = true;
  conferenceTable.classList.add("running");
  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = "Team is reviewing the case…";
  runMode.className = "run-mode live";
  runMode.textContent = "Specialists working in parallel";
  setAgentState(0, "working", "Mapping");
  setAgentState(1, "working", "Scouting");
  setAgentState(2, "working", "Checking");
  setAgentState(3, "", "Waiting");
}

function finishConference(mode = "live", model = "GPT-5.6") {
  conferenceTable.classList.remove("running");
  agentCards.forEach((_, index) => setAgentState(index, "complete", "Complete"));
  submitButton.disabled = false;
  submitButton.querySelector("span").textContent = "Convene the advising team";
  runMode.className = `run-mode ${mode === "live" ? "live" : ""}`;
  runMode.textContent = mode === "live" ? `${model} • live case` : "Demo case • no student data stored";
}

function failConference(message) {
  conferenceTable.classList.remove("running");
  submitButton.disabled = false;
  submitButton.querySelector("span").textContent = "Try the case again";
  runMode.className = "run-mode";
  runMode.textContent = "Case paused";
  resetAgentCards();
  errorCard.hidden = false;
  document.querySelector("#error-message").textContent = message;
}

function text(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function list(value, fallback = []) {
  return Array.isArray(value) && value.length ? value : fallback;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderPlan(data) {
  const plan = data.plan || data;
  const student = data.student || {};
  const agents = list(data.agents, [
    { name: "Goal Mapper", finding: "The student needs a bounded finish line, not a broad field survey." },
    { name: "Path Scout", finding: "A small replication or annotated prototype can bridge learning and research." },
    { name: "Reality Checker", finding: "The plan must fit the stated weekly time and remain mentor-reviewable." },
  ]);

  document.querySelector("#plan-title").textContent = text(
    plan.title,
    text(student.headline, "A four-week research launch plan"),
  );
  document.querySelector("#plan-fit").textContent = text(
    plan.whyItFits,
    text(student.summary, "A deliberately small pathway that turns curiosity into evidence and a mentor conversation."),
  );
  document.querySelector("#first-move").textContent = text(
    plan.firstMove,
    "Write a one-paragraph question you want your first project to answer.",
  );

  document.querySelector("#finding-grid").innerHTML = agents
    .slice(0, 3)
    .map(
      (agent) => `
        <article class="finding">
          <strong>${escapeHtml(text(agent.name, agent.role || "Specialist"))}</strong>
          <p>${escapeHtml(text(agent.finding, agent.summary || "Reviewed the case."))}</p>
        </article>`,
    )
    .join("");

  const weeks = list(plan.weeks, [
    { week: "1", label: "Frame", objective: "Choose one answerable question", actions: ["Read two accessible introductions", "Write a one-sentence project boundary"] },
    { week: "2", label: "Reproduce", objective: "Build one small baseline", actions: ["Use a public dataset or toy example", "Keep a decision log"] },
    { week: "3", label: "Test", objective: "Change one variable and compare", actions: ["Define a success measure", "Record one limitation"] },
    { week: "4", label: "Share", objective: "Prepare a mentor-ready brief", actions: ["Make one figure", "Ask for targeted feedback"] },
  ]);

  document.querySelector("#week-list").innerHTML = weeks
    .slice(0, 6)
    .map(
      (week, index) => `
        <article class="week-row">
          <div class="week-number">Week ${escapeHtml(text(week.week, String(index + 1)))}</div>
          <div>
            <h3>${escapeHtml(text(week.label, `Step ${index + 1}`))}</h3>
            <p>${escapeHtml(text(week.objective, "Advance one concrete part of the plan."))}</p>
          </div>
          <ul>${list(week.actions, ["Complete one bounded action"]).map((action) => `<li>${escapeHtml(action)}</li>`).join("")}</ul>
        </article>`,
    )
    .join("");

  document.querySelector("#opportunity-list").innerHTML = list(plan.opportunities, [
    { label: "Faculty office hours", reason: "A low-friction place to pressure-test the question.", nextStep: "Bring a one-page project brief." },
  ])
    .slice(0, 4)
    .map(
      (item) => `
        <article class="opportunity">
          <strong>${escapeHtml(text(item.label, "Mentor conversation"))}</strong>
          <p>${escapeHtml(text(item.reason, "A useful setting for the next step."))}</p>
          <small>${escapeHtml(text(item.nextStep, "Ask one specific question."))}</small>
        </article>`,
    )
    .join("");

  document.querySelector("#question-list").innerHTML = list(plan.questionsForAdvisor, [
    "Is this project scope realistic for one semester?",
    "Which prerequisite should I prioritize first?",
  ])
    .slice(0, 5)
    .map((question) => `<li>${escapeHtml(question)}</li>`)
    .join("");

  const email = plan.emailDraft || {};
  document.querySelector("#email-subject").textContent = text(email.subject, "A small research question I’d value your feedback on");
  document.querySelector("#email-body").textContent = text(
    email.body,
    "Hello Professor,\n\nI’m developing a small first project and would value your feedback on whether the scope is realistic. I have attached a one-page outline with a specific question and four-week plan. Would you be willing to suggest one adjustment or resource?\n\nThank you,",
  );

  document.querySelector("#guardrails").innerHTML = list(plan.guardrails, [
    "Verify program requirements with a human advisor",
    "Use de-identified or public data",
    "Review outreach before sending",
  ])
    .slice(0, 5)
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join("");

  const generatedAt = data.generatedAt ? new Date(data.generatedAt).toLocaleString() : new Date().toLocaleString();
  const modeLabel = data.mode === "live" ? "Live multi-agent run" : "Deterministic demo run";
  document.querySelector("#generation-meta").textContent = `${modeLabel} • ${text(data.model, "GPT-5.6 Terra")} • ${generatedAt}`;

  lastPlanText = [
    document.querySelector("#plan-title").textContent,
    document.querySelector("#plan-fit").textContent,
    `FIRST MOVE\n${document.querySelector("#first-move").textContent}`,
    ...weeks.map((week, index) => `WEEK ${text(week.week, String(index + 1))} — ${text(week.label)}\n${text(week.objective)}\n${list(week.actions).map((action) => `• ${action}`).join("\n")}`),
    `QUESTIONS FOR AN ADVISOR\n${list(plan.questionsForAdvisor).map((question) => `• ${question}`).join("\n")}`,
    `EMAIL DRAFT\nSubject: ${text(email.subject)}\n\n${text(email.body)}`,
  ].join("\n\n");

  result.hidden = false;
  errorCard.hidden = true;
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

function offlineDemoPlan(profile) {
  const availableHours = text(profile.time, "6 hours");
  return {
    mode: "demo",
    model: "Guided demo scenario",
    generatedAt: new Date().toISOString(),
    student: {
      headline: "A four-week AI-for-education research launch",
      summary: `A small, mentor-reviewable pathway shaped around ${availableHours} per week and the student's current foundation.`,
    },
    agents: [
      {
        id: "goal-mapper",
        name: "Goal Mapper",
        role: "Goal framing",
        status: "complete",
        finding: "The strongest finish line is a reproducible mini-study and a one-page mentor brief—not a full original research study.",
      },
      {
        id: "path-scout",
        name: "Path Scout",
        role: "Path design",
        status: "complete",
        finding: "A public learning dataset or an accessible paper replication can connect basic Python skills to a credible first artifact.",
      },
      {
        id: "feasibility-critic",
        name: "Feasibility & Safety Critic",
        role: "Reality check",
        status: "complete",
        finding: "Keep the project to one question and public data. Verify faculty fit and institutional requirements with a human.",
      },
    ],
    plan: {
      title: "From curiosity to a mentor-ready mini-study",
      whyItFits: "This route produces visible evidence of initiative without requiring access to student records, a lab position, or a large time commitment.",
      firstMove: "Spend 20 minutes writing three questions about how people learn with AI, then circle the one you could investigate with public data.",
      weeks: [
        {
          week: 1,
          label: "Scope",
          objective: "Choose one safe, answerable question.",
          actions: ["Read two accessible project summaries", "Choose one public dataset or toy example", "Write a five-sentence project sketch"],
        },
        {
          week: 2,
          label: "Reproduce",
          objective: "Build a small baseline notebook.",
          actions: ["Load and describe the data", "Reproduce one simple analysis", "Record assumptions and unresolved questions"],
        },
        {
          week: 3,
          label: "Probe",
          objective: "Change one variable and compare the result.",
          actions: ["Define one comparison", "Make one clear chart", "Write the most important limitation"],
        },
        {
          week: 4,
          label: "Share",
          objective: "Prepare a mentor-ready research brief.",
          actions: ["Summarize the question, method, and result", "Link the reproducible notebook", "Ask a faculty mentor for one specific kind of feedback"],
        },
      ],
      opportunities: [
        {
          label: "Faculty office hours",
          reason: "A low-pressure place to test whether the question is meaningful and appropriately scoped.",
          nextStep: "Bring the one-page brief and ask for one recommended adjustment.",
        },
        {
          label: "Undergraduate research programs",
          reason: "Structured programs can offer mentorship, peer support, and clearer expectations.",
          nextStep: "Verify current opportunities through official university pages.",
        },
        {
          label: "Course-based project",
          reason: "A class assignment can become the first version of a research artifact with instructor approval.",
          nextStep: "Ask whether an upcoming assignment can use this question and public data.",
        },
      ],
      questionsForAdvisor: [
        "Is this question small enough for a first four-week project?",
        "Which prerequisite or method should I learn before going further?",
        "Which official campus resource should I verify next?",
      ],
      emailDraft: {
        subject: "A small AI-and-education project I’d value your feedback on",
        body: "Hello Professor,\n\nI’m developing a small first project about AI and learning using public data. I have scoped it as a four-week replication or mini-analysis and prepared a one-page outline. Would you be willing to suggest one adjustment that would make the question more useful or realistic?\n\nThank you,",
      },
      guardrails: [
        "Verify current requirements through official sources",
        "Use public, synthetic, or properly de-identified data",
        "Review the plan and outreach with a human mentor",
      ],
    },
  };
}

async function requestPlan(profile) {
  if (window.location.hostname.endsWith("github.io")) {
    await new Promise((resolve) => window.setTimeout(resolve, 3200));
    return offlineDemoPlan(profile);
  }

  const response = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The planning service returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(payload.error || "The planning service could not complete this case.");
  }

  return payload;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const profile = {
    goal: goalInput.value.trim(),
    level: document.querySelector("#level").value,
    time: document.querySelector("#time").value,
    skills: document.querySelector("#skills").value.trim(),
    context: document.querySelector("#context").value.trim(),
  };

  if (profile.goal.length < 20) {
    failConference("Add a little more detail about what the student wants to begin.");
    goalInput.focus();
    return;
  }

  beginConference();

  const synthesisTimer = window.setTimeout(() => {
    setAgentState(0, "complete", "Complete");
    setAgentState(1, "complete", "Complete");
    setAgentState(2, "complete", "Complete");
    setAgentState(3, "working", "Reconciling");
    runMode.textContent = "Pathway Editor reconciling advice";
  }, 2600);

  try {
    const data = await requestPlan(profile);
    window.clearTimeout(synthesisTimer);
    renderPlan(data);
    finishConference(data.mode, data.model || "GPT-5.6 Terra");
  } catch (error) {
    window.clearTimeout(synthesisTimer);
    failConference(error.message);
  }
});

loadExampleButton.addEventListener("click", () => {
  Object.entries(sample).forEach(([id, value]) => setInput(id, value));
  updateCount();
  goalInput.focus();
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastPlanText);
    copyButton.textContent = "Copied";
    window.setTimeout(() => (copyButton.textContent = "Copy plan"), 1700);
  } catch {
    copyButton.textContent = "Select text to copy";
  }
});

goalInput.addEventListener("input", updateCount);
updateCount();
