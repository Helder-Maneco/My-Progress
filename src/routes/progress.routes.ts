import { Router } from "express";
import { getGoalProgress } from "../services/progress.service";
import { syncGoalMilestones } from "../services/milestones.service";

const router = Router();

router.get("/:id/progress", async (req, res) => {
  try {
    const goalId = Number(req.params.id);

    if (!Number.isInteger(goalId) || goalId <= 0) {
      return res.status(400).json({
        error: "ID do objectivo inválido"
      });
    }

    // Actualizar conquistas automaticamente
    await syncGoalMilestones(goalId);

    // Calcular o progresso
    const progress = await getGoalProgress(goalId);

    return res.status(200).json(progress);

  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Objectivo não encontrado"
    ) {
      return res.status(404).json({ error: error.message });
    }

    if (
      error instanceof Error &&
      error.message.includes("Data inválida")
    ) {
      return res.status(400).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao calcular progresso"
    });
  }
});

export default router;
