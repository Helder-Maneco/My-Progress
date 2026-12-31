export interface CalculatedMilestone {
  goal_id: number;
  achieved_days: number;
  achieved_at: string;
}

export const MILESTONES = [7, 14, 30, 60, 90, 180];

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

function daysToDate(days: number): string {
  return new Date(days * 86400000)
    .toISOString()
    .slice(0, 10);
}

export function calculateMilestones(
  goalId: number,
  startDate: string,
  today: string,
  recordDates: string[]
): CalculatedMilestone[] {
  const startDays = dateToDays(startDate);
  const todayDays = dateToDays(today);

  // Objectivo agendado: ainda não existem conquistas.
  if (startDays > todayDays) {
    return [];
  }

  const interruptions = recordDates
    .map(date => dateToDays(date))
    .filter(date => date >= startDays && date <= todayDays)
    .sort((a, b) => a - b);

  const results: CalculatedMilestone[] = [];

  let cycleStart = startDays;

  function addMilestones(cycleLength: number): void {
    for (const milestone of MILESTONES) {
      if (cycleLength >= milestone) {
        results.push({
          goal_id: goalId,
          achieved_days: milestone,
          achieved_at: daysToDate(cycleStart + milestone)
        });
      }
    }
  }

  for (const interruption of interruptions) {
    addMilestones(interruption - cycleStart);
    cycleStart = interruption;
  }

  addMilestones(todayDays - cycleStart);

  return results;
}
