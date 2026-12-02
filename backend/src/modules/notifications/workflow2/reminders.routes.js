import { Router } from "express";
import { executar_lembretes_controller } from "./reminders.controller.js";

const router = Router();

router.post("/processar", executar_lembretes_controller);

export default router;