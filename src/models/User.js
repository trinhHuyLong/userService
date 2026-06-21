const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
    },
    // Thay đổi ở đây: Lưu thành Object gồm cả URL và Public ID để xóa
    avatar: {
      url: { type: String, default: "" },
      public_id: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: ["block", "active"],
      default: "active", // Mặc định tài khoản mới tạo sẽ ở trạng thái chờ duyệt
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("User", userSchema);
