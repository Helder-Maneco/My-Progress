import { Router } from "express";

import {
  getGeneralStatistics,
  getGoalStatistics
} from "../services/statistics.service";

const router = Router();

// Estatísticas gerais
router.get("/", async (_req, res) => {
  try {
    const statistics = await getGeneralStatistics();

    return res.status(200).json(statistics);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar estatísticas gerais."
    });
  }
});

// Estatísticas individuais
router.get("/goals/:id", async (req, res) => {
  try {
    const goalId = Number(req.params.id);

    if (!Number.isInteger(goalId) || goalId <= 0) {
      return res.status(400).json({
        error: "ID do objectivo inválido."
      });
    }

    const statistics = await getGoalStatistics(goalId);

    return res.status(200).json(statistics);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Objectivo não encontrado"
    ) {
      return res.status(404).json({
        error: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar estatísticas do objectivo."
    });
  }
});

export default router;
