import { dateToDays } from "./progress-calculation";

export interface ConsistencyResult {
  total_days: number;
  confirmed_days: number;
  interruption_days: number;
  unconfirmed_days: number;
  consistency_percentage: number;
}

export interface MonthlyStatistics {
  month: string;
  confirmations: number;
  interruptions: number;
}

export interface DailyStreak {
  date: string;
  streak: number;
}

export function calculateConsistency(
  startDate: string,
  today: string,
  confirmationDates: string[],
  interruptionDates: string[]
): ConsistencyResult {
  const start = dateToDays(startDate);
  const end = dateToDays(today);

  if (start > end) {
    throw new Error("A data de início está no futuro.");
  }

  const validInterruptions = new Set(
    interruptionDates.filter(date => {
      const day = dateToDays(date);
      return day >= start && day <= end;
    })
  );

  const validConfirmations = new Set(
    confirmationDates.filter(date => {
      const day = dateToDays(date);

      return (
        day >= start &&
        day <= end &&
        !validInterruptions.has(date)
      );
    })
  );

  const totalDays = end - start + 1;
  const confirmedDays = validConfirmations.size;
  const interruptionDays = validInterruptions.size;
  const unconfirmedDays =
    totalDays - confirmedDays - interruptionDays;

  return {
    total_days: totalDays,
    confirmed_days: confirmedDays,
    interruption_days: interruptionDays,
    unconfirmed_days: unconfirmedDays,
    consistency_percentage: Number(
      ((confirmedDays / totalDays) * 100).toFixed(2)
    )
  };
}

export function calculateMonthlyStatistics(
  confirmationDates: string[],
  interruptionDates: string[]
): MonthlyStatistics[] {
  const months = new Map<string, MonthlyStatistics>();

  for (const date of confirmationDates) {
    const month = date.slice(0, 7);

    const current = months.get(month) ?? {
      month,
      confirmations: 0,
      interruptions: 0
    };

    current.confirmations++;
    months.set(month, current);
  }

  for (const date of interruptionDates) {
    const month = date.slice(0, 7);

    const current = months.get(month) ?? {
      month,
      confirmations: 0,
      interruptions: 0
    };

    current.interruptions++;
    months.set(month, current);
  }

  return Array.from(months.values())
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function calculateDailyStreak(
  startDate: string,
  today: string,
  interruptionDates: string[]
): DailyStreak[] {
  const start = dateToDays(startDate);
  const end = dateToDays(today);

  if (start > end) {
    return [];
  }

  const interruptions = new Set(
    interruptionDates.filter(date => {
      const day = dateToDays(date);
      return day >= start && day <= end;
    })
  );

  const history: DailyStreak[] = [];
  let streak = 0;

  for (let day = start; day <= end; day++) {
    const date = new Date(day * 86400000)
      .toISOString()
      .slice(0, 10);

    if (interruptions.has(date)) {
      streak = 0;
    } else if (day > start) {
      streak++;
    }

    history.push({
      date,
      streak
    });
  }

  return history;
}
