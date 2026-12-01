import assert from "node:assert/strict";
import test from "node:test";
import { validateCommentBody } from "./validators.js";

const taskId = "64b7f3a2c1d4e5f678901234";

test("accepts a trimmed comment tied to a task", () => {
  const result = validateCommentBody({ taskId, body: "  Looks good.  " });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, { taskId, body: "Looks good." });
});

test("rejects an empty comment", () => {
  const result = validateCommentBody({ taskId, body: "   " });
  assert.equal(result.ok, false);
});

test("rejects a comment longer than 2000 characters", () => {
  const result = validateCommentBody({ taskId, body: "a".repeat(2001) });
  assert.equal(result.ok, false);
});

test("rejects a missing task id", () => {
  const result = validateCommentBody({ body: "Looks good." });
  assert.equal(result.ok, false);
});
