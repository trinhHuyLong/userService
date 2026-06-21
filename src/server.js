// server.js
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const initRoutes = require("./routes");

dotenv.config();
connectDB();

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173", // Cho phép chính xác Frontend Vite của bạn truy cập
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"], // Cho phép gửi kèm token Authorization
    credentials: true, // Cho phép trao đổi thông tin xác thực nếu cần
  }),
);
app.use(express.json());

// Khởi tạo các routes API
initRoutes(app);

app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  console.log("Lỗi server nội bộ:", err);
  res.status(statusCode).json({
    success: false,
    message: err.message || "Lỗi server nội bộ!",
  });
});

// LƯU Ý LỚN: Phải chạy bằng `server.listen` chứ KHÔNG ĐƯỢC dùng `app.listen`
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
