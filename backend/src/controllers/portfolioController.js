import PortfolioItem from "../models/PortfolioItem.js";
import { getPredictionForSymbol } from "../services/aiService.js";

export async function getPortfolioItems(req, res) {
  try {
    const rows = await PortfolioItem.find()
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email")
      .lean();

    return res.json({ rows });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function createPortfolioItem(req, res) {
  try {
    const { symbol, action, entryPrice, quantity } = req.body;

    if (!symbol || !entryPrice || !quantity) {
      return res.status(400).json({ message: "symbol, entryPrice and quantity are required" });
    }

    const prediction = await getPredictionForSymbol(symbol);
    const nextDayPredictedPrice =
      prediction?.targetMax > 0
        ? Number(((prediction.targetMin + prediction.targetMax) / 2).toFixed(2))
        : 0;

    const totalAmount = Number(entryPrice) * Number(quantity);

    const row = await PortfolioItem.create({
      symbol: String(symbol).toUpperCase(),
      action: action || "BUY",
      entryPrice: Number(entryPrice),
      quantity: Number(quantity),
      totalAmount,
      nextDayPredictedPrice,
      createdBy: req.user.id,
    });

    return res.status(201).json({ message: "Portfolio item created", row });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function updatePortfolioItem(req, res) {
  try {
    const { id } = req.params;
    const { symbol, action, entryPrice, quantity } = req.body;

    const prediction = await getPredictionForSymbol(symbol);
    const nextDayPredictedPrice =
      prediction?.targetMax > 0
        ? Number(((prediction.targetMin + prediction.targetMax) / 2).toFixed(2))
        : 0;

    const totalAmount = Number(entryPrice) * Number(quantity);

    const row = await PortfolioItem.findByIdAndUpdate(
      id,
      {
        $set: {
          symbol: String(symbol).toUpperCase(),
          action: action || "BUY",
          entryPrice: Number(entryPrice),
          quantity: Number(quantity),
          totalAmount,
          nextDayPredictedPrice,
        },
      },
      { new: true }
    );

    if (!row) return res.status(404).json({ message: "Portfolio item not found" });

    return res.json({ message: "Portfolio item updated", row });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function deletePortfolioItem(req, res) {
  try {
    const { id } = req.params;

    const row = await PortfolioItem.findByIdAndDelete(id);
    if (!row) return res.status(404).json({ message: "Portfolio item not found" });

    return res.json({ message: "Portfolio item deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}