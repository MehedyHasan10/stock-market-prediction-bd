import { Router } from "express";
import {
  getLatestStocks,
  getSummary,
  getTodaySuggestionController,
  getPredictionForSymbolController,
} from "../controllers/marketController.js";

const router = Router();

router.get("/summary", getSummary);
router.get("/today-suggestion", getTodaySuggestionController);
router.get("/latest", getLatestStocks);
router.get("/predict/:symbol", getPredictionForSymbolController);

export default router;