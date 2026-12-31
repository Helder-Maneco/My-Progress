import { Router } from "express";

import {
  createGoal,
  getAllGoals,
  getGoalById,
  updateGoal,
  deleteGoal
} from "../services/goals.service";

import type {
  CreateGoalDTO,
  UpdateGoalDTO
} from "../types/goal.types";

import { isValidDate } from "../utils/date-validation";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Criar objectivo
router.post("/", async (req, res) => {
  try {
    if (!isObject(req.body)) {
      return res.status(400).json({
        error: "Corpo do pedido inválido"
      });
    }

    const data = req.body as unknown as CreateGoalDTO;

    if (
      typeof data.title !== "string" ||
      data.title.trim() === "" ||
      !Number.isInteger(data.target_days) ||
      data.target_days <= 0 ||
      !isValidDate(data.start_date)
    ) {
      return res.status(400).json({
        error: "Dados inválidos para criar o objectivo"
      });
    }

    if (
      data.description !== undefined &&
      data.description !== null &&
      typeof data.description !== "string"
    ) {
      return res.status(400).json({
        error: "Descrição inválida"
      });
    }

    const goal = await createGoal(data);

    return res.status(201).json(goal);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao criar objectivo"
    });
  }
});

// Listar todos os objectivos
router.get("/", async (_req, res) => {
  try {
    const goals = await getAllGoals();

    return res.status(200).json(goals);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar objectivos"
    });
  }
});

// Consultar um objectivo
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    const goal = await getGoalById(id);

    return res.status(200).json(goal);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Objectivo não encontrado"
    ) {
      return res.status(404).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar objectivo"
    });
  }
});

// Actualizar objectivo
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    if (!isObject(req.body)) {
      return res.status(400).json({
        error: "Corpo do pedido inválido"
      });
    }

    const data = req.body as unknown as UpdateGoalDTO;

    const allowedFields = [
      "title",
      "description",
      "target_days",
      "start_date",
      "active"
    ];

    const receivedFields = Object.keys(data);

    if (
      receivedFields.length === 0 ||
      receivedFields.some(field => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        error: "Campos inválidos ou inexistentes"
      });
    }

    if (
      data.title !== undefined &&
      (typeof data.title !== "string" || data.title.trim() === "")
    ) {
      return res.status(400).json({
        error: "Título inválido"
      });
    }

    if (
      data.target_days !== undefined &&
      (!Number.isInteger(data.target_days) || data.target_days <= 0)
    ) {
      return res.status(400).json({
        error: "Número de dias inválido"
      });
    }

    if (
      data.description !== undefined &&
      data.description !== null &&
      typeof data.description !== "string"
    ) {
      return res.status(400).json({
        error: "Descrição inválida"
      });
    }

    if (
      data.active !== undefined &&
      data.active !== 0 &&
      data.active !== 1
    ) {
      return res.status(400).json({
        error: "Estado inválido"
      });
    }

    if (
      data.start_date !== undefined &&
      !isValidDate(data.start_date)
    ) {
      return res.status(400).json({
        error: "Data inválida"
      });
    }

    const goal = await updateGoal(id, data);

    return res.status(200).json(goal);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Objectivo não encontrado"
    ) {
      return res.status(404).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao actualizar objectivo"
    });
  }
});

// Eliminar objectivo
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    await deleteGoal(id);

    return res.status(200).json({
      message: "Objectivo eliminado com sucesso"
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Objectivo não encontrado"
    ) {
      return res.status(404).json({ error: error.message });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao eliminar objectivo"
    });
  }
});

export default router;
