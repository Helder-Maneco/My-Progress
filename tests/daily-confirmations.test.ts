import test from "node:test";
import assert from "node:assert/strict";
import sqlite3 from "sqlite3";
import type { Database } from "sqlite3";

import {
  createDailyConfirmation,
  getDailyConfirmationsByGoalId,
  deleteDailyConfirmation
} from "../src/services/daily-confirmations.service";

function createTestDatabase(): Promise<Database> {
  return new Promise((resolve, reject) => {
    const database = new sqlite3.Database(":memory:", (error) => {
      if (error) return reject(error);

      database.exec(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE goals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          target_days INTEGER NOT NULL,
          start_date TEXT NOT NULL,
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE records (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          goal_id INTEGER NOT NULL,
          event_date TEXT NOT NULL,
          FOREIGN KEY (goal_id) REFERENCES goals(id)
        );

        CREATE TABLE daily_confirmations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          goal_id INTEGER NOT NULL,
          confirmation_date TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
          UNIQUE (goal_id, confirmation_date)
        );
      `, (schemaError) => {
        if (schemaError) return reject(schemaError);
        resolve(database);
      });
    });
  });
}

function run(
  database: Database,
  sql: string,
  params: (string | number)[] = []
): Promise<void> {
  return new Promise((resolve, reject) => {
    database.run(sql, params, (error) => {
      if (error) return reject(error);
      resolve();
    });
  });
}

function closeDatabase(database: Database): Promise<void> {
  return new Promise((resolve, reject) => {
    database.close((error) => {
      if (error) return reject(error);
      resolve();
    });
  });
}

async function createGoal(
  database: Database,
  active = 1
): Promise<void> {
  await run(
    database,
    `INSERT INTO goals (title, target_days, start_date, active)
     VALUES (?, ?, ?, ?)`,
    ["Objectivo de teste", 30, "2026-12-01", active]
  );
}

// Criação

test("cria uma confirmação diária correctamente", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    const result = await createDailyConfirmation(
      { goal_id: 1, confirmation_date: "2026-12-29" },
      database
    );

    assert.equal(result.goal_id, 1);
    assert.equal(result.confirmation_date, "2026-12-29");
    assert.equal(result.id, 1);
  } finally {
    await closeDatabase(database);
  }
});

test("rejeita datas inválidas", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 1, confirmation_date: "2026-02-31" },
        database
      ),
      /Data inválida/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("rejeita datas futuras", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 1, confirmation_date: "2099-01-01" },
        database
      ),
      /Não podes confirmar um dia futuro/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("rejeita objectivos inexistentes", async () => {
  const database = await createTestDatabase();

  try {
    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 999, confirmation_date: "2026-12-29" },
        database
      ),
      /Objectivo não encontrado/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("bloqueia confirmações em objectivos inactivos", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database, 0);

    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 1, confirmation_date: "2026-12-29" },
        database
      ),
      /objectivo inactivo/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("rejeita datas anteriores ao início do objectivo", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 1, confirmation_date: "2026-11-30" },
        database
      ),
      /anterior ao início/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("impede confirmações em dias com interrupções", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    await run(
      database,
      "INSERT INTO records (goal_id, event_date) VALUES (?, ?)",
      [1, "2026-12-29"]
    );

    await assert.rejects(
      createDailyConfirmation(
        { goal_id: 1, confirmation_date: "2026-12-29" },
        database
      ),
      /dia com uma interrupção/
    );
  } finally {
    await closeDatabase(database);
  }
});

test("impede confirmações duplicadas", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    const data = {
      goal_id: 1,
      confirmation_date: "2026-12-29"
    };

    await createDailyConfirmation(data, database);

    await assert.rejects(
      createDailyConfirmation(data, database),
      /Este dia já foi confirmado/
    );
  } finally {
    await closeDatabase(database);
  }
});

// Listagem

test("lista confirmações da mais recente para a mais antiga", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    await createDailyConfirmation(
      { goal_id: 1, confirmation_date: "2026-12-27" },
      database
    );

    await createDailyConfirmation(
      { goal_id: 1, confirmation_date: "2026-12-29" },
      database
    );

    const results = await getDailyConfirmationsByGoalId(1, database);

    assert.equal(results.length, 2);
    assert.equal(results[0].confirmation_date, "2026-12-29");
    assert.equal(results[1].confirmation_date, "2026-12-27");
  } finally {
    await closeDatabase(database);
  }
});

test("não lista confirmações de outros objectivos", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);
    await createGoal(database);

    await createDailyConfirmation(
      { goal_id: 1, confirmation_date: "2026-12-29" },
      database
    );

    const results = await getDailyConfirmationsByGoalId(2, database);

    assert.equal(results.length, 0);
  } finally {
    await closeDatabase(database);
  }
});

// Eliminação

test("elimina uma confirmação existente", async () => {
  const database = await createTestDatabase();

  try {
    await createGoal(database);

    const confirmation = await createDailyConfirmation(
      { goal_id: 1, confirmation_date: "2026-12-29" },
      database
    );

    await deleteDailyConfirmation(confirmation.id, database);

    const results = await getDailyConfirmationsByGoalId(1, database);

    assert.equal(results.length, 0);
  } finally {
    await closeDatabase(database);
  }
});

test("rejeita a eliminação de uma confirmação inexistente", async () => {
  const database = await createTestDatabase();

  try {
    await assert.rejects(
      deleteDailyConfirmation(999, database),
      /Confirmação não encontrada/
    );
  } finally {
    await closeDatabase(database);
  }
});
