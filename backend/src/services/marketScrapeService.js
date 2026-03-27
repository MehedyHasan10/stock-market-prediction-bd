import DailyPrice from "../models/DailyPrice.js";
import MarketSummary from "../models/MarketSummary.js";
import Holiday from "../models/Holiday.js";
import { scrapeDSELatestSharePrice } from "../jobs/dseScraper.js";
import { scrapeDSEHolidayList } from "../jobs/dseHolidayScraper.js";
import { canStoreMarketDataNow, nowDhaka, todayDhaka } from "./marketCalendarService.js";

export async function refreshHolidayList() {
  const year = nowDhaka().year();
  const result = await scrapeDSEHolidayList(year);

  if (!result.ok) {
    throw new Error(result.message || "Holiday scraping failed");
  }

  await Holiday.deleteMany({ year });

  for (const row of result.data) {
    await Holiday.updateOne(
      { holidayDate: row.holidayDate },
      { $set: row },
      { upsert: true }
    );
  }

  return {
    success: true,
    year,
    count: result.data.length,
  };
}

export async function scrapeAndSaveMarketData() {
  console.log("🔥 scrapeAndSaveMarketData() called");

  const status = await canStoreMarketDataNow();
  const marketDate = todayDhaka();

  console.log("🕒 Store status:", status);
  console.log("📅 Market date:", marketDate);

  if (!status.ok) {
    console.log("⏭️ Skipped scraping:", status.reason);
    return {
      success: true,
      skipped: true,
      reason: status.reason,
      marketDate,
      count: 0,
    };
  }

  const result = await scrapeDSELatestSharePrice();

  console.log("📥 Scraper result ok:", result.ok);
  console.log("📊 Scraper indices:", result.indices);

  if (!result.ok) {
    throw new Error(result.message || "Scraping failed");
  }

  const rows = result.data || [];
  const indices = result.indices || {};

  if (!rows.length) {
    throw new Error("No market rows found");
  }

  for (const row of rows) {
    await DailyPrice.updateOne(
      { symbol: row.symbol, marketDate },
      { $set: { ...row, marketDate } },
      { upsert: true }
    );
  }

  const issuesAdvanced = rows.filter((r) => r.change > 0).length;
  const issuesDeclined = rows.filter((r) => r.change < 0).length;
  const issuesUnchanged = rows.filter((r) => r.change === 0).length;

  const totalTrade = rows.reduce((sum, r) => sum + (r.trade || 0), 0);
  const totalVolume = rows.reduce((sum, r) => sum + (r.volume || 0), 0);
  const totalValueMn = rows.reduce((sum, r) => sum + (r.valueMn || 0), 0);

  const summaryPayload = {
    marketDate,
    indices: {
      DSEX: Number(indices.DSEX || 0),
      DSES: Number(indices.DSES || 0),
      DS30: Number(indices.DS30 || 0),
    },
    totalTrade,
    totalVolume,
    totalValueMn,
    issuesAdvanced,
    issuesDeclined,
    issuesUnchanged,
  };

  console.log("💾 Summary payload:", summaryPayload);

  const savedSummary = await MarketSummary.findOneAndUpdate(
    { marketDate },
    {
      $set: summaryPayload,
    },
    { upsert: true, new: true }
  );

  console.log("✅ Saved summary indices:", savedSummary?.indices);

  return {
    success: true,
    skipped: false,
    count: rows.length,
    marketDate,
    indices: {
      DSEX: Number(indices.DSEX || 0),
      DSES: Number(indices.DSES || 0),
      DS30: Number(indices.DS30 || 0),
    },
  };
}