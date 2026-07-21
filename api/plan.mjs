const MODEL = "gpt-5.6-terra";
const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const MAX_BODY_BYTES = 50_000;

const specialistSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    finding: { type: "string" },
    priorities: { type: "array", items: { type: "string" } },
    cautions: { type: "array", items: { type: "string" } },
  },
  required: ["finding", "priorities", "cautions"],
};

const synthesisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    student: {
      type: "object",
      additionalProperties: false,
      properties: {
        headline: { type: "string" },
        summary: { type: "string" },
      },
      required: ["headline", "summary"],
    },
    plan: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string" },
        whyItFits: { type: "string" },
        firstMove: { type: "string" },
        weeks: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              week: { type: "integer" },
              label: { type: "string" },
              objective: { type: "string" },
              actions: { type: "array", items: { type: "string" } },
            },
            required: ["week", "label", "objective", "actions"],
          },
        },
        opportunities: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              label: { type: "string" },
              reason: { type: "string" },
              nextStep: { type: "string" },
            },
            required: ["label", "reason", "nextStep"],
          },
        },
        questionsForAdvisor: { type: "array", items: { type: "string" } },
        emailDraft: {
          type: "object",
          additionalProperties: false,
          properties: {
            subject: { type: "string" },
            body: { type: "string" },
          },
          required: ["subject", "body"],
        },
        guardrails: { type: "array", items: { type: "string" } },
      },
      required: [
        "title",
        "whyItFits",
        "firstMove",
        "weeks",
        "opportunities",
        "questionsForAdvisor",
        "emailDraft",
        "guardrails",
      ],
    },
  },
  required: ["student", "plan"],
};

const specialistDefinitions = [
  {
    id: "goal-mapper",
    name: "Goal Mapper",
    role: "Turns an aspiration into a measurable learning and research target.",
    instructions: [
      "You are the Goal Mapper on a student-support planning team.",
      "Identify the student's likely learning objective, a realistic first milestone, and prerequisites.",
      "Keep recommendations concrete, supportive, and achievable within the stated weekly time.",
      "Do not invent facts about a university, course, lab, deadline, or person.",
    ].join(" "),
  },
  {
    id: "path-scout",
    name: "Path Scout",
    role: "Finds useful opportunity categories and low-friction ways to explore them.",
    instructions: [
      "You are the Path Scout on a student-support planning team.",
      "Suggest opportunity categories, people to consult, and small portfolio-building actions.",
      "Prefer steps a student can verify through official campus sources.",
      "Do not claim that a specific program, lab, opening, deadline, or policy exists.",
    ].join(" "),
  },
  {
    id: "feasibility-critic",
    name: "Feasibility & Safety Critic",
    role: "Stress-tests workload, privacy, academic-integrity, and advising assumptions.",
    instructions: [
      "You are the Feasibility and Safety Critic on a student-support planning team.",
      "Check scope against weekly availability and experience, then identify what needs human verification.",
      "Protect student privacy and academic integrity. This tool supports, but never replaces, an advisor.",
      "Recommend a smaller first step whenever the proposed scope is too broad.",
    ].join(" "),
  },
];

class RequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "RequestError";
    this.status = status;
    this.code = code;
  }
}

class ApiUnavailableError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ApiUnavailableError";
    this.code = code;
  }
}

function setCommonHeaders(res) {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-content-type-options", "nosniff");
}

function sendJson(res, status, payload, extraHeaders = {}) {
  setCommonHeaders(res);
  for (const [name, value] of Object.entries(extraHeaders)) {
    res.setHeader(name, value);
  }
  res.statusCode = status;
  res.end(JSON.stringify(payload));
}

function cleanString(value, maxLength = 1_000) {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) value = value.join(", ");
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, maxLength);
}

function normalizeInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new RequestError(400, "INVALID_BODY", "Send a JSON object with the student's goal.");
  }

  const goal = cleanString(body.goal ?? body.researchGoal ?? body.objective ?? body.challenge, 1_500);
  if (goal.length < 5) {
    throw new RequestError(400, "GOAL_REQUIRED", "Please describe a goal in at least five characters.");
  }

  const rawHours = body.hoursPerWeek ?? body.weeklyHours ?? body.availability ?? body.time ?? 5;
  const parsedHours = Number.parseFloat(String(rawHours).match(/[\d.]+/)?.[0] ?? "5");
  const hoursPerWeek = Number.isFinite(parsedHours) ? Math.min(40, Math.max(1, Math.round(parsedHours))) : 5;

  const level = cleanString(body.level, 300);
  const skills = cleanString(body.skills, 600);
  const combinedExperience = [
    cleanString(body.experience ?? body.background ?? body.currentLevel, 1_000),
    level && `Level: ${level}`,
    skills && `Skills: ${skills}`,
  ]
    .filter(Boolean)
    .join("; ");

  return {
    name: cleanString(body.name ?? body.studentName, 80) || "Student",
    goal,
    interests: cleanString(body.interests ?? body.interestAreas ?? body.topics, 800) || skills || "Exploring options",
    experience: combinedExperience || "Early-stage learner",
    hoursPerWeek,
    timeframe: cleanString(body.timeframe ?? body.timeline ?? body.targetDate, 200) || "This semester",
    constraints:
      cleanString(body.constraints ?? body.concerns ?? body.supportNeeds ?? body.context, 800) ||
      "No additional constraints shared",
  };
}

async function readBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body);
      } catch {
        throw new RequestError(400, "INVALID_JSON", "The request body is not valid JSON.");
      }
    }
    return req.body;
  }

  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > MAX_BODY_BYTES) {
      throw new RequestError(413, "BODY_TOO_LARGE", "The request is too large.");
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
}

function extractResponseText(response) {
  if (!response || typeof response !== "object") {
    throw new ApiUnavailableError("EMPTY_RESPONSE", "The AI service returned no response.");
  }
  if (response.error) {
    throw new ApiUnavailableError("API_RESPONSE_ERROR", "The AI service could not complete the request.");
  }

  const refusals = [];
  const textParts = [];
  for (const item of Array.isArray(response.output) ? response.output : []) {
    if (item?.type !== "message") continue;
    for (const part of Array.isArray(item.content) ? item.content : []) {
      if (part?.type === "refusal" && typeof part.refusal === "string") refusals.push(part.refusal);
      if (part?.type === "output_text" && typeof part.text === "string") textParts.push(part.text);
    }
  }
  if (refusals.length > 0) {
    throw new ApiUnavailableError("MODEL_REFUSAL", "The AI service declined this request.");
  }

  const text = (typeof response.output_text === "string" ? response.output_text : textParts.join("\n")).trim();
  if (!text) {
    throw new ApiUnavailableError("MISSING_OUTPUT", "The AI service returned no usable output.");
  }
  return text;
}

function parseJsonOutput(response) {
  const text = extractResponseText(response);
  const candidates = [text];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1];
  if (fenced) candidates.push(fenced);
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) candidates.push(text.slice(firstBrace, lastBrace + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Try the next conservative extraction strategy.
    }
  }
  throw new ApiUnavailableError("INVALID_MODEL_JSON", "The AI service returned malformed structured output.");
}

async function callOpenAI({ apiKey, instructions, input, schema, schemaName, maxOutputTokens, timeoutMs }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        store: false,
        reasoning: { effort: "low" },
        instructions,
        input,
        max_output_tokens: maxOutputTokens,
        text: {
          verbosity: "low",
          format: {
            type: "json_schema",
            name: schemaName,
            strict: true,
            schema,
          },
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      // Consume the body for connection reuse, but never return provider details to the browser.
      await response.text().catch(() => "");
      throw new ApiUnavailableError(`OPENAI_HTTP_${response.status}`, "The AI service is temporarily unavailable.");
    }
    return parseJsonOutput(await response.json());
  } catch (error) {
    if (error instanceof ApiUnavailableError) throw error;
    if (error?.name === "AbortError") {
      throw new ApiUnavailableError("OPENAI_TIMEOUT", "The AI service timed out.");
    }
    throw new ApiUnavailableError("OPENAI_NETWORK", "The AI service could not be reached.");
  } finally {
    clearTimeout(timeout);
  }
}

