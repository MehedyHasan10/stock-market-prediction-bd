import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  getPortfolioItems,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
} from "../controllers/portfolioController.js";

const router = Router();

router.get("/", requireAuth, getPortfolioItems);
router.post("/", requireAuth, createPortfolioItem);
router.put("/:id", requireAuth, updatePortfolioItem);
router.delete("/:id", requireAuth, deletePortfolioItem);

export default router;