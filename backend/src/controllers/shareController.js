import DailyPrice from "../models/DailyPrice.js";
import {
  nowDhaka,
  formatDhaka,
  isMarketClosedDhaka,
  getPreviousMarketOpenDate,
} from "../services/marketCalendarService.js";

export async function getShareSymbols(req, res) {
  try {
    const today = nowDhaka();
    const requestedDate = formatDhaka(today);

    let dataDate = requestedDate;

    if (await isMarketClosedDhaka(today)) {
      dataDate = await getPreviousMarketOpenDate(today);
    }

    const rows = await DailyPrice.find({ marketDate: dataDate })
      .select("symbol ltp close ycp")
      .sort({ symbol: 1 })
      .lean();

    return res.json({
      success: true,
      requestedDate,
      dataDate,
      total: rows.length,
      rows,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}