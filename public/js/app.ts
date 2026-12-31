interface Goal {
  id: number;
  title: string;
  description: string | null;
  target_days: number;
  start_date: string;
  active: 0 | 1;
}

interface Progress {
  goal_id: number;
  days_since_start: number;
  current_streak: number;
  best_streak: number;
  total_interruptions: number;
  last_interruption_date: string | null;
}

interface Milestone {
  id: number;
  goal_id: number;
  achieved_days: number;
  achieved_at: string;
}

interface InterruptionRecord {
  id: number;
  goal_id: number;
  event_date: string;
  cause: string | null;
  description: string | null;
  lesson: string | null;
  created_at: string;
}

interface DailyConfirmation {
  id: number;
  goal_id: number;
  confirmation_date: string;
  created_at: string;
}

interface GoalCalendarData {
  goalId: number;
  records: InterruptionRecord[];
  confirmations: DailyConfirmation[];
}

interface MonthlyStatistics {
  month: string;
  confirmations: number;
  interruptions: number;
}

interface ConsistencyStatistics {
  total_days: number;
  confirmed_days: number;
  interruption_days: number;
  unconfirmed_days: number;
  consistency_percentage: number;
}

interface DailyStreak {
  date: string;
  streak: number;
}

interface GoalStatistics {
  goal_id: number;
  title: string;
  active: boolean;
  current_streak: number;
  best_streak: number;
  total_interruptions: number;
  last_interruption_date: string | null;
  consistency: ConsistencyStatistics;
  monthly: MonthlyStatistics[];
  daily_streak: DailyStreak[];
}

interface GeneralStatistics {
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

const API = "/api";

const currentStreakElement = document.querySelector("#current-streak")!;
const bestStreakElement = document.querySelector("#best-streak")!;
const interruptionsElement = document.querySelector("#total-interruptions")!;
const goalsList = document.querySelector("#goals-list")!;
const milestonesList = document.querySelector("#milestones-list")!;
const goalForm = document.querySelector<HTMLFormElement>("#goal-form")!;
const recordForm = document.querySelector<HTMLFormElement>("#record-form")!;
const recordGoalSelect = document.querySelector<HTMLSelectElement>("#record-goal")!;
const messageElement = document.querySelector("#app-message")!;

const calendarMonths = new Map<number, string>();

const generalStatisticsElement = document.querySelector("#general-statistics")!;
const generalMonthlyChartElement = document.querySelector("#general-monthly-chart")!;
const statisticsGoalSelect = document.querySelector<HTMLSelectElement>("#statistics-goal-select")!;
const goalStatisticsElement = document.querySelector("#goal-statistics")!;
const goalStreakChartElement = document.querySelector("#goal-streak-chart")!;

let currentGeneralStatistics: GeneralStatistics | null = null;


function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function showMessage(message: string, isError = false): void {
  messageElement.textContent = message;
  messageElement.className = isError ? "error-message" : "success-message";
}

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Erro HTTP ${response.status}`);
  }

  return data as T;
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

function getDateString(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day))
    .toISOString()
    .slice(0, 10);
}

function getCurrentMonth(): string {
  return getToday().slice(0, 7);
}

function changeMonth(month: string, amount: number): string {
  const [year, monthNumber] = month.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, monthNumber - 1 + amount, 1)
  );

  return date.toISOString().slice(0, 7);
}

// Calendário de actividade
function renderCalendar(
  goal: Goal,
  records: InterruptionRecord[],
  confirmations: DailyConfirmation[]
): string {
  const month = calendarMonths.get(goal.id) ?? getCurrentMonth();

  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  // A semana começa à segunda-feira
  const startingDay = (firstDay.getUTCDay() + 6) % 7;

  const monthName = new Intl.DateTimeFormat("pt-PT", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(firstDay);

  const interruptionDates = new Set(
    records.map(record => record.event_date)
  );

  const confirmationMap = new Map(
    confirmations.map(item => [
      item.confirmation_date,
      item
    ])
  );

  const today = getToday();

  const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  let daysHTML = "";

  for (const weekday of weekdays) {
    daysHTML += `
      <span class="calendar-weekday">${weekday}</span>
    `;
  }

  for (let i = 0; i < startingDay; i++) {
    daysHTML += `
      <span class="calendar-day empty"></span>
    `;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = getDateString(year, monthNumber - 1, day);

    const isBeforeStart = date < goal.start_date;
    const isFuture = date > today;
    const isInterrupted = interruptionDates.has(date);
    const confirmation = confirmationMap.get(date);

    let className = "calendar-day";
    let disabled = false;
    let title = date;

    if (isInterrupted) {
      className += " interrupted";
      disabled = true;
      title += " — Interrupção";
    } else if (isBeforeStart || isFuture) {
      className += " future";
      disabled = true;
      title += isFuture ? " — Dia futuro" : " — Antes do início";
    } else if (confirmation) {
      className += " confirmed";
      title += " — Confirmado manualmente";
    } else {
      className += " completed";
      title += " — Contabilizado automaticamente";
    }

    daysHTML += `
      <button
        type="button"
        class="${className}"
        data-calendar-date="${date}"
        data-calendar-goal="${goal.id}"
        ${confirmation ? `data-confirmation-id="${confirmation.id}"` : ""}
        ${disabled ? "disabled" : ""}
        title="${title}"
        aria-label="${title}"
      >
        ${day}
      </button>
    `;
  }

  return `
    <section class="calendar-section">
      <div class="calendar-header">
        <h4>${escapeHTML(monthName)}</h4>

        <div class="calendar-navigation">
          <button
            type="button"
            data-calendar-prev="${goal.id}"
            aria-label="Mês anterior"
          >‹</button>

          <button
            type="button"
            data-calendar-next="${goal.id}"
            aria-label="Mês seguinte"
          >›</button>
        </div>
      </div>

      <div class="calendar-grid">
        ${daysHTML}
      </div>

      <div class="calendar-legend">
        <span class="legend-item">
          <span class="legend-color legend-completed"></span>
          Automático
        </span>

        <span class="legend-item">
          <span class="legend-color legend-confirmed"></span>
          Confirmado
        </span>

        <span class="legend-item">
          <span class="legend-color legend-interrupted"></span>
          Interrupção
        </span>

        <span class="legend-item">
          <span class="legend-color legend-future"></span>
          Indisponível
        </span>
      </div>

      <p class="calendar-hint">
        Toca num dia disponível para adicionar ou retirar uma confirmação manual.
      </p>
    </section>
  `;
}

function renderGoals(
  goals: Goal[],
  progressList: Progress[],
  calendarData: GoalCalendarData[]
): void {
  if (goals.length === 0) {
    goalsList.innerHTML =
      '<p class="empty-message">Ainda não existem objectivos.</p>';
    return;
  }

  goalsList.innerHTML = goals.map(goal => {
    const progress = progressList.find(
      item => item.goal_id === goal.id
    );

    const calendar = calendarData.find(
      item => item.goalId === goal.id
    );

    if (!progress || !calendar) return "";

    const percentage = Math.min(
      (progress.current_streak / goal.target_days) * 100,
      100
    );

    return `
      <article class="goal-card">
        <h3>${escapeHTML(goal.title)}</h3>

        <p>${escapeHTML(goal.description ?? "Sem descrição")}</p>

        <div class="progress-track">
          <div
            class="progress-fill"
            style="width: ${percentage}%"
          ></div>
        </div>

        <p>
          ${progress.current_streak} / ${goal.target_days} dias
        </p>

        ${renderCalendar(
          goal,
          calendar.records,
          calendar.confirmations
        )}

        <button
          type="button"
          class="history-button"
          data-history-goal="${goal.id}"
        >
          Ver histórico
        </button>

        <div
          class="history-list"
          data-history-list="${goal.id}"
          hidden
        ></div>

        <button
          type="button"
          class="delete-button"
          data-delete-goal="${goal.id}"
        >
          Eliminar objectivo
        </button>
      </article>
    `;
  }).join("");
}

function renderHistory(records: InterruptionRecord[]): string {
  if (records.length === 0) {
    return '<p class="empty-message">Ainda não existem interrupções.</p>';
  }

  return records.map(record => `
    <article class="history-card">
      <strong>${escapeHTML(record.event_date)}</strong>

      <p><b>Causa:</b> ${escapeHTML(record.cause ?? "Não indicada")}</p>

      <p><b>Descrição:</b> ${escapeHTML(record.description ?? "Sem descrição")}</p>

      <p><b>Lição aprendida:</b> ${escapeHTML(record.lesson ?? "Não indicada")}</p>
    </article>
  `).join("");
}

function renderMilestones(
  milestones: Milestone[],
  goals: Goal[]
): void {
  if (milestones.length === 0) {
    milestonesList.innerHTML =
      '<p class="empty-message">Ainda não existem conquistas.</p>';
    return;
  }

  milestonesList.innerHTML = milestones.map(milestone => {
    const goal = goals.find(
      item => item.id === milestone.goal_id
    );

    return `
      <article class="milestone-card">
        <div>
          <strong>${milestone.achieved_days} dias</strong>
          <p>${escapeHTML(goal?.title ?? "Objectivo")}</p>
        </div>

        <p>${escapeHTML(milestone.achieved_at)}</p>
      </article>
    `;
  }).join("");
}

function renderStats(progressList: Progress[]): void {
  const current = Math.max(
    0,
    ...progressList.map(item => item.current_streak)
  );

  const best = Math.max(
    0,
    ...progressList.map(item => item.best_streak)
  );

  const interruptions = progressList.reduce(
    (total, item) => total + item.total_interruptions,
    0
  );

  currentStreakElement.textContent = String(current);
  bestStreakElement.textContent = String(best);
  interruptionsElement.textContent = String(interruptions);
}

function renderGoalOptions(goals: Goal[]): void {
  recordGoalSelect.innerHTML = `
    <option value="">Selecciona um objectivo</option>
    ${goals.map(goal => `
      <option value="${goal.id}">
        ${escapeHTML(goal.title)}
      </option>
    `).join("")}
  `;
}


function renderGeneralStatistics(stats: GeneralStatistics): void {
  const cards = [
    ["Objectivos", stats.total_goals],
    ["Activos", stats.active_goals],
    ["Confirmações", stats.confirmed_days],
    ["Interrupções", stats.total_interruptions],
    ["Consistência", `${stats.consistency_percentage}%`]
  ];

  generalStatisticsElement.innerHTML = cards.map(([label, value]) => `
    <article class="stat-card">
      <h3>${label}</h3>
      <p>${value}</p>
    </article>
  `).join("");

  renderGeneralMonthlyChart(stats.monthly);
}

function renderGeneralMonthlyChart(monthly: MonthlyStatistics[]): void {
  if (monthly.length === 0) {
    generalMonthlyChartElement.innerHTML =
      "<p>Ainda não existem dados mensais.</p>";
    return;
  }

  const width = 600;
  const height = 280;
  const left = 45;
  const right = 20;
  const top = 20;
  const bottom = 55;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;

  const maxValue = Math.max(
    1,
    ...monthly.flatMap(item => [
      item.confirmations,
      item.interruptions
    ])
  );

  const groupWidth = chartWidth / monthly.length;
  const barWidth = Math.min(18, groupWidth * 0.3);

  const bars = monthly.map((item, index) => {
    const center = left + groupWidth * (index + 0.5);
    const confirmationHeight =
      Math.max(0, item.confirmations) / maxValue * chartHeight;
    const interruptionHeight =
      Math.max(0, item.interruptions) / maxValue * chartHeight;

    const confirmationY = top + chartHeight - confirmationHeight;
    const interruptionY = top + chartHeight - interruptionHeight;

    const label = escapeHTML(item.month);

    return `
      <rect x="${center - barWidth - 2}"
        y="${confirmationY}"
        width="${barWidth}"
        height="${confirmationHeight}"
        rx="3"
        class="chart-confirmations">
        <title>Confirmações: ${item.confirmations}</title>
      </rect>

      <rect x="${center + 2}"
        y="${interruptionY}"
        width="${barWidth}"
        height="${interruptionHeight}"
        rx="3"
        class="chart-interruptions">
        <title>Interrupções: ${item.interruptions}</title>
      </rect>

      <text x="${center}" y="${height - 20}"
        text-anchor="middle" class="chart-label">${label}</text>
    `;
  }).join("");

  generalMonthlyChartElement.innerHTML = `
    <div class="chart-scroll">
      <svg viewBox="0 0 ${width} ${height}"
        role="img" aria-label="Gráfico mensal de confirmações e interrupções">
        <line x1="${left}" y1="${top + chartHeight}"
          x2="${width - right}" y2="${top + chartHeight}"
          class="chart-axis"/>
        ${bars}
      </svg>
    </div>
    <div class="chart-legend">
      <span><i class="legend-confirmations"></i> Confirmações</span>
      <span><i class="legend-interruptions"></i> Interrupções</span>
    </div>
  `;
}

function renderStatisticsGoalOptions(stats: GeneralStatistics): void {
  const previousValue = statisticsGoalSelect.value;

  statisticsGoalSelect.innerHTML = `
    <option value="">Selecciona um objectivo</option>
    ${stats.goals.map(goal => `
      <option value="${goal.goal_id}">
        ${escapeHTML(goal.title)}
      </option>
    `).join("")}
  `;

  if (stats.goals.some(goal =>
    String(goal.goal_id) === previousValue
  )) {
    statisticsGoalSelect.value = previousValue;
  } else if (stats.goals.length > 0) {
    statisticsGoalSelect.value = String(stats.goals[0].goal_id);
  }

  renderSelectedGoalStatistics();
}

function renderSelectedGoalStatistics(): void {
  if (!currentGeneralStatistics) return;

  const goalId = Number(statisticsGoalSelect.value);
  const goal = currentGeneralStatistics.goals.find(
    item => item.goal_id === goalId
  );

  if (!goal) {
    goalStatisticsElement.innerHTML =
      "<p>Selecciona um objectivo para consultar as estatísticas.</p>";
    goalStreakChartElement.innerHTML =
      "<p>Selecciona um objectivo.</p>";
    return;
  }

  const cards = [
    ["Sequência actual", goal.current_streak],
    ["Melhor sequência", goal.best_streak],
    ["Interrupções", goal.total_interruptions],
    ["Consistência", `${goal.consistency.consistency_percentage}%`],
    ["Dias confirmados", goal.consistency.confirmed_days],
    ["Dias por confirmar", goal.consistency.unconfirmed_days]
  ];

  goalStatisticsElement.innerHTML = `
    <h3>${escapeHTML(goal.title)}</h3>
    <div class="statistics-grid">
      ${cards.map(([label, value]) => `
        <article class="stat-card">
          <h3>${label}</h3>
          <p>${value}</p>
        </article>
      `).join("")}
    </div>
  `;

  renderGoalStreakChart(goal.daily_streak);
}

function renderGoalStreakChart(data: DailyStreak[]): void {
  if (data.length === 0) {
    goalStreakChartElement.innerHTML =
      "<p>Ainda não existem dados para este gráfico.</p>";
    return;
  }

  const visibleData = data.slice(-30);
  const width = 600;
  const height = 280;
  const left = 45;
  const right = 20;
  const top = 20;
  const bottom = 55;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;

  const maxValue = Math.max(
    1,
    ...visibleData.map(item => item.streak)
  );

  const points = visibleData.map((item, index) => {
    const x = visibleData.length === 1
      ? left + chartWidth / 2
      : left + index / (visibleData.length - 1) * chartWidth;

    const y = top + chartHeight -
      item.streak / maxValue * chartHeight;

    return { x, y, item };
  });

  const linePoints = points
    .map(point => `${point.x},${point.y}`)
    .join(" ");

  const circles = points.map(point => `
    <circle cx="${point.x}" cy="${point.y}" r="3.5"
      class="streak-point">
      <title>${escapeHTML(point.item.date)}: ${point.item.streak} dias</title>
    </circle>
  `).join("");

  const firstDate = escapeHTML(visibleData[0].date);
  const lastDate = escapeHTML(
    visibleData[visibleData.length - 1].date
  );

  goalStreakChartElement.innerHTML = `
    <div class="chart-scroll">
      <svg viewBox="0 0 ${width} ${height}"
        role="img" aria-label="Evolução diária da sequência">
        <line x1="${left}" y1="${top + chartHeight}"
          x2="${width - right}" y2="${top + chartHeight}"
          class="chart-axis"/>

