import sqlite3 from "sqlite3";
import { db } from "../database/connection";
import { isValidDate } from "../utils/date-validation";

export interface DailyConfirmation {
  id: number;
  goal_id: number;
  confirmation_date: string;
  created_at: string;
}

export interface CreateDailyConfirmationDTO {
  goal_id: number;
  confirmation_date: string;
}

type Database = sqlite3.Database;

function getToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function createDailyConfirmation(
  data: CreateDailyConfirmationDTO,
  database: Database = db
): Promise<DailyConfirmation> {
  return new Promise((resolve, reject) => {
    if (!isValidDate(data.confirmation_date)) {
      return reject(new Error("Data inválida."));
    }

    if (data.confirmation_date > getToday()) {
      return reject(new Error("Não podes confirmar um dia futuro."));
    }

    database.get(
      `SELECT start_date, active FROM goals WHERE id = ?`,
      [data.goal_id],
      (goalError: Error | null, goal: { start_date: string; active: number } | undefined) => {
        if (goalError) return reject(goalError);

        if (!goal) {
          return reject(new Error("Objectivo não encontrado."));
        }

        if (goal.active !== 1) {
          return reject(
            new Error("Não podes confirmar dias de um objectivo inactivo.")
          );
        }

        if (data.confirmation_date < goal.start_date) {
          return reject(
            new Error("A data é anterior ao início do objectivo.")
          );
        }

        database.get(
          `SELECT id FROM records
           WHERE goal_id = ? AND event_date = ?`,
          [data.goal_id, data.confirmation_date],
          (recordError: Error | null, record: { id: number } | undefined) => {
            if (recordError) return reject(recordError);

            if (record) {
              return reject(
                new Error("Não podes confirmar um dia com uma interrupção.")
              );
            }

            database.run(
              `INSERT INTO daily_confirmations (
                goal_id,
                confirmation_date
              ) VALUES (?, ?)`,
              [data.goal_id, data.confirmation_date],
              function (this: sqlite3.RunResult, error: Error | null) {
                if (error) {
                  if (error.message.includes("UNIQUE constraint failed")) {
                    return reject(
                      new Error("Este dia já foi confirmado.")
                    );
                  }

                  return reject(error);
                }

                database.get(
                  `SELECT * FROM daily_confirmations WHERE id = ?`,
                  [this.lastID],
                  (selectError: Error | null, row: DailyConfirmation | undefined) => {
                    if (selectError) return reject(selectError);

                    if (!row) {
                      return reject(
                        new Error("Não foi possível consultar a confirmação.")
                      );
                    }

                    resolve(row);
                  }
                );
              }
            );
          }
        );
      }
    );
  });
}

export function getDailyConfirmationsByGoalId(
  goalId: number,
  database: Database = db
): Promise<DailyConfirmation[]> {
  return new Promise((resolve, reject) => {
    database.all(
      `SELECT * FROM daily_confirmations
       WHERE goal_id = ?
       ORDER BY confirmation_date DESC`,
      [goalId],
      (error: Error | null, rows: DailyConfirmation[]) => {
        if (error) return reject(error);
        resolve(rows);
      }
    );
  });
}

export function deleteDailyConfirmation(
  id: number,
  database: Database = db
): Promise<void> {
  return new Promise((resolve, reject) => {
    database.run(
      "DELETE FROM daily_confirmations WHERE id = ?",
      [id],
      function (this: sqlite3.RunResult, error: Error | null) {
        if (error) return reject(error);

        if (this.changes === 0) {
          return reject(new Error("Confirmação não encontrada"));
        }

        resolve();
      }
    );
  });
}
