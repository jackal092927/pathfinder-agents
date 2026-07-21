#!/usr/bin/env node

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localPort = Number(process.env.SMOKE_PORT || 3177);
const suppliedBaseUrl = process.env.BASE_URL;
const baseUrl = (suppliedBaseUrl || `http://127.0.0.1:${localPort}`).replace(/\/$/, "");
const requestTimeoutMs = Number(process.env.SMOKE_TIMEOUT_MS || 15_000);

let server;
let serverOutput = "";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestJson(route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers: {
      accept: "application/json",
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
    signal: AbortSignal.timeout(requestTimeoutMs),
  });

  const contentType = response.headers.get("content-type") || "";
  assert.match(contentType, /application\/json/i, `${route} should return JSON`);

  return { response, body: await response.json() };
}

async function isHealthy() {
  try {
    const { response, body } = await requestJson("/api/health");
    return response.ok && body?.ok === true;
  } catch {
    return false;
  }
}

async function startLocalServer() {
  if (suppliedBaseUrl || (await isHealthy())) return;

  server = spawn(process.execPath, ["server.mjs"], {
    cwd: projectRoot,
    env: {
      ...process.env,
      PORT: String(localPort),
      // Keep the automatic smoke run deterministic and free. To exercise a
      // separately running live-model server, pass BASE_URL instead.
      OPENAI_API_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  server.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (await isHealthy()) return;
    if (server.exitCode !== null) break;
    await delay(100);
  }

  throw new Error(
    `Local server did not become healthy at ${baseUrl}.\n${serverOutput.trim()}`,
  );
}

function assertObject(value, label) {
  assert.ok(value && typeof value === "object" && !Array.isArray(value), `${label} should be an object`);
}

function assertNonEmptyString(value, label) {
  assert.equal(typeof value, "string", `${label} should be a string`);
  assert.ok(value.trim(), `${label} should not be empty`);
}

async function run() {
  await startLocalServer();

  const health = await requestJson("/api/health");
  assert.equal(health.response.status, 200);
  assert.equal(health.body.ok, true);
  console.log("✓ health endpoint");

  const studentBrief = {
    name: "Maya",
    level: "Undergraduate with one introductory programming course",
    goal: "Turn my interest in AI for education into a feasible first undergraduate research project.",
    skills: "Introductory Python, AI literacy, and student learning; no prior research experience",
    time: "5 hours per week for 6 weeks",
    context: "Needs a small project and must use public or synthetic data",
  };

  const generated = await requestJson("/api/plan", {
    method: "POST",
    body: JSON.stringify(studentBrief),
  });

  assert.equal(generated.response.status, 200);
  assertObject(generated.body, "response");
  assert.ok(["demo", "live"].includes(generated.body.mode), "mode should be demo or live");
  assert.equal(typeof generated.body.model, "string");
  assert.ok(generated.body.model.length > 0, "model should be disclosed");
  assert.ok(!Number.isNaN(Date.parse(generated.body.generatedAt)), "generatedAt should be an ISO timestamp");
  assertObject(generated.body.student, "student");
  assert.match(JSON.stringify(generated.body.student), /undergraduate research/i);

  const agentContributions = Array.isArray(generated.body.agents)
    ? generated.body.agents
    : Object.values(generated.body.agents || {});
  assert.ok(agentContributions.length >= 3, "at least three specialist agents should contribute");
  assert.ok(JSON.stringify(agentContributions).length > 200, "agent contributions should be substantive");

  assertObject(generated.body.plan, "plan");
  assert.ok(JSON.stringify(generated.body.plan).length > 300, "the synthesized plan should be substantive");
  assert.equal(Object.hasOwn(generated.body, "circle"), false, "legacy requests should not include circle data");
  console.log(`✓ plan generation (${generated.body.mode} mode, ${agentContributions.length} agents)`);

  const circleGenerated = await requestJson("/api/plan", {
    method: "POST",
    body: JSON.stringify({ ...studentBrief, collaborationMode: "circle" }),
  });

  assert.equal(circleGenerated.response.status, 200);
  assertObject(circleGenerated.body.student, "circle response student");
  assertObject(circleGenerated.body.plan, "circle response plan");
  assert.ok(Array.isArray(circleGenerated.body.agents), "circle response should retain agent contributions");

  const circle = circleGenerated.body.circle;
  assertObject(circle, "circle");
  assert.equal(circle.schemaVersion, 1);
  assert.equal(circle.mode, "synthetic-demo");
  assert.equal(circle.topic, studentBrief.goal);
  assertNonEmptyString(circle.id, "circle.id");
  assertNonEmptyString(circle.title, "circle.title");

  assert.ok(Array.isArray(circle.participants) && circle.participants.length >= 3);
  const participantIds = new Set();
  for (const [index, participant] of circle.participants.entries()) {
    assertObject(participant, `circle.participants[${index}]`);
    assertNonEmptyString(participant.id, `circle.participants[${index}].id`);
    assertNonEmptyString(participant.name, `circle.participants[${index}].name`);
    assertNonEmptyString(participant.role, `circle.participants[${index}].role`);
    assert.equal(participant.synthetic, true, "demo circle participants should be explicitly synthetic");
    assert.equal(participantIds.has(participant.id), false, "participant IDs should be unique");
    participantIds.add(participant.id);
  }

  assert.ok(Array.isArray(circle.contributions) && circle.contributions.length >= 3);
  for (const [index, contribution] of circle.contributions.entries()) {
    assertObject(contribution, `circle.contributions[${index}]`);
    assertNonEmptyString(contribution.id, `circle.contributions[${index}].id`);
    assertNonEmptyString(contribution.kind, `circle.contributions[${index}].kind`);
    assertNonEmptyString(contribution.title, `circle.contributions[${index}].title`);
    assertNonEmptyString(contribution.text, `circle.contributions[${index}].text`);
    assert.ok(
      participantIds.has(contribution.participantId),
      `circle.contributions[${index}] should reference a participant`,
    );
  }

  assert.ok(Array.isArray(circle.agreements) && circle.agreements.length >= 2);
  circle.agreements.forEach((agreement, index) =>
    assertNonEmptyString(agreement, `circle.agreements[${index}]`),
  );

  assert.ok(Array.isArray(circle.openQuestions) && circle.openQuestions.length >= 2);
  circle.openQuestions.forEach((question, index) => {
    assertNonEmptyString(question, `circle.openQuestions[${index}]`);
    assert.ok(
      circleGenerated.body.plan.questionsForAdvisor.includes(question),
      `circle.openQuestions[${index}] should come from the synthesized plan`,
    );
  });

  const planActions = new Set(
    circleGenerated.body.plan.weeks.flatMap((week) => (Array.isArray(week.actions) ? week.actions : [])),
  );
  assert.ok(Array.isArray(circle.assignments) && circle.assignments.length >= 3);
  for (const [index, assignment] of circle.assignments.entries()) {
    assertObject(assignment, `circle.assignments[${index}]`);
    assertNonEmptyString(assignment.id, `circle.assignments[${index}].id`);
    assertNonEmptyString(assignment.task, `circle.assignments[${index}].task`);
    assert.match(assignment.timing, /^Week [1-4]$/);
    assert.equal(assignment.status, "next");
    assert.ok(
      participantIds.has(assignment.participantId),
      `circle.assignments[${index}] should reference a participant`,
    );
    assert.ok(planActions.has(assignment.task), `circle.assignments[${index}] should come from the plan`);
  }
  console.log(`✓ research circle (${circle.participants.length} synthetic participants)`);

  const invalid = await requestJson("/api/plan", {
    method: "POST",
    body: JSON.stringify({ hoursPerWeek: 4 }),
  });
  assert.equal(invalid.response.status, 400);
  assertObject(invalid.body.error, "error");
  assert.equal(typeof invalid.body.error.code, "string");
  assert.equal(typeof invalid.body.error.message, "string");
  console.log("✓ invalid student brief is rejected");

  const invalidCircle = await requestJson("/api/plan", {
    method: "POST",
    body: JSON.stringify({ collaborationMode: "circle", hoursPerWeek: 4 }),
  });
  assert.equal(invalidCircle.response.status, 400);
  assert.equal(invalidCircle.body.error?.code, "GOAL_REQUIRED");
  console.log("✓ invalid circle brief uses the existing validation contract");

  const wrongMethod = await requestJson("/api/plan");
  assert.equal(wrongMethod.response.status, 405);
  assertObject(wrongMethod.body.error, "method error");
  console.log("✓ method guard");

  console.log(`\nAll smoke checks passed against ${baseUrl}.`);
}

try {
  await run();
} catch (error) {
  console.error("\nSmoke test failed:");
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
  }
}