function isStringArray(value, minimum = 0) {
  return Array.isArray(value) && value.length >= minimum && value.every((item) => typeof item === "string" && item.trim());
}

function validateSpecialist(value) {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof value.finding === "string" &&
      value.finding.trim() &&
      isStringArray(value.priorities, 1) &&
      isStringArray(value.cautions),
  );
}

function validateSynthesis(value) {
  const plan = value?.plan;
  return Boolean(
    value?.student &&
      typeof value.student.headline === "string" &&
      typeof value.student.summary === "string" &&
      plan &&
      typeof plan.title === "string" &&
      typeof plan.whyItFits === "string" &&
      typeof plan.firstMove === "string" &&
      Array.isArray(plan.weeks) &&
      plan.weeks.length === 4 &&
      plan.weeks.every(
        (week, index) =>
          week &&
          Number.isInteger(week.week) &&
          week.week === index + 1 &&
          typeof week.label === "string" &&
          typeof week.objective === "string" &&
          isStringArray(week.actions, 1),
      ) &&
      Array.isArray(plan.opportunities) &&
      plan.opportunities.length >= 2 &&
      plan.opportunities.every(
        (item) =>
          item &&
          typeof item.label === "string" &&
          typeof item.reason === "string" &&
          typeof item.nextStep === "string",
      ) &&
      isStringArray(plan.questionsForAdvisor, 2) &&
      typeof plan.emailDraft?.subject === "string" &&
      typeof plan.emailDraft?.body === "string" &&
      isStringArray(plan.guardrails, 2),
  );
}

async function generateLivePlan(student, apiKey) {
  const studentContext = JSON.stringify(student);
  const specialistResults = await Promise.all(
    specialistDefinitions.map(async (definition) => {
      const output = await callOpenAI({
        apiKey,
        instructions: `${definition.instructions} Return concise JSON matching the supplied schema.`,
        input: `Student profile:\n${studentContext}`,
        schema: specialistSchema,
        schemaName: definition.id.replaceAll("-", "_"),
        maxOutputTokens: 650,
        timeoutMs: 25_000,
      });
      if (!validateSpecialist(output)) {
        throw new ApiUnavailableError("INVALID_SPECIALIST_OUTPUT", "A specialist returned unusable output.");
      }
      return { ...definition, ...output };
    }),
  );

  const synthesis = await callOpenAI({
    apiKey,
    instructions: [
      "You are the Lead Learning Coach. Synthesize three independent specialist reports into one useful four-week student research launch plan.",
      "Use exactly four week objects numbered 1 through 4, two or three opportunity categories, and concise actions sized to the student's weekly hours.",
      "The first move must be doable in 20 minutes. The email is an editable draft to an advisor and must not claim prior contact.",
      "Do not invent university-specific facts, people, programs, openings, policies, or deadlines. Mark items that require official verification.",
      "Protect privacy and academic integrity, and state that the plan supports rather than replaces human advising.",
      "Return only JSON matching the supplied schema.",
    ].join(" "),
    input: JSON.stringify({
      student,
      specialistReports: specialistResults.map(({ id, name, role, finding, priorities, cautions }) => ({
        id,
        name,
        role,
        finding,
        priorities,
        cautions,
      })),
    }),
    schema: synthesisSchema,
    schemaName: "student_research_launch_plan",
    maxOutputTokens: 2_200,
    timeoutMs: 30_000,
  });

  if (!validateSynthesis(synthesis)) {
    throw new ApiUnavailableError("INVALID_SYNTHESIS_OUTPUT", "The synthesis response was incomplete.");
  }

  return {
    mode: "live",
    model: MODEL,
    generatedAt: new Date().toISOString(),
    student: synthesis.student,
    agents: specialistResults.map(({ id, name, role, finding }) => ({
      id,
      name,
      role,
      status: "complete",
      finding,
    })),
    plan: synthesis.plan,
  };
}

function shortGoal(goal) {
  const firstSentence = goal.split(/[.!?\n]/)[0].trim();
  return (firstSentence || goal).slice(0, 88);
}

