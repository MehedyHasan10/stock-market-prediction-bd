import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import Holiday from "../models/Holiday.js";
import { env } from "../config/env.js";

dayjs.extend(utc);
dayjs.extend(timezone);

export function nowDhaka() {
  return dayjs().tz(env.marketTimezone);
}

export function todayDhaka() {
  return nowDhaka().format("YYYY-MM-DD");
}

export function formatDhaka(dateObj) {
  return dateObj.tz(env.marketTimezone).format("YYYY-MM-DD");
}

export function isWeekendDhaka(dateObj = nowDhaka()) {
  const day = dateObj.day();
  return day === 5 || day === 6;
}

export function isWithinMarketHours(dateObj = nowDhaka()) {
  const open = dateObj
    .hour(env.marketOpenHour)
    .minute(env.marketOpenMinute)
    .second(0)
    .millisecond(0);

  const close = dateObj
    .hour(env.marketCloseHour)
    .minute(env.marketCloseMinute)
    .second(0)
    .millisecond(0);

  return dateObj.isAfter(open) && dateObj.isBefore(close);
}

export async function isHolidayDhaka(dateStr = todayDhaka()) {
  const row = await Holiday.findOne({ holidayDate: dateStr }).lean();
  return !!row;
}

export async function isMarketClosedDhaka(dateObj = nowDhaka()) {
  if (isWeekendDhaka(dateObj)) return true;

  const isHoliday = await isHolidayDhaka(formatDhaka(dateObj));
  return isHoliday;
}

export async function getPreviousMarketOpenDate(dateObj = nowDhaka()) {
  let cursor = dateObj.subtract(1, "day");

  while (true) {
    const weekend = isWeekendDhaka(cursor);
    const holiday = await isHolidayDhaka(formatDhaka(cursor));

    if (!weekend && !holiday) {
      return formatDhaka(cursor);
    }

    cursor = cursor.subtract(1, "day");
  }
}

export async function canStoreMarketDataNow() {
  const now = nowDhaka();

  if (isWeekendDhaka(now)) {
    return { ok: false, reason: "Weekend" };
  }

  const isHoliday = await isHolidayDhaka(formatDhaka(now));
  if (isHoliday) {
    return { ok: false, reason: "Official holiday" };
  }

  if (!isWithinMarketHours(now)) {
    return { ok: false, reason: "Outside market hours" };
  }

  return { ok: true, reason: "Market open" };
}