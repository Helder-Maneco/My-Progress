import { Router } from "express";

import {
  createMilestone,
  getMilestoneById,
  getMilestonesByGoalId,
  deleteMilestone
} from "../services/milestones.service";

import type {
  CreateMilestoneDTO
} from "../services/milestones.service";

const router = Router();

// Criar conquista
router.post("/", async (req, res) => {
  try {
    const data = req.body as CreateMilestoneDTO;

    if (
      !Number.isInteger(data.goal_id) ||
      data.goal_id <= 0 ||
      !Number.isInteger(data.achieved_days) ||
      data.achieved_days <= 0 ||
      typeof data.achieved_at !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.achieved_at)
    ) {
      return res.status(400).json({
        error: "Dados inválidos para criar a conquista"
      });
    }

    const milestone = await createMilestone(data);

    return res.status(201).json(milestone);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao criar conquista."
    });
  }
});

// Listar conquistas de um objectivo
router.get("/goal/:goalId", async (req, res) => {
  try {
    const goalId = Number(req.params.goalId);

    if (!Number.isInteger(goalId) || goalId <= 0) {
      return res.status(400).json({
        error: "ID do objectivo inválido"
      });
    }

    const milestones = await getMilestonesByGoalId(goalId);

    return res.status(200).json(milestones);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar conquistas"
    });
  }
});

// Consultar conquista específica
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID da conquista inválido"
      });
    }

    const milestone = await getMilestoneById(id);

    return res.status(200).json(milestone);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Conquista não encontrada"
    ) {
      return res.status(404).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar conquista"
    });
  }
});

// Eliminar conquista
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID da conquista inválido"
      });
    }

    await deleteMilestone(id);

    return res.status(200).json({
      message: "Conquista eliminada com sucesso"
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Conquista não encontrada"
    ) {
      return res.status(404).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao eliminar conquista"
    });
  }
});

export default router;
