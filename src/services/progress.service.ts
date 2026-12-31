import { db } from "../database/connection";
import {
  calculateProgress,
  type ProgressCalculation
} from "./progress-calculation";

export interface Progress extends ProgressCalculation {}

// Obter a data actual no fuso horário de Angola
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

// Consultar e calcular o progresso de um objectivo
export function getGoalProgress(
  goalId: number
): Promise<Progress> {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT id, start_date FROM goals WHERE id = ?",
      [goalId],
      (error, goal: { id: number; start_date: string } | undefined) => {
        if (error) return reject(error);

        if (!goal) {
          return reject(
            new Error("Objectivo não encontrado")
          );
        }

        db.all(
          `SELECT event_date FROM records
           WHERE goal_id = ?
           ORDER BY event_date ASC, id ASC`,
          [goalId],
          (error, records: { event_date: string }[]) => {
            if (error) return reject(error);

            try {
              const progress = calculateProgress(
                goal.id,
                goal.start_date,
                getToday(),
                records.map(record => record.event_date)
              );

              resolve(progress);
            } catch (error) {
              reject(error);
            }
          }
        );
      }
    );
  });
}
