import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateProgress,
  dateToDays,
  daysBetween
} from "../src/services/progress-calculation";

test("objectivo sem interrupções", () => {
  const result = calculateProgress(
    1,
    "2026-01-01",
    "2026-01-11",
    []
  );

  assert.equal(result.days_since_start, 10);
  assert.equal(result.current_streak, 10);
  assert.equal(result.best_streak, 10);
  assert.equal(result.total_interruptions, 0);
  assert.equal(result.last_interruption_date, null);
});

test("interrupção reinicia a sequência", () => {
  const result = calculateProgress(
    1,
    "2026-01-01",
    "2026-01-11",
    ["2026-01-05"]
  );

  assert.equal(result.current_streak, 6);
  assert.equal(result.best_streak, 6);
  assert.equal(result.total_interruptions, 1);
  assert.equal(result.last_interruption_date, "2026-01-05");
});

test("preserva a melhor sequência entre várias interrupções", () => {
  const result = calculateProgress(
    1,
    "2026-01-01",
    "2026-01-16",
    [
      "2026-01-05",
      "2026-01-12"
    ]
  );

  assert.equal(result.current_streak, 4);
  assert.equal(result.best_streak, 7);
  assert.equal(result.total_interruptions, 2);
});

test("interrupção no dia actual resulta em sequência zero", () => {
  const result = calculateProgress(
    1,
    "2026-01-01",
    "2026-01-11",
    ["2026-01-11"]
  );

  assert.equal(result.current_streak, 0);
  assert.equal(result.total_interruptions, 1);
});

test("ignora interrupções anteriores ao início e posteriores a hoje", () => {
  const result = calculateProgress(
    1,
    "2026-01-05",
    "2026-01-15",
    [
      "2026-01-01",
      "2026-01-20"
    ]
  );

  assert.equal(result.total_interruptions, 0);
  assert.equal(result.current_streak, 10);
});

test("rejeita datas inválidas", () => {
  assert.throws(
    () => dateToDays("2026-02-31"),
    /Data inválida/
  );

  assert.throws(
    () => dateToDays("data-invalida"),
    /Data inválida/
  );
});

test("devolve progresso zero quando o objectivo começa no futuro", () => {
  const result = calculateProgress(
    1,
    "2026-01-12",
    "2026-01-11",
    []
  );

  assert.equal(result.goal_id, 1);
  assert.equal(result.days_since_start, 0);
  assert.equal(result.current_streak, 0);
  assert.equal(result.best_streak, 0);
  assert.equal(result.total_interruptions, 0);
  assert.equal(result.last_interruption_date, null);
});

test("calcula correctamente a diferença entre datas", () => {
  assert.equal(
    daysBetween("2026-01-01", "2026-01-08"),
    7
  );
});
