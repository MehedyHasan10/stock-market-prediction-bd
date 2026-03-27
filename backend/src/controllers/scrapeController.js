import MarketSummary from "../models/MarketSummary.js";
import DailyPrice from "../models/DailyPrice.js";
import {
  scrapeAndSaveMarketData,
  refreshHolidayList,
} from "../services/marketScrapeService.js";
import {
  nowDhaka,
  formatDhaka,
  isMarketClosedDhaka,
  getPreviousMarketOpenDate,
} from "../services/marketCalendarService.js";

export async function scrapeMarketData(req, res) {
  try {
    const today = nowDhaka();
    const requestedDate = formatDhaka(today);

    let dataDate = requestedDate;
    let marketClosed = false;

    if (await isMarketClosedDhaka(today)) {
      marketClosed = true;
      dataDate = await getPreviousMarketOpenDate(today);
    } else {
      await scrapeAndSaveMarketData();
    }

    const summary = await MarketSummary.findOne({
      marketDate: dataDate,
    }).lean();

    const rows = await DailyPrice.find({
      marketDate: dataDate,
    })
      .sort({ changePercent: -1 })
      .lean();

    return res.json({
      success: true,
      marketClosed,
      requestedDate,
      dataDate,
      summary: summary || {},
      total: rows.length,
      rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

export async function scrapeHolidayData(req, res) {
  try {
    const result = await refreshHolidayList();
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}