import axios from "axios";
import { env } from "../config/env.js";
import DailyPrice from "../models/DailyPrice.js";
import Prediction from "../models/Prediction.js";
import { todayDhaka } from "./marketCalendarService.js";

export async function getTodaySuggestion() {
  const marketDate = todayDhaka();

  let prediction = await Prediction.findOne({ marketDate }).sort({ confidence: -1 });
  if (prediction) return formatPrediction(prediction);

  const rows = await DailyPrice.find({ marketDate })
    .sort({ changePercent: -1 })
    .limit(20)
    .lean();

  if (!rows.length) return null;

  try {
    const { data } = await axios.post(`${env.aiServiceUrl}/predict/today`, { rows });

    prediction = await Prediction.findOneAndUpdate(
      { symbol: data.symbol, marketDate },
      {
        $set: {
          symbol: data.symbol,
          marketDate,
          signal: data.signal,
          confidence: data.confidence,
          targetMin: data.target_min,
          targetMax: data.target_max,
          model: data.model,
          summary: data.summary,
          volumeStrength: data.volume_strength,
        },
      },
      { upsert: true, new: true }
    );

    return formatPrediction(prediction);
  } catch {
    const best = rows[0];

    return {
      symbol: best.symbol,
      signal: best.changePercent > 2 ? "BUY" : "HOLD",
      confidence: 60,
      targetMin: Number((best.ltp * 1.02).toFixed(2)),
      targetMax: Number((best.ltp * 1.05).toFixed(2)),
      targetRange: `${(best.ltp * 1.02).toFixed(2)}–${(best.ltp * 1.05).toFixed(2)}`,
      model: "fallback-rule",
      summary: "AI service unavailable, fallback rule used.",
      volumeStrength: best.volume > 300000 ? "Strong" : "Normal",
    };
  }
}

export async function getPredictionForSymbol(symbol) {
  const marketDate = todayDhaka();
  const cleanSymbol = String(symbol || "").toUpperCase().trim();

  let prediction = await Prediction.findOne({ symbol: cleanSymbol, marketDate });
  if (prediction) return formatPrediction(prediction);

  const rows = await DailyPrice.find({ marketDate, symbol: cleanSymbol }).lean();
  if (!rows.length) return null;

  try {
    const { data } = await axios.post(`${env.aiServiceUrl}/predict/symbol`, { rows });

    prediction = await Prediction.findOneAndUpdate(
      { symbol: cleanSymbol, marketDate },
      {
        $set: {
          symbol: cleanSymbol,
          marketDate,
          signal: data.signal,
          confidence: data.confidence,
          targetMin: data.target_min,
          targetMax: data.target_max,
          model: data.model,
          summary: data.summary,
          volumeStrength: data.volume_strength,
        },
      },
      { upsert: true, new: true }
    );

    return formatPrediction(prediction);
  } catch {
    const row = rows[0];
    return {
      symbol: cleanSymbol,
      signal: row.changePercent > 2 ? "BUY" : row.changePercent < -2 ? "SELL" : "HOLD",
      confidence: 55,
      targetMin: Number((row.ltp * 0.99).toFixed(2)),
      targetMax: Number((row.ltp * 1.03).toFixed(2)),
      targetRange: `${(row.ltp * 0.99).toFixed(2)}–${(row.ltp * 1.03).toFixed(2)}`,
      model: "fallback-rule",
      summary: "AI service unavailable, fallback rule used.",
      volumeStrength: row.volume > 300000 ? "Strong" : "Normal",
    };
  }
}

function formatPrediction(prediction) {
  return {
    symbol: prediction.symbol,
    signal: prediction.signal,
    confidence: prediction.confidence,
    targetMin: prediction.targetMin,
    targetMax: prediction.targetMax,
    targetRange: `${prediction.targetMin}–${prediction.targetMax}`,
    model: prediction.model,
    summary: prediction.summary,
    volumeStrength: prediction.volumeStrength,
  };
}