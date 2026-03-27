import MarketSummary from "../models/MarketSummary.js";
import DailyPrice from "../models/DailyPrice.js";
import { getTodaySuggestion, getPredictionForSymbol } from "../services/aiService.js";
import { scrapeAndSaveMarketData } from "../services/marketScrapeService.js";
import {
  nowDhaka,
  formatDhaka,
  todayDhaka,
  isMarketClosedDhaka,
  getPreviousMarketOpenDate,
} from "../services/marketCalendarService.js";

export async function getSummary(req, res) {
  try {
    const today = nowDhaka();
    let dataDate = todayDhaka();

    if (await isMarketClosedDhaka(today)) {
      dataDate = await getPreviousMarketOpenDate(today);
    }

    console.log("🔥 getSummary called");

    // force scrape + save before reading summary
    const refreshResult = await scrapeAndSaveMarketData();
    console.log("🔄 refreshResult:", refreshResult);

    const summary = await MarketSummary.findOne({ marketDate: dataDate }).lean();

    return res.json(
      summary || {
        marketDate: dataDate,
        indices: {
          DSEX: 0,
          DSES: 0,
          DS30: 0,
        },
        totalTrade: 0,
        totalVolume: 0,
        totalValueMn: 0,
        issuesAdvanced: 0,
        issuesDeclined: 0,
        issuesUnchanged: 0,
      }
    );
  } catch (error) {
    console.error("getSummary error:", error);
    return res.status(500).json({ message: error.message });
  }
}

export async function getLatestStocks(req, res) {
  try {
    const today = nowDhaka();
    let dataDate = todayDhaka();

    if (await isMarketClosedDhaka(today)) {
      dataDate = await getPreviousMarketOpenDate(today);
    }

    const rows = await DailyPrice.find({ marketDate: dataDate })
      .sort({ changePercent: -1 })
      .lean();

    return res.json({ rows });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function getTodaySuggestionController(req, res) {
  try {
    const suggestion = await getTodaySuggestion();
    return res.json(suggestion || {});
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function getPredictionForSymbolController(req, res) {
  try {
    const { symbol } = req.params;
    const data = await getPredictionForSymbol(symbol);
    return res.json(data || {});
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}