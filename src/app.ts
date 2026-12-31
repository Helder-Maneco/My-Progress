import express from "express";
import "./database/connection";

import goalsRoutes from "./routes/goals.routes";
import recordsRoutes from "./routes/records.routes";
import milestonesRoutes from "./routes/milestones.routes";
import progressRoutes from "./routes/progress.routes";
import dailyConfirmationsRoutes from "./routes/daily-confirmations.routes";
import statisticsRoutes from "./routes/statistics.routes";

const app = express();

app.use(express.json());

// Servir os ficheiros do frontend
app.use(express.static("public"));

// Verificar API
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "My Progress API online"
  });
});

// Progresso
app.use("/api/goals", progressRoutes);

// Objectivos
app.use("/api/goals", goalsRoutes);

// Registos
app.use("/api/records", recordsRoutes);

// Conquistas
app.use("/api/milestones", milestonesRoutes);

// Confirmações diárias
app.use("/api/daily-confirmations", dailyConfirmationsRoutes);

// Estatísticas
app.use("/api/statistics", statisticsRoutes);

export default app;