function createDemoPlan(student) {
  const focus = shortGoal(student.goal);
  const time = `${student.hoursPerWeek} hour${student.hoursPerWeek === 1 ? "" : "s"}/week`;
  const firstName = student.name === "Student" ? "there" : student.name.split(/\s+/)[0];

  return {
    mode: "demo",
    model: "deterministic-demo-v1",
    generatedAt: new Date().toISOString(),
    student: {
      headline: `A focused first research sprint for ${focus}`,
      summary: `${student.name} is exploring ${student.interests} with ${time} available. The plan starts with a small, advisor-verifiable question before committing to a larger project.`,
    },
    agents: [
      {
        id: "goal-mapper",
        name: "Goal Mapper",
        role: specialistDefinitions[0].role,
        status: "demo",
        finding: `Turn “${focus}” into one question, one audience, and one observable four-week outcome.`,
      },
      {
        id: "path-scout",
        name: "Path Scout",
        role: specialistDefinitions[1].role,
        status: "demo",
        finding: "Start with an advisor conversation, one campus resource category, and a tiny portfolio artifact rather than waiting for a formal opening.",
      },
      {
        id: "feasibility-critic",
        name: "Feasibility & Safety Critic",
        role: specialistDefinitions[2].role,
        status: "demo",
        finding: `Keep the first sprint within ${time}; use public or synthetic data until an advisor confirms privacy, research, and academic-integrity requirements.`,
      },
    ],
    plan: {
      title: "Four-Week Research Launch Plan",
      whyItFits: `This sequence turns a broad interest into evidence of progress without assuming access to a lab, protected student data, or more than ${time}.`,
      firstMove: "Open a note and write one sentence each for: the learner, the problem, and the change you hope to observe. Stop after 20 minutes.",
      weeks: [
        {
          week: 1,
          label: "Frame",
          objective: "Define a small question that an advisor can react to.",
          actions: [
            `Rewrite “${focus}” as one answerable question.`,
            "List what you already know, what you need to learn, and two assumptions to verify.",
            "Send the advisor email draft below after personalizing it.",
          ],
        },
        {
          week: 2,
          label: "Scout",
          objective: "Map credible people, learning resources, and constraints.",
          actions: [
            "Check official department and student-support pages for relevant office hours, programs, or workshops.",
            "Read two introductory sources and capture three takeaways in your own words.",
            "Ask an advisor which opportunity and prerequisite should be verified first.",
          ],
        },
        {
          week: 3,
          label: "Build",
          objective: "Create one small artifact that demonstrates initiative.",
          actions: [
            "Use public or synthetic material to make a one-page concept map, annotated example, or tiny prototype.",
            "Record what worked, what failed, and one question raised by the artifact.",
            "Keep sources and AI assistance visible so the work is easy to review.",
          ],
        },
        {
          week: 4,
          label: "Reflect",
          objective: "Choose the next step using evidence from the sprint.",
          actions: [
            "Summarize the artifact and lessons in five slides or one page.",
            "Request brief feedback from an advisor, instructor, or peer mentor.",
            "Decide whether to deepen, narrow, or replace the question for the next sprint.",
          ],
        },
      ],
      opportunities: [
        {
          label: "Faculty or advisor office hours",
          reason: "A short conversation can validate prerequisites and prevent a month of misdirected effort.",
          nextStep: "Find the appropriate official contact page and ask for a 15-minute direction check.",
        },
        {
          label: "Student learning and research support",
          reason: "Workshops, tutoring, library support, and undergraduate research offices may offer a lower-barrier entry point.",
          nextStep: "Search official campus pages, then verify current eligibility and availability with staff.",
        },
        {
          label: "Small public-data portfolio project",
          reason: "A bounded artifact makes interests concrete without using private student information.",
          nextStep: "Pick a public or synthetic example and cap the first build at two sessions.",
        },
      ],
      questionsForAdvisor: [
        "Is this four-week question small enough for my current background and weekly availability?",
        "Which prerequisite or campus resource should I verify before building anything larger?",
        "What privacy, research-approval, or academic-integrity boundary applies to this kind of work?",
      ],
      emailDraft: {
        subject: `Quick guidance on a small project about ${focus}`,
        body: `Hello Professor/Advisor,\n\nI'm exploring ${student.interests}, especially this goal: ${student.goal}\n\nI have about ${time} available and plan to spend four weeks defining a small question and building one public-data or synthetic example. Would you be willing to tell me whether this scope is realistic and which prerequisite or campus resource I should verify first?\n\nThank you,\n${firstName}`,
      },
      guardrails: [
        "Verify all programs, eligibility rules, contacts, and deadlines through official university sources.",
        "Use public or synthetic information; do not enter student records, grades, disability, immigration, or other protected data.",
        "Treat this as planning support, not official academic, accessibility, legal, financial-aid, or research-compliance advice.",
        "Keep AI assistance and sources transparent, and follow course and university academic-integrity rules.",
      ],
    },
  };
}

