export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "7c3f9a5e2b8d4f1a6c9e3b7d5a2f8c4e1b6d9a7f3c5e8b2d4a1f6c9e7b3d5a2",
  adminEmail: process.env.ADMIN_EMAIL || "admin@example.com",
  adminPassword: process.env.ADMIN_PASSWORD || "123456",
  aiServiceUrl: process.env.AI_SERVICE_URL || "http://127.0.0.1:8005",

  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",

  scrapeIntervalMinutes: Number(process.env.SCRAPE_INTERVAL_MINUTES || 15),

  marketTimezone: process.env.MARKET_TIMEZONE || "Asia/Dhaka",
  marketOpenHour: Number(process.env.MARKET_OPEN_HOUR || 10),
  marketOpenMinute: Number(process.env.MARKET_OPEN_MINUTE || 0),
  marketCloseHour: Number(process.env.MARKET_CLOSE_HOUR || 14),
  marketCloseMinute: Number(process.env.MARKET_CLOSE_MINUTE || 30),
};