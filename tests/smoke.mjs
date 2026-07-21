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
  console.log(`✓ plan generation (${generated.body.mode} mode, ${agentContributions.length} agents)`);

  const invalid = await requestJson("/api/plan", {
    method: "POST",
    body: JSON.stringify({ hoursPerWeek: 4 }),
  });
  assert.equal(invalid.response.status, 400);
  assertObject(invalid.body.error, "error");
  assert.equal(typeof invalid.body.error.code, "string");
  assert.equal(typeof invalid.body.error.message, "string");
  console.log("✓ invalid student brief is rejected");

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
