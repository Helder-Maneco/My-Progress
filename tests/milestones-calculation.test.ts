import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateMilestones,
  dateToDays
} from "../src/services/milestones-calculation";

test("gera conquista de 7 dias", () => {
  const result = calculateMilestones(
    1,
    "2026-01-01",
    "2026-01-08",
    []
  );

  assert.deepEqual(result, [
    {
      goal_id: 1,
      achieved_days: 7,
      achieved_at: "2026-01-08"
    }
  ]);
});

test("preserva conquistas repetidas após interrupções", () => {
  const result = calculateMilestones(
    1,
    "2026-01-01",
    "2026-01-16",
    ["2026-01-09"]
  );

  assert.deepEqual(result, [
    {
      goal_id: 1,
      achieved_days: 7,
      achieved_at: "2026-01-08"
    },
    {
      goal_id: 1,
      achieved_days: 7,
      achieved_at: "2026-01-16"
    }
  ]);
});

test("gera várias conquistas na mesma sequência", () => {
  const result = calculateMilestones(
    1,
    "2026-01-01",
    "2026-01-31",
    []
  );

  assert.deepEqual(
    result.map(item => item.achieved_days),
    [7, 14, 30]
  );
});

test("preserva conquista atingida na data da interrupção", () => {
  const result = calculateMilestones(
    1,
    "2026-01-01",
    "2026-01-08",
    ["2026-01-08"]
  );

  assert.deepEqual(result, [{ goal_id: 1, achieved_days: 7, achieved_at: "2026-01-08" }]);
});

test("ignora interrupções fora do período do objectivo", () => {
  const result = calculateMilestones(
    1,
    "2026-01-05",
    "2026-01-15",
    ["2026-01-01", "2026-01-20"]
  );

  assert.deepEqual(result, [
    {
      goal_id: 1,
      achieved_days: 7,
      achieved_at: "2026-01-12"
    }
  ]);
});

test("rejeita datas inválidas", () => {
  assert.throws(
    () => dateToDays("2026-02-31"),
    /Data inválida/
  );
});

test("não gera conquistas quando o objectivo começa no futuro", () => {
  const result = calculateMilestones(
    1,
    "2026-01-12",
    "2026-01-11",
    []
  );

  assert.deepEqual(result, []);
});
