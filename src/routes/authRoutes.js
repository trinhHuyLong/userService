// routes/authRoutes.js
const express = require("express");
const router = express.Router();

// Import các hàm từ Controller
const {
  sendOtpToRegister,
  verifyOtpAndRegister,
  login,
  logout,
  forgotPassword,
  verifyOtpAndResetPassword,
} = require("../controllers/authController");

// Import Middlewares
const { protect, authorizeAdmin } = require("../middlewares/authMiddleware");

// ==========================================
// CÁC ROUTES CÔNG KHAI (Không cần đăng nhập)
// ==========================================
router.post("/send-otp", sendOtpToRegister); // Gửi OTP để đăng ký
router.post("/register", verifyOtpAndRegister); // Xác nhận OTP và tạo user (pending)
router.post("/login", login); // Đăng nhập
router.post("/forgot-password", forgotPassword); // Yêu cầu lấy lại mật khẩu
router.post("/reset-password", verifyOtpAndResetPassword); // Reset mật khẩu (sau khi xác nhận OTP)

router.post("/logout", protect, logout); // Đăng xuất

module.exports = router;
