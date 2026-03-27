import cron from "node-cron";
import { env } from "../config/env.js";
import {
  scrapeAndSaveMarketData,
  refreshHolidayList,
} from "../services/marketScrapeService.js";
import {
  nowDhaka,
  isMarketClosedDhaka,
} from "../services/marketCalendarService.js";

function getCronExpression(interval) {
  if (interval === 20) return "*/20 * * * *";
  return "*/15 * * * *";
}

export function startJobs() {
  const expr = getCronExpression(env.scrapeIntervalMinutes);

  cron.schedule(
    "0 6 * * *",
    async () => {
      try {
        const result = await refreshHolidayList();
        console.log("Holiday refresh:", result);
      } catch (error) {
        console.error("Holiday refresh failed:", error.message);
      }
    },
    { timezone: env.marketTimezone }
  );

  cron.schedule(
    expr,
    async () => {
      try {
        const now = nowDhaka();

        // skip scraping on weekend/holiday
        if (await isMarketClosedDhaka(now)) {
          console.log("Market closed (weekend/holiday) - skipping scrape");
          return;
        }

        const result = await scrapeAndSaveMarketData();
        console.log("Market scrape:", result);
      } catch (error) {
        console.error("Scheduled scrape failed:", error.message);
      }
    },
    { timezone: env.marketTimezone }
  );
}