import { db } from "../database/connection";
import type {
  Goal,
  CreateGoalDTO,
  UpdateGoalDTO
} from "../types/goal.types";

// Criar objectivo
export function createGoal(data: CreateGoalDTO): Promise<Goal> {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO goals (title, description, target_days, start_date)
      VALUES (?, ?, ?, ?)
    `;

    db.run(sql, [
      data.title,
      data.description ?? null,
      data.target_days,
      data.start_date
    ], function (error) {
      if (error) return reject(error);

      getGoalById(this.lastID)
        .then(resolve)
        .catch(reject);
    });
  });
}

// Consultar objectivo por ID
export function getGoalById(id: number): Promise<Goal> {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM goals WHERE id = ?",
      [id],
      (error, row: Goal | undefined) => {
        if (error) return reject(error);
        if (!row) return reject(new Error("Objectivo não encontrado"));

        resolve(row);
      }
    );
  });
}

// Listar todos os objectivos
export function getAllGoals(): Promise<Goal[]> {
  return new Promise((resolve, reject) => {
    db.all(
      "SELECT * FROM goals ORDER BY created_at DESC",
      [],
      (error, rows: Goal[]) => {
        if (error) return reject(error);
        resolve(rows);
      }
    );
  });
}

// Actualizar objectivo
export function updateGoal(
  id: number,
  data: UpdateGoalDTO
): Promise<Goal> {
  return new Promise((resolve, reject) => {
    const fields = Object.keys(data) as (keyof UpdateGoalDTO)[];

    if (fields.length === 0) {
      return reject(new Error("Nenhum campo para actualizar"));
    }

    const values = fields.map((field) => data[field]);

    const sql = `
      UPDATE goals
      SET ${fields.map((field) => `${field} = ?`).join(", ")}
      WHERE id = ?
    `;

    db.run(sql, [...values, id], function (error) {
      if (error) return reject(error);

      if (this.changes === 0) {
        return reject(new Error("Objectivo não encontrado"));
      }

      getGoalById(id)
        .then(resolve)
        .catch(reject);
    });
  });
}

// Eliminar objectivo
export function deleteGoal(id: number): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM goals WHERE id = ?",
      [id],
      function (error) {
        if (error) return reject(error);

        if (this.changes === 0) {
          return reject(new Error("Objectivo não encontrado"));
        }

        resolve();
      }
    );
  });
}
