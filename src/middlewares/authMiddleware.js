// middlewares/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// 1. Kiểm tra xem user đã đăng nhập chưa (Token có hợp lệ không)
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Lấy token từ header (Bearer token)
      token = req.headers.authorization.split(" ")[1];

      // Giải mã token để lấy user ID
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Tìm user trong DB và gán vào req.user (không lấy password)
      req.user = await User.findById(decoded.id).select("-password");

      next(); // Cho phép đi tiếp vào Controller
    } catch (error) {
      return res
        .status(401)
        .json({ message: "Không có quyền truy cập, token hỏng hoặc hết hạn!" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Không tìm thấy token xác thực!" });
  }
};

// 2. Kiểm tra xem user có phải là Admin (Bạn gái bạn) không
exports.authorizeAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next(); // Là admin, cho đi tiếp
  } else {
    return res
      .status(403)
      .json({
        message:
          "Truy cập bị từ chối! Chỉ Admin mới có quyền thực hiện hành động này.",
      });
  }
};
