import assert from "node:assert/strict";
import test from "node:test";
import { appendMessage, parseMessage } from "../lib/chat.ts";

const valid = {
  id: crypto.randomUUID(),
  username: "Guest1234",
  body: "Hello",
  sentAt: new Date().toISOString(),
};

test("discard untrusted metadata, including forged ownership", () => {
  const incoming = parseMessage({ ...valid, body: " Hello ", own: true, extra: {} });
  assert.deepEqual(incoming, valid);
  assert.equal(appendMessage([], incoming)[0].own, false);
  assert.equal(appendMessage([], incoming, true)[0].own, true);
});

test("reject malformed broadcasts before rendering", () => {
  for (const value of [null, [], 0, "text", {}, ...[
    { id: "invalid" }, { username: "Moderator" }, { username: {} },
    { body: [] }, { body: "   " }, { body: "x".repeat(501) },
    { sentAt: "invalid" }, { sentAt: "2026-02-31T12:00:00.000Z" },
  ].map((change) => ({ ...valid, ...change }))]) {
    assert.equal(parseMessage(value), null);
  }
  assert.equal(parseMessage({ ...valid, body: "x".repeat(500) }).body.length, 500);
});

test("ignore duplicate IDs and retain only the latest 100 messages", () => {
  let history = appendMessage([], valid);
  assert.equal(appendMessage(history, { ...valid, body: "replacement" }), history);
  for (let i = 0; i < 101; i++) {
    history = appendMessage(history, { ...valid, id: crypto.randomUUID(), body: String(i) });
  }
  assert.equal(history.length, 100);
  assert.equal(history[0].body, "1");
  assert.equal(history.at(-1).body, "100");
});
