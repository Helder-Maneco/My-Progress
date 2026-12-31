import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateConsistency,
  calculateMonthlyStatistics,
  calculateDailyStreak
} from "../src/services/statistics-calculation";

test("calcula a consistência correctamente", () => {
  const result = calculateConsistency(
    "2026-12-01",
    "2026-12-10",
    [
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07"
    ],
    ["2026-12-10"]
  );

  assert.equal(result.total_days, 10);
  assert.equal(result.confirmed_days, 7);
  assert.equal(result.interruption_days, 1);
  assert.equal(result.unconfirmed_days, 2);
  assert.equal(result.consistency_percentage, 70);
});

test("ignora confirmações duplicadas", () => {
  const result = calculateConsistency(
    "2026-12-01",
    "2026-12-03",
    [
      "2026-12-01",
      "2026-12-01",
      "2026-12-02"
    ],
    []
  );

  assert.equal(result.confirmed_days, 2);
  assert.equal(result.consistency_percentage, 66.67);
});

test("não conta confirmações no dia de uma interrupção", () => {
  const result = calculateConsistency(
    "2026-12-01",
    "2026-12-03",
    ["2026-12-01", "2026-12-02"],
    ["2026-12-02"]
  );

  assert.equal(result.confirmed_days, 1);
  assert.equal(result.interruption_days, 1);
  assert.equal(result.unconfirmed_days, 1);
});

test("rejeita objectivos com início no futuro", () => {
  assert.throws(
    () => calculateConsistency(
      "2026-12-11",
      "2026-12-10",
      [],
      []
    ),
    /data de início está no futuro/i
  );
});

test("agrupa confirmações e interrupções por mês", () => {
  const result = calculateMonthlyStatistics(
    [
      "2026-11-01",
      "2026-11-02",
      "2026-12-01"
    ],
    [
      "2026-11-03",
      "2026-12-02"
    ]
  );

  assert.deepEqual(result, [
    {
      month: "2026-11",
      confirmations: 2,
      interruptions: 1
    },
    {
      month: "2026-12",
      confirmations: 1,
      interruptions: 1
    }
  ]);
});

test("devolve uma lista vazia sem dados", () => {
  assert.deepEqual(
    calculateMonthlyStatistics([], []),
    []
  );
});

test("calcula a sequência diária sem interrupções", () => {
  const result = calculateDailyStreak(
    "2026-12-01",
    "2026-12-04",
    []
  );

  assert.deepEqual(
    result.map(item => item.streak),
    [0, 1, 2, 3]
  );
});

test("reinicia a sequência no dia da interrupção", () => {
  const result = calculateDailyStreak(
    "2026-12-01",
    "2026-12-05",
    ["2026-12-03"]
  );

  assert.deepEqual(
    result.map(item => item.streak),
    [0, 1, 0, 1, 2]
  );
});

test("preserva a sequência após várias interrupções", () => {
  const result = calculateDailyStreak(
    "2026-12-01",
    "2026-12-07",
    ["2026-12-03", "2026-12-06"]
  );

  assert.deepEqual(
    result.map(item => item.streak),
    [0, 1, 0, 1, 2, 0, 1]
  );
});

test("devolve uma lista vazia quando o início está no futuro", () => {
  assert.deepEqual(
    calculateDailyStreak(
      "2026-12-11",
      "2026-12-10",
      []
    ),
    []
  );
});
