// config/cloudinary.js
require("dotenv").config();
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

// 1. Cấu hình thông số tài khoản Cloudinary từ file .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

// 2. Thiết lập cấu hình lưu trữ (Nơi lưu, định dạng file cho phép)
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "diary_love_assets", // Tên thư mục sẽ tự động tạo trên Cloudinary của bạn
    allowed_formats: ["jpg", "jpeg", "png", "webp"], // Chỉ cho phép các định dạng ảnh này
    // Bạn có thể thêm cấu hình nén ảnh tự động tại đây nếu muốn:
    // transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
  },
});

// 3. Khởi tạo middleware Multer với cấu hình lưu trữ trên
const uploadCloud = multer({ storage: storage });

// Xuất cả bản thể cloudinary (để dùng hàm xóa) và middleware uploadCloud (để dùng ở file Route)
module.exports = {
  cloudinary,
  uploadCloud,
};
