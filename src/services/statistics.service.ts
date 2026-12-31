import { db } from "../database/connection";

import {
  calculateProgress
} from "./progress-calculation";

import {
  calculateConsistency,
  calculateMonthlyStatistics,
  calculateDailyStreak,
  type ConsistencyResult,
  type MonthlyStatistics,
  type DailyStreak
} from "./statistics-calculation";

interface GoalRow {
  id: number;
  title: string;
  start_date: string;
  active: number;
}

interface DateRow {
  goal_id: number;
  date: string;
}

interface GoalStatistics {
  goal_id: number;
  title: string;
  active: boolean;
  current_streak: number;
  best_streak: number;
  total_interruptions: number;
  last_interruption_date: string | null;
  consistency: ConsistencyResult;
  monthly: MonthlyStatistics[];
  daily_streak: DailyStreak[];
}

interface StatisticsData {
  total_goals: number;
  active_goals: number;
  inactive_goals: number;
  total_days: number;
  confirmed_days: number;
  interruption_days: number;
  unconfirmed_days: number;
  total_interruptions: number;
  consistency_percentage: number;
  monthly: MonthlyStatistics[];
  goals: GoalStatistics[];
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

function queryAll<T>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(
      sql,
      params,
      (error: Error | null, rows: T[]) => {
        if (error) return reject(error);
        resolve(rows);
      }
    );
  });
}

function queryOne<T>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(
      sql,
      params,
      (error: Error | null, row: T | undefined) => {
        if (error) return reject(error);
        resolve(row);
      }
    );
  });
}

function emptyConsistency(): ConsistencyResult {
  return {
    total_days: 0,
    confirmed_days: 0,
    interruption_days: 0,
    unconfirmed_days: 0,
    consistency_percentage: 0
  };
}

function buildGoalStatistics(
  goal: GoalRow,
  today: string,
  confirmations: string[],
  interruptions: string[]
): GoalStatistics {
  const validConfirmations = confirmations.filter(
    date => date >= goal.start_date && date <= today
  );

  const validInterruptions = interruptions.filter(
    date => date >= goal.start_date && date <= today
  );

  const hasStarted = goal.start_date <= today;

  const consistency = hasStarted
    ? calculateConsistency(
        goal.start_date,
        today,
        validConfirmations,
        validInterruptions
      )
    : emptyConsistency();

  const progress = hasStarted
    ? calculateProgress(
        goal.id,
        goal.start_date,
        today,
        validInterruptions
      )
    : {
        current_streak: 0,
        best_streak: 0,
        total_interruptions: 0,
        last_interruption_date: null
      };

  return {
    goal_id: goal.id,
    title: goal.title,
    active: goal.active === 1,
    current_streak: progress.current_streak,
    best_streak: progress.best_streak,
    total_interruptions: progress.total_interruptions,
    last_interruption_date: progress.last_interruption_date,
    consistency,
    monthly: calculateMonthlyStatistics(
      validConfirmations,
      validInterruptions
    ),
    daily_streak: calculateDailyStreak(
      goal.start_date,
      today,
      validInterruptions
    )
  };
}

async function collectStatistics(
  goals: GoalRow[]
): Promise<GoalStatistics[]> {
  const today = getToday();

  const [confirmationRows, interruptionRows] = await Promise.all([
    queryAll<DateRow>(
      `SELECT goal_id, confirmation_date AS date
       FROM daily_confirmations`
    ),
    queryAll<DateRow>(
      `SELECT goal_id, event_date AS date
       FROM records`
    )
  ]);

  return goals.map(goal => {
    const confirmations = confirmationRows
      .filter(row => row.goal_id === goal.id)
      .map(row => row.date);

    const interruptions = interruptionRows
      .filter(row => row.goal_id === goal.id)
      .map(row => row.date);

    return buildGoalStatistics(
      goal,
      today,
      confirmations,
      interruptions
    );
  });
}

function combineMonthlyStatistics(
  goals: GoalStatistics[]
): MonthlyStatistics[] {
  const months = new Map<string, MonthlyStatistics>();

  for (const goal of goals) {
    for (const item of goal.monthly) {
      const current = months.get(item.month) ?? {
        month: item.month,
        confirmations: 0,
        interruptions: 0
      };

      current.confirmations += item.confirmations;
      current.interruptions += item.interruptions;

      months.set(item.month, current);
    }
  }

  return Array.from(months.values())
    .sort((a, b) => a.month.localeCompare(b.month));
}

function combineStatistics(
  goals: GoalStatistics[]
): StatisticsData {
  const totalDays = goals.reduce(
    (sum, goal) => sum + goal.consistency.total_days,
    0
  );

  const confirmedDays = goals.reduce(
    (sum, goal) => sum + goal.consistency.confirmed_days,
    0
  );

  const interruptionDays = goals.reduce(
    (sum, goal) => sum + goal.consistency.interruption_days,
    0
  );

  const unconfirmedDays = goals.reduce(
    (sum, goal) => sum + goal.consistency.unconfirmed_days,
    0
  );

  const totalInterruptions = goals.reduce(
    (sum, goal) => sum + goal.total_interruptions,
    0
  );

  return {
    total_goals: goals.length,
    active_goals: goals.filter(goal => goal.active).length,
    inactive_goals: goals.filter(goal => !goal.active).length,
    total_days: totalDays,
    confirmed_days: confirmedDays,
    interruption_days: interruptionDays,
    unconfirmed_days: unconfirmedDays,
    total_interruptions: totalInterruptions,
    consistency_percentage:
      totalDays > 0
        ? Number(((confirmedDays / totalDays) * 100).toFixed(2))
        : 0,
    monthly: combineMonthlyStatistics(goals),
    goals
  };
}

export async function getGeneralStatistics(): Promise<StatisticsData> {
  const goals = await queryAll<GoalRow>(
    `SELECT id, title, start_date, active
     FROM goals
     ORDER BY created_at DESC`
  );

  const statistics = await collectStatistics(goals);

  return combineStatistics(statistics);
}

export async function getGoalStatistics(
  goalId: number
): Promise<GoalStatistics> {
  const goal = await queryOne<GoalRow>(
    `SELECT id, title, start_date, active
     FROM goals
     WHERE id = ?`,
    [goalId]
  );

  if (!goal) {
    throw new Error("Objectivo não encontrado");
  }

  const statistics = await collectStatistics([goal]);

  return statistics[0];
}
