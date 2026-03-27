import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getShareSymbols } from "../controllers/shareController.js";

const router = Router();

router.get("/symbols", requireAuth, getShareSymbols);

export default router;