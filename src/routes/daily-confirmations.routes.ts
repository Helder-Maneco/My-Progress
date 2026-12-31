import { Router } from "express";

import {
  createDailyConfirmation,
  getDailyConfirmationsByGoalId,
  deleteDailyConfirmation
} from "../services/daily-confirmations.service";

import type {
  CreateDailyConfirmationDTO
} from "../services/daily-confirmations.service";

import { isValidDate } from "../utils/date-validation";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Criar confirmação diária
router.post("/", async (req, res) => {
  try {
    if (!isObject(req.body)) {
      return res.status(400).json({
        error: "Corpo do pedido inválido"
      });
    }

    const data = req.body as unknown as CreateDailyConfirmationDTO;

    if (
      !Number.isInteger(data.goal_id) ||
      data.goal_id <= 0 ||
      !isValidDate(data.confirmation_date)
    ) {
      return res.status(400).json({
        error: "Dados inválidos para criar confirmação"
      });
    }

    const confirmation = await createDailyConfirmation(data);

    return res.status(201).json(confirmation);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Este dia já foi confirmado."
    ) {
      return res.status(409).json({
        error: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao criar confirmação. Verifica se o objectivo existe."
    });
  }
});

// Listar confirmações de um objectivo
router.get("/goal/:goalId", async (req, res) => {
  try {
    const goalId = Number(req.params.goalId);

    if (!Number.isInteger(goalId) || goalId <= 0) {
      return res.status(400).json({
        error: "ID do objectivo inválido"
      });
    }

    const confirmations = await getDailyConfirmationsByGoalId(goalId);

    return res.status(200).json(confirmations);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar confirmações"
    });
  }
});

// Eliminar confirmação diária
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID da confirmação inválido"
      });
    }

    await deleteDailyConfirmation(id);

    return res.status(200).json({
      message: "Confirmação removida com sucesso"
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Confirmação não encontrada"
    ) {
      return res.status(404).json({
        error: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao remover confirmação"
    });
  }
});

export default router;
