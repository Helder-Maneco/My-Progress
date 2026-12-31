import { Router } from "express";

import {
  createRecord,
  getRecordById,
  getRecordsByGoalId,
  deleteRecord
} from "../services/records.service";

import type {
  CreateRecordDTO
} from "../services/records.service";

import {
  syncGoalMilestones
} from "../services/milestones.service";

import { isValidDate } from "../utils/date-validation";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Criar interrupção
router.post("/", async (req, res) => {
  try {
    if (!isObject(req.body)) {
      return res.status(400).json({
        error: "Corpo do pedido inválido"
      });
    }

    const data = req.body as unknown as CreateRecordDTO;

    if (
      !Number.isInteger(data.goal_id) ||
      data.goal_id <= 0 ||
      !isValidDate(data.event_date)
    ) {
      return res.status(400).json({
        error: "Dados inválidos para criar o registo"
      });
    }

    const record = await createRecord(data);

    await syncGoalMilestones(record.goal_id);

    return res.status(201).json(record);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao criar registo. Verifica se o objectivo existe."
    });
  }
});

// Listar registos de um objectivo
router.get("/goal/:goalId", async (req, res) => {
  try {
    const goalId = Number(req.params.goalId);

    if (!Number.isInteger(goalId) || goalId <= 0) {
      return res.status(400).json({
        error: "ID do objectivo inválido"
      });
    }

    const records = await getRecordsByGoalId(goalId);

    return res.status(200).json(records);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar registos"
    });
  }
});

// Consultar registo específico
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID do registo inválido"
      });
    }

    const record = await getRecordById(id);

    return res.status(200).json(record);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Registo não encontrado"
    ) {
      return res.status(404).json({
        error: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar registo"
    });
  }
});

// Eliminar interrupção
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID do registo inválido"
      });
    }

    const record = await getRecordById(id);

    await deleteRecord(id);

    await syncGoalMilestones(record.goal_id);

    return res.status(200).json({
      message: "Registo eliminado com sucesso"
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Registo não encontrado"
    ) {
      return res.status(404).json({
        error: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Erro ao eliminar registo"
    });
  }
});

export default router;
