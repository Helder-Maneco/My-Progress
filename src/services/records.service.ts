import { db } from "../database/connection";

export interface Record {
  id: number;
  goal_id: number;
  event_date: string;
  cause: string | null;
  description: string | null;
  lesson: string | null;
  created_at: string;
}

export interface CreateRecordDTO {
  goal_id: number;
  event_date: string;
  cause?: string | null;
  description?: string | null;
  lesson?: string | null;
}

// Criar registo
export function createRecord(data: CreateRecordDTO): Promise<Record> {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO records (
        goal_id,
        event_date,
        cause,
        description,
        lesson
      )
      VALUES (?, ?, ?, ?, ?)
    `;

    db.run(
      sql,
      [
        data.goal_id,
        data.event_date,
        data.cause ?? null,
        data.description ?? null,
        data.lesson ?? null
      ],
      function (error) {
        if (error) return reject(error);

        getRecordById(this.lastID)
          .then(resolve)
          .catch(reject);
      }
    );
  });
}

// Consultar registo por ID
export function getRecordById(id: number): Promise<Record> {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM records WHERE id = ?",
      [id],
      (error, row: Record | undefined) => {
        if (error) return reject(error);

        if (!row) {
          return reject(new Error("Registo não encontrado"));
        }

        resolve(row);
      }
    );
  });
}

// Listar registos de um objectivo
export function getRecordsByGoalId(goalId: number): Promise<Record[]> {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM records
       WHERE goal_id = ?
       ORDER BY event_date DESC, id DESC`,
      [goalId],
      (error, rows: Record[]) => {
        if (error) return reject(error);

        resolve(rows);
      }
    );
  });
}

// Eliminar registo
export function deleteRecord(id: number): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM records WHERE id = ?",
      [id],
      function (error) {
        if (error) return reject(error);

        if (this.changes === 0) {
          return reject(new Error("Registo não encontrado"));
        }

        resolve();
      }
    );
  });
}