        <polyline points="${linePoints}"
          class="streak-line"
          fill="none"/>

        ${circles}

        <text x="${left}" y="${height - 20}"
          class="chart-label">${firstDate}</text>

        <text x="${width - right}" y="${height - 20}"
          text-anchor="end" class="chart-label">${lastDate}</text>
      </svg>
    </div>
    <p class="chart-caption">
      Evolução dos últimos ${visibleData.length} dias.
    </p>
  `;
}

statisticsGoalSelect.addEventListener(
  "change",
  renderSelectedGoalStatistics
);

async function loadDashboard(): Promise<void> {
  try {
    const [goals, statistics] = await Promise.all([
      fetchAPI<Goal[]>("/goals"),
      fetchAPI<GeneralStatistics>("/statistics")
    ]);

    currentGeneralStatistics = statistics;

    renderGeneralStatistics(statistics);
    renderStatisticsGoalOptions(statistics);

    const activeGoals = goals.filter(goal => goal.active === 1);

    const results = await Promise.all(
      activeGoals.map(async goal => {
        const [
          progress,
          milestones,
          records,
          confirmations
        ] = await Promise.all([
          fetchAPI<Progress>(`/goals/${goal.id}/progress`),
          fetchAPI<Milestone[]>(`/milestones/goal/${goal.id}`),
          fetchAPI<InterruptionRecord[]>(`/records/goal/${goal.id}`),
          fetchAPI<DailyConfirmation[]>(
            `/daily-confirmations/goal/${goal.id}`
          )
        ]);

        return {
          progress,
          milestones,
          calendar: {
            goalId: goal.id,
            records,
            confirmations
          }
        };
      })
    );

    const progressList = results.map(result => result.progress);
    const milestones = results.flatMap(result => result.milestones);
    const calendarData = results.map(result => result.calendar);

    renderStats(progressList);
    renderGoals(activeGoals, progressList, calendarData);
    renderMilestones(milestones, activeGoals);
    renderGoalOptions(activeGoals);

  } catch (error) {
    console.error(error);
    showMessage("Não foi possível carregar os dados.", true);
  }
}

// Criar objectivo
goalForm.addEventListener("submit", async event => {
  event.preventDefault();

  const formData = new FormData(goalForm);

  const data = {
    title: String(formData.get("title")).trim(),
    description: String(formData.get("description")).trim(),
    target_days: Number(formData.get("target_days")),
    start_date: String(formData.get("start_date"))
  };

  try {
    await fetchAPI<Goal>("/goals", {
      method: "POST",
      body: JSON.stringify(data)
    });

    goalForm.reset();

    const dateInput =
      goalForm.querySelector<HTMLInputElement>('[name="start_date"]');

    if (dateInput) dateInput.value = getToday();

    showMessage("Objectivo criado com sucesso!");

    await loadDashboard();

  } catch (error) {
    showMessage(
      error instanceof Error ? error.message : "Erro ao criar objectivo.",
      true
    );
  }
});

// Registar interrupção
recordForm.addEventListener("submit", async event => {
  event.preventDefault();

  const formData = new FormData(recordForm);

  const data = {
    goal_id: Number(formData.get("goal_id")),
    event_date: String(formData.get("event_date")),
    cause: String(formData.get("cause")).trim(),
    description: String(formData.get("description")).trim(),
    lesson: String(formData.get("lesson")).trim()
  };

  try {
    await fetchAPI("/records", {
      method: "POST",
      body: JSON.stringify(data)
    });

    recordForm.reset();

    const dateInput =
      recordForm.querySelector<HTMLInputElement>('[name="event_date"]');

    if (dateInput) dateInput.value = getToday();

    showMessage("Interrupção registada com sucesso!");

    await loadDashboard();

  } catch (error) {
    showMessage(
      error instanceof Error ? error.message : "Erro ao registar interrupção.",
      true
    );
  }
});

// Histórico de interrupções
goalsList.addEventListener("click", async event => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) return;

  const button = target.closest<HTMLButtonElement>(
    "[data-history-goal]"
  );

  if (!button) return;

  const goalId = Number(button.dataset.historyGoal);

  const historyList = goalsList.querySelector<HTMLDivElement>(
    `[data-history-list="${goalId}"]`
  );

  if (!historyList) return;

  const isHidden = historyList.hidden;
  historyList.hidden = !isHidden;

  if (!isHidden) return;

  if (historyList.dataset.loaded === "true") return;

  try {
    historyList.innerHTML =
      '<p class="empty-message">A carregar histórico...</p>';

    const records = await fetchAPI<InterruptionRecord[]>(
      `/records/goal/${goalId}`
    );

    historyList.innerHTML = renderHistory(records);
    historyList.dataset.loaded = "true";

  } catch (error) {
    historyList.innerHTML =
      '<p class="error-message">Não foi possível carregar o histórico.</p>';

    console.error(error);
  }
});

// Navegação do calendário
goalsList.addEventListener("click", async event => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) return;

  const previousButton = target.closest<HTMLButtonElement>(
    "[data-calendar-prev]"
  );

  const nextButton = target.closest<HTMLButtonElement>(
    "[data-calendar-next]"
  );

  if (!previousButton && !nextButton) return;

  const button = previousButton ?? nextButton!;
  const goalId = Number(
    button.dataset.calendarPrev ?? button.dataset.calendarNext
  );

  const currentMonth =
    calendarMonths.get(goalId) ?? getCurrentMonth();

  calendarMonths.set(
    goalId,
    changeMonth(currentMonth, previousButton ? -1 : 1)
  );

  await loadDashboard();
});

// Adicionar ou retirar confirmação manual
goalsList.addEventListener("click", async event => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) return;

  const button = target.closest<HTMLButtonElement>(
    "[data-calendar-date]"
  );

  if (!button || button.disabled) return;

  const goalId = Number(button.dataset.calendarGoal);
  const date = button.dataset.calendarDate;
  const confirmationId = button.dataset.confirmationId;

  try {
    if (confirmationId) {
      await fetchAPI(
        `/daily-confirmations/${confirmationId}`,
        { method: "DELETE" }
      );

      showMessage(`Confirmação de ${date} removida.`);

    } else {
      await fetchAPI<DailyConfirmation>(
        "/daily-confirmations",
        {
          method: "POST",
          body: JSON.stringify({
            goal_id: goalId,
            confirmation_date: date
          })
        }
      );

      showMessage(`Dia ${date} confirmado manualmente!`);
    }

    await loadDashboard();

  } catch (error) {
    showMessage(
      error instanceof Error
        ? error.message
        : "Não foi possível actualizar a confirmação.",
      true
    );
  }
});

// Eliminar objectivo
goalsList.addEventListener("click", async event => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) return;

  const button = target.closest<HTMLButtonElement>(
    "[data-delete-goal]"
  );

  if (!button) return;

  const goalId = Number(button.dataset.deleteGoal);

  const confirmed = confirm(
    "Tens a certeza? A eliminação do objectivo também apaga os seus registos e conquistas. Esta acção não pode ser desfeita."
  );

  if (!confirmed) return;

  try {
    await fetchAPI(`/goals/${goalId}`, {
      method: "DELETE"
    });

    calendarMonths.delete(goalId);

    showMessage("Objectivo eliminado com sucesso!");

    await loadDashboard();

  } catch (error) {
    showMessage(
      error instanceof Error ? error.message : "Erro ao eliminar objectivo.",
      true
    );
  }
});

// Definir a data actual nos formulários
const today = getToday();

const goalDateInput =
  goalForm.querySelector<HTMLInputElement>('[name="start_date"]');

const recordDateInput =
  recordForm.querySelector<HTMLInputElement>('[name="event_date"]');

if (goalDateInput) goalDateInput.value = today;
if (recordDateInput) recordDateInput.value = today;

// Iniciar aplicação
loadDashboard();