function createResearchCircle(student, result) {
  const plan = result.plan;
  const participants = [
    {
      id: "question-framer",
      name: "Avery Chen",
      role: "Question Framer",
      synthetic: true,
    },
    {
      id: "evidence-scout",
      name: "Jordan Lee",
      role: "Evidence Scout",
      synthetic: true,
    },
    {
      id: "critical-reviewer",
      name: "Priya Shah",
      role: "Critical Reviewer",
      synthetic: true,
    },
  ];
  const opportunity = plan.opportunities[0];
  const guardrail = plan.guardrails[0];

  return {
    schemaVersion: 1,
    id: "research-circle-demo",
    title: `${shortGoal(student.goal)} Research Circle`,
    mode: "synthetic-demo",
    topic: student.goal,
    participants,
    contributions: [
      {
        id: "working-question",
        participantId: "question-framer",
        kind: "proposal",
        title: "Working question",
        text: `I suggest we begin with the shared first move: ${plan.firstMove}`,
      },
      {
        id: "resource-lead",
        participantId: "evidence-scout",
        kind: "resource-lead",
        title: "Evidence to find",
        text: `I would investigate ${opportunity.label} because ${opportunity.reason} Next step: ${opportunity.nextStep}`,
      },
      {
        id: "scope-challenge",
        participantId: "critical-reviewer",
        kind: "challenge",
        title: "Scope check",
        text: `Before expanding the project, we should apply this boundary: ${guardrail}`,
      },
    ],
    agreements: [
      `Keep the shared sprint bounded: ${plan.whyItFits}`,
      `Begin with one common action before adding work: ${plan.firstMove}`,
    ],
    openQuestions: plan.questionsForAdvisor.slice(0, 3),
    assignments: participants.map((participant, index) => {
      const week = plan.weeks[index];
      return {
        id: `task-${index + 1}`,
        participantId: participant.id,
        task: week.actions[0],
        timing: `Week ${week.week}`,
        status: "next",
      };
    }),
  };
}

export async function buildPlan(student, options = {}) {
  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) return createDemoPlan(student);
  try {
    return await generateLivePlan(student, apiKey);
  } catch (error) {
    const code = error instanceof ApiUnavailableError ? error.code : "UNEXPECTED_LIVE_ERROR";
    console.warn(`[Pathfinder Agents] Live generation unavailable (${code}); serving deterministic demo mode.`);
    return createDemoPlan(student);
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("allow", "POST, OPTIONS");
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("allow", "POST, OPTIONS");
    return sendJson(res, 405, { error: { code: "METHOD_NOT_ALLOWED", message: "Use POST /api/plan." } });
  }

  try {
    const body = await readBody(req);
    const student = normalizeInput(body);
    const result = await buildPlan(student);
    const payload =
      body.collaborationMode === "circle"
        ? { ...result, circle: createResearchCircle(student, result) }
        : result;
    return sendJson(res, 200, payload, { "x-pathfinder-mode": result.mode });
  } catch (error) {
    if (error instanceof RequestError) {
      return sendJson(res, error.status, { error: { code: error.code, message: error.message } });
    }
    console.error("[Pathfinder Agents] Unexpected request failure.");
    return sendJson(res, 500, { error: { code: "INTERNAL_ERROR", message: "Unable to create a plan right now." } });
  }
}

export { MODEL, createDemoPlan, createResearchCircle, normalizeInput, validateSynthesis };
