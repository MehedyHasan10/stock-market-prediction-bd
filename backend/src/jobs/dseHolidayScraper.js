import { chromium } from "playwright";
import dayjs from "dayjs";

function monthToNumber(monthName) {
  const months = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
  };
  return months[String(monthName || "").toLowerCase()] || 0;
}

function formatDate(year, month, day) {
  return dayjs(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`).format("YYYY-MM-DD");
}

function expandRawDate(rawDateText, year) {
  const text = String(rawDateText || "").replace(/\s+/g, " ").trim();

  let m = text.match(/^(\d{1,2}) ([A-Za-z]+)$/);
  if (m) {
    const day = Number(m[1]);
    const month = monthToNumber(m[2]);
    return month ? [formatDate(year, month, day)] : [];
  }

  m = text.match(/^(\d{1,2})-(\d{1,2}) ([A-Za-z]+)$/);
  if (m) {
    const startDay = Number(m[1]);
    const endDay = Number(m[2]);
    const month = monthToNumber(m[3]);
    if (!month) return [];
    const arr = [];
    for (let d = startDay; d <= endDay; d += 1) {
      arr.push(formatDate(year, month, d));
    }
    return arr;
  }

  m = text.match(/^(\d{1,2}) ([A-Za-z]+) - (\d{1,2}) ([A-Za-z]+)$/);
  if (m) {
    const startDay = Number(m[1]);
    const startMonth = monthToNumber(m[2]);
    const endDay = Number(m[3]);
    const endMonth = monthToNumber(m[4]);
    if (!startMonth || !endMonth) return [];

    const arr = [];
    let cursor = dayjs(formatDate(year, startMonth, startDay));
    const end = dayjs(formatDate(year, endMonth, endDay));

    while (cursor.isBefore(end) || cursor.isSame(end, "day")) {
      arr.push(cursor.format("YYYY-MM-DD"));
      cursor = cursor.add(1, "day");
    }
    return arr;
  }

  return [];
}

export async function scrapeDSEHolidayList(year = new Date().getFullYear()) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto("https://www.dsebd.org/hts.php", {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });

    await page.waitForSelector("table tr", { timeout: 30000 });

    const tables = await page.locator("table").evaluateAll((tableEls) =>
      tableEls.map((table) => {
        const rows = Array.from(table.querySelectorAll("tr")).map((tr) =>
          Array.from(tr.querySelectorAll("th, td")).map((td) =>
            (td.textContent || "").replace(/\s+/g, " ").trim()
          )
        );
        return rows;
      })
    );

    let holidayRows = [];

    for (const table of tables) {
      if (!table.length) continue;
      const header = table[0].join(" | ").toLowerCase();
      if (header.includes("name of holiday") && header.includes("date")) {
        holidayRows = table.slice(1);
        break;
      }
    }

    const data = [];

    for (const row of holidayRows) {
      if (row.length < 4) continue;

      const holidayName = row[0];
      const rawDateText = row[1];
      const day = row[2];
      const noOfDays = row[3];

      const expandedDates = expandRawDate(rawDateText, year);

      for (const holidayDate of expandedDates) {
        data.push({
          year,
          holidayName,
          holidayDate,
          day,
          rawDateText,
          noOfDays,
        });
      }
    }

    return {
      ok: true,
      count: data.length,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      message: error.message,
      data: [],
    };
  } finally {
    await browser.close();
  }
}