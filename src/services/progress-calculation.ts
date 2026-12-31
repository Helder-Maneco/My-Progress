export interface ProgressCalculation {
  goal_id: number;
  days_since_start: number;
  current_streak: number;
  best_streak: number;
  total_interruptions: number;
  last_interruption_date: string | null;
}

export function dateToDays(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

  if (!match) {
    throw new Error(`Data inválida: ${date}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`Data inválida: ${date}`);
  }

  return Math.floor(timestamp / 86400000);
}

export function daysBetween(start: string, end: string): number {
  return dateToDays(end) - dateToDays(start);
}

export function calculateProgress(
  goalId: number,
  startDate: string,
  today: string,
  recordDates: string[]
): ProgressCalculation {
  const todayDays = dateToDays(today);
  const startDays = dateToDays(startDate);

  // Objectivo agendado: ainda não começou.
  if (startDays > todayDays) {
    return {
      goal_id: goalId,
      days_since_start: 0,
      current_streak: 0,
      best_streak: 0,
      total_interruptions: 0,
      last_interruption_date: null
    };
  }

  const interruptions = recordDates
    .map(date => ({
      date,
      days: dateToDays(date)
    }))
    .filter(record =>
      record.days >= startDays &&
      record.days <= todayDays
    )
    .sort((a, b) => a.days - b.days);

  let cycleStart = startDate;
  let bestStreak = 0;

  for (const interruption of interruptions) {
    const streak = daysBetween(
      cycleStart,
      interruption.date
    );

    bestStreak = Math.max(bestStreak, streak);
    cycleStart = interruption.date;
  }

  const currentStreak = daysBetween(cycleStart, today);

  bestStreak = Math.max(bestStreak, currentStreak);

  return {
    goal_id: goalId,
    days_since_start: daysBetween(startDate, today),
    current_streak: currentStreak,
    best_streak: bestStreak,
    total_interruptions: interruptions.length,
    last_interruption_date:
      interruptions.length > 0
        ? interruptions[interruptions.length - 1].date
        : null
  };
}
