import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";

const { pi } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@earendil-works/pi-coding-agent") {
      return {
        url: "data:text/javascript,export const getAgentDir = () => process.env.PI_CODING_AGENT_DIR",
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});
const { default: activate } = await import(new URL(pi.extensions[0], new URL("../", import.meta.url)));
hook.deregister();

const token = "test-app-token";
function setup(t, globalSettings) {
  const root = mkdtempSync(join(tmpdir(), "pi-gotify-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const profile = join(root, "profile");
  const projectSettings = join(root, ".pi");
  mkdirSync(profile);
  mkdirSync(projectSettings);
  writeFileSync(join(projectSettings, "settings.json"), JSON.stringify({
    piGotify: { url: "https://project.example.com", appToken: "project-token" },
  }));
  if (globalSettings !== undefined) {
    writeFileSync(join(profile, "settings.json"), JSON.stringify(globalSettings));
  }
  t.mock.method(process, "cwd", () => root);
  const prior = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = profile;
  t.after(() => {
    if (prior === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = prior;
  });
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 200 }));
  const handlers = new Map();
  const notify = t.mock.fn();
  const ctx = { hasUI: true, cwd: root, ui: { notify } };
  activate({ on: (event, handler) => handlers.set(event, handler) });
  return { fetch, notify, ctx, emit: (event, data, context = ctx) => handlers.get(event)?.(data, context) };
}

const settings = (url) => ({ piGotify: { url, appToken: token } });

for (const [base, path] of [
  ["https://gotify.example.com", "/message"],
  ["https://gotify.example.com/", "/message"],
  ["https://gotify.example.com/gotify", "/gotify/message"],
  ["https://gotify.example.com/gotify/", "/gotify/message"],
]) {
  test(`resolves ${base} and sends only generic final and question alerts`, (t) => {
    const { emit, fetch, ctx } = setup(t, settings(base));
    for (const event of ["turn_end", "agent_end", "ui_prompt_start"]) emit(event, {});
    emit("tool_call", { toolName: "bash" });
    emit("tool_call", { toolName: "ask_user_question" }, { ...ctx, hasUI: false });
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(emit("tool_call", { toolName: "ask_user_question", input: { question: "Private" } }), undefined);
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(emit("agent_settled", { aborted: true }), undefined);
    assert.equal(fetch.mock.callCount(), 2);
    const expected = [
      { title: "Pi needs an answer", message: "Open Pi to answer the question.", priority: 6 },
      { title: "Pi has an update", message: "Open Pi to see the latest status.", priority: 6 },
    ];
    for (const [i, call] of fetch.mock.calls.entries()) {
      const [url, request] = call.arguments;
      assert.equal(String(url), `https://gotify.example.com${path}`);
      assert.equal(request.method, "POST");
      assert.deepEqual(request.headers, { "Content-Type": "application/json", "X-Gotify-Key": token });
      assert.deepEqual(JSON.parse(request.body), expected[i]);
      assert.equal(request.redirect, "error");
      assert.ok(request.signal instanceof AbortSignal);
    }
  });
}

test("missing global settings disable alerts even when the project has settings", (t) => {
  const { emit, fetch } = setup(t);
  emit("agent_settled", { aborted: false });
  assert.equal(fetch.mock.callCount(), 0);
});

test("unsupported URLs disable alerts", (t) => {
  const { emit, fetch } = setup(t, settings("ftp://gotify.example.com"));
  emit("agent_settled", { aborted: false });
  assert.equal(fetch.mock.callCount(), 0);
});

test("HTTP and network errors produce sanitized warnings and are not retried", async (t) => {
  const { emit, fetch, notify } = setup(t, settings("https://gotify.example.com"));
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 401 }));
  fetch.mock.mockImplementationOnce(async () => { throw new Error(token); }, 1);
  emit("agent_settled", { aborted: false });
  emit("tool_call", { toolName: "ask_user_question" });
  await setImmediate();
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(notify.mock.calls.map(({ arguments: args }) => args), [
    ["Could not send the Gotify notification.", "warning"],
    ["Could not send the Gotify notification.", "warning"],
  ]);
});
