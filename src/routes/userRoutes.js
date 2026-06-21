// routes/userRoutes.js
const express = require("express");
const router = express.Router();
const {
  getCurrent,
  updateUser,
  getUsers,
  deleteUserByAdmin,
  getUser,
  getBlockUsers,
  blockUser,
} = require("../controllers/userController");
const { protect, authorizeAdmin } = require("../middlewares/authMiddleware");

// Import middleware uploadCloud
const { uploadCloud } = require("../config/cloudinary");

// ========================================================
// Tất cả các routes trong file này đều yêu cầu đăng nhập
// ========================================================
router.use(protect);

// ========================================================
// 1. CÁC ROUTE TĨNH (KHÔNG CÓ DẤU :) PHẢI ĐẶT LÊN TRÊN
// ========================================================
router.get("/current", getCurrent);

// Admin: Lấy danh sách chờ duyệt (Đưa lên đây để không bị /:uid nuốt)
router.get("/block-users", authorizeAdmin, getBlockUsers);

// Admin: Lấy danh sách tất cả user
router.get("/", authorizeAdmin, getUsers);

// Cập nhật thông tin cá nhân (hứng 2 loại ảnh)
router.put(
  "/update",
  uploadCloud.fields([{ name: "avatar", maxCount: 1 }]),
  updateUser,
);

// ========================================================
// 2. CÁC ROUTE ĐỘNG (CÓ CHỨA DẤU :) PHẢI ĐẶT XUỐNG DƯỚI
// ========================================================

// Admin: Phê duyệt user
router.put("/:userId/block-user", authorizeAdmin, blockUser);

// Admin: Xóa user
router.delete("/:uid", authorizeAdmin, deleteUserByAdmin);

// Lấy thông tin 1 user bất kỳ
// (THẰNG NÀY DỄ BẮT NHẦM NHẤT NÊN BẮT BUỘC PHẢI NẰM DƯỚI CÙNG)
router.get("/:uid", getUser);

module.exports = router;
