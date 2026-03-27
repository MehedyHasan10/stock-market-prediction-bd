import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { scrapeMarketData, scrapeHolidayData } from "../controllers/scrapeController.js";

const router = Router();

router.get("/dse", requireAuth, scrapeMarketData);
router.get("/holidays", requireAuth, scrapeHolidayData);

export default router;