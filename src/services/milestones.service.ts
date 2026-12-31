import { db } from "../database/connection";
import { calculateMilestones } from "./milestones-calculation";

export interface Milestone {
  id: number;
  goal_id: number;
  achieved_days: number;
  achieved_at: string;
}

export interface CreateMilestoneDTO {
  goal_id: number;
  achieved_days: number;
  achieved_at: string;
}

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

function insertMilestone(
  goalId: number,
  achievedDays: number,
  achievedAt: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO milestones (
        goal_id,
        achieved_days,
        achieved_at
      )
      VALUES (?, ?, ?)
      ON CONFLICT(goal_id, achieved_days, achieved_at)
      DO NOTHING
    `;

    db.run(
      sql,
      [goalId, achievedDays, achievedAt],
      error => {
        if (error) return reject(error);
        resolve();
      }
    );
  });
}

export function createMilestone(
  data: CreateMilestoneDTO
): Promise<Milestone> {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO milestones (
        goal_id,
        achieved_days,
        achieved_at
      )
      VALUES (?, ?, ?)
    `;

    db.run(
      sql,
      [
        data.goal_id,
        data.achieved_days,
        data.achieved_at
      ],
      function (error) {
        if (error) return reject(error);

        getMilestoneById(this.lastID)
          .then(resolve)
          .catch(reject);
      }
    );
  });
}

export function getMilestoneById(
  id: number
): Promise<Milestone> {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM milestones WHERE id = ?",
      [id],
      (error, row: Milestone | undefined) => {
        if (error) return reject(error);

        if (!row) {
          return reject(new Error("Conquista não encontrada"));
        }

        resolve(row);
      }
    );
  });
}

export function getMilestonesByGoalId(
  goalId: number
): Promise<Milestone[]> {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM milestones
       WHERE goal_id = ?
       ORDER BY achieved_days ASC`,
      [goalId],
      (error, rows: Milestone[]) => {
        if (error) return reject(error);
        resolve(rows);
      }
    );
  });
}

export async function syncGoalMilestones(
  goalId: number
): Promise<void> {
  const goal = await new Promise<{
    id: number;
    start_date: string;
  }>((resolve, reject) => {
    db.get(
      "SELECT id, start_date FROM goals WHERE id = ?",
      [goalId],
      (error, row: { id: number; start_date: string } | undefined) => {
        if (error) return reject(error);

        if (!row) {
          return reject(new Error("Objectivo não encontrado"));
        }

        resolve(row);
      }
    );
  });

  const records = await new Promise<
    { event_date: string }[]
  >((resolve, reject) => {
    db.all(
      `SELECT event_date FROM records
       WHERE goal_id = ?
       ORDER BY event_date ASC, id ASC`,
      [goalId],
      (error, rows: { event_date: string }[]) => {
        if (error) return reject(error);
        resolve(rows);
      }
    );
  });

  const milestones = calculateMilestones(
    goal.id,
    goal.start_date,
    getToday(),
    records.map(record => record.event_date)
  );

  for (const milestone of milestones) {
    await insertMilestone(
      milestone.goal_id,
      milestone.achieved_days,
      milestone.achieved_at
    );
  }
}

export function deleteMilestone(id: number): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM milestones WHERE id = ?",
      [id],
      function (error) {
        if (error) return reject(error);

        if (this.changes === 0) {
          return reject(new Error("Conquista não encontrada"));
        }

        resolve();
      }
    );
  });
}
