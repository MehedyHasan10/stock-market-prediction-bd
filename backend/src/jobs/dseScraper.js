import { chromium } from "playwright";
import { todayDhaka } from "../services/marketCalendarService.js";

function toNumber(value) {
  const cleaned = String(value || "")
    .replace(/,/g, "")
    .replace(/[^0-9.\-]/g, "")
    .trim();

  if (!cleaned) return 0;

  const num = Number(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

function isLikelySymbol(value) {
  const v = String(value || "").trim();
  return /^[A-Z0-9.&-]{2,20}$/.test(v) && !/^\d+$/.test(v);
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

async function getCellText(locator) {
  try {
    return cleanText(await locator.textContent());
  } catch {
    return "";
  }
}

async function scrapeIndices(page) {
  const result = {
    DSEX: 0,
    DSES: 0,
    DS30: 0,
  };

  try {
    await page.waitForLoadState("domcontentloaded");
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForSelector("table tr", { timeout: 30000 }).catch(() => {});
  } catch {}

  const rows = await page.locator("tr").all();

  for (const row of rows) {
    try {
      const rowText = cleanText(await row.innerText());
      if (!rowText) continue;

      const cells = row.locator("td");
      const count = await cells.count();
      if (count < 2) continue;

      const valueText = await getCellText(cells.nth(1));
      const value = toNumber(valueText);

      if (!result.DSEX && rowText.includes("DSEX Index")) {
        result.DSEX = value;
      } else if (!result.DSES && rowText.includes("DSES Index")) {
        result.DSES = value;
      } else if (!result.DS30 && rowText.includes("DS30 Index")) {
        result.DS30 = value;
      }
    } catch {}
  }

  // fallback with locator filters if needed
  if (!result.DSEX || !result.DSES || !result.DS30) {
    const getIndexValueFallback = async (label) => {
      try {
        const row = page.locator("tr").filter({
          has: page.getByText(label, { exact: false }),
        }).first();

        const cells = row.locator("td");
        const count = await cells.count();
        if (count < 2) return 0;

        return toNumber(await cells.nth(1).textContent());
      } catch {
        return 0;
      }
    };

    if (!result.DSEX) result.DSEX = await getIndexValueFallback("DSEX Index");
    if (!result.DSES) result.DSES = await getIndexValueFallback("DSES Index");
    if (!result.DS30) result.DS30 = await getIndexValueFallback("DS30 Index");
  }

  return result;
}

async function scrapeShareRows(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForSelector("table tbody tr", { timeout: 30000 });

  const rows = await page.locator("table tbody tr").evaluateAll((trs) =>
    trs.map((tr) =>
      Array.from(tr.querySelectorAll("td")).map((td) =>
        (td.textContent || "").replace(/\s+/g, " ").trim()
      )
    )
  );

  return rows
    .map((row) => {
      if (!row || row.length < 10) return null;

      let start = 0;

      if (/^\d+$/.test(row[0]) && isLikelySymbol(row[1])) {
        start = 1;
      }

      const symbol = row[start];
      if (!isLikelySymbol(symbol)) return null;

      const ltp = toNumber(row[start + 1]);
      const high = toNumber(row[start + 2]);
      const low = toNumber(row[start + 3]);
      const close = toNumber(row[start + 4]);
      const ycp = toNumber(row[start + 5]);

      let change = toNumber(row[start + 6]);
      let changePercent = toNumber(row[start + 7]);
      const trade = toNumber(row[start + 8]);
      const valueMn = toNumber(row[start + 9]);
      const volume = toNumber(row[start + 10]);

      if (!change && close && ycp) {
        change = Number((close - ycp).toFixed(2));
      }

      if ((!changePercent || changePercent > 100 || changePercent < -100) && ycp) {
        changePercent = Number((((change / ycp) * 100) || 0).toFixed(2));
      }

      return {
        symbol,
        marketDate: todayDhaka(),
        ltp,
        open: 0,
        high,
        low,
        close,
        ycp,
        change,
        changePercent,
        trade,
        valueMn,
        volume,
      };
    })
    .filter(Boolean);
}

function buildMarketSummary(data, indices) {
  const issuesAdvanced = data.filter((item) => item.change > 0).length;
  const issuesDeclined = data.filter((item) => item.change < 0).length;
  const issuesUnchanged = data.filter((item) => item.change === 0).length;

  const totalTrade = Number(
    data.reduce((sum, item) => sum + (item.trade || 0), 0).toFixed(3)
  );

  const totalValueMn = Number(
    data.reduce((sum, item) => sum + (item.valueMn || 0), 0).toFixed(3)
  );

  const totalVolume = Number(
    data.reduce((sum, item) => sum + (item.volume || 0), 0).toFixed(3)
  );

  return {
    marketDate: todayDhaka(),
    indices: {
      DSEX: indices?.DSEX || 0,
      DSES: indices?.DSES || 0,
      DS30: indices?.DS30 || 0,
    },
    issuesAdvanced,
    issuesDeclined,
    issuesUnchanged,
    totalTrade,
    totalValueMn,
    totalVolume,
  };
}

export async function scrapeDSELatestSharePrice() {
  const browser = await chromium.launch({
    headless: true,
  });

  const page = await browser.newPage();

  try {
    // Step 1: scrape index values
    await page.goto("https://dsebd.org/index.php", {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });

    const indices = await scrapeIndices(page);
    console.log("SCRAPED INDICES =>", indices);

    // Step 2: scrape DSEX daily share list
    await page.goto("https://dsebd.org/dseX_share.php", {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });

    const data = await scrapeShareRows(page);
    console.log("SCRAPED SHARE COUNT =>", data.length);

    // Step 3: build summary
    const summary = buildMarketSummary(data, indices);
    console.log("SCRAPED SUMMARY =>", summary);

    return {
      ok: true,
      count: data.length,
      indices,
      summary,
      data,
    };
  } catch (error) {
    console.error("SCRAPE ERROR =>", error);

    return {
      ok: false,
      message: error.message,
      count: 0,
      indices: {
        DSEX: 0,
        DSES: 0,
        DS30: 0,
      },
      summary: {
        marketDate: todayDhaka(),
        indices: {
          DSEX: 0,
          DSES: 0,
          DS30: 0,
        },
        issuesAdvanced: 0,
        issuesDeclined: 0,
        issuesUnchanged: 0,
        totalTrade: 0,
        totalValueMn: 0,
        totalVolume: 0,
      },
      data: [],
    };
  } finally {
    await browser.close();
  }
}