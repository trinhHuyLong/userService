const asyncHandler = require("express-async-handler");
const User = require("../models/User");

const { cloudinary } = require("../config/cloudinary");

// ==========================================
// 1. LẤY THÔNG TIN CÁ NHÂN (CỦA USER ĐANG ĐĂNG NHẬP)
// ==========================================
const getCurrent = asyncHandler(async (req, res) => {
  const { _id } = req.user;

  // Tìm user và loại bỏ trường password để bảo mật
  const user = await User.findById(_id).select("-password");

  return res.status(200).json({
    success: user ? true : false,
    data: user ? user : "Không tìm thấy người dùng",
  });
});

// ==========================================
// 2. CẬP NHẬT THÔNG TIN CÁ NHÂN
// ==========================================
const updateUser = asyncHandler(async (req, res) => {
  const { _id } = req.user;

  if (
    Object.keys(req.body).length === 0 &&
    (!req.files || Object.keys(req.files).length === 0)
  ) {
    throw new Error("Vui lòng cung cấp dữ liệu cần cập nhật");
  }

  const { fullName } = req.body;
  const dataToUpdate = {};

  if (fullName) dataToUpdate.fullName = fullName;

  // 1. Tìm thông tin user hiện tại trong DB để lấy public_id của ảnh cũ
  const currentUser = await User.findById(_id);

  // 2. Xử lý ảnh Avatar
  if (req.files && req.files.avatar) {
    // Nếu user đã có avatar cũ trước đó, tiến hành xóa trên Cloudinary
    if (currentUser.avatar && currentUser.avatar.public_id) {
      await cloudinary.uploader.destroy(currentUser.avatar.public_id);
    }
    // Gắn ảnh mới vào object để lưu xuống DB
    dataToUpdate.avatar = {
      url: req.files.avatar[0].path,
      public_id: req.files.avatar[0].filename,
    };
  }

  // 3. Xử lý ảnh Bìa (Cover Image)
  if (req.files && req.files.coverImage) {
    // Nếu user đã có cover cũ trước đó, tiến hành xóa trên Cloudinary
    if (currentUser.coverImage && currentUser.coverImage.public_id) {
      await cloudinary.uploader.destroy(currentUser.coverImage.public_id);
    }
    // Gắn ảnh bìa mới vào object
    dataToUpdate.coverImage = {
      url: req.files.coverImage[0].path,
      public_id: req.files.coverImage[0].filename,
    };
  }

  // 4. Lưu toàn bộ thay đổi xuống Database
  const updatedUser = await User.findByIdAndUpdate(_id, dataToUpdate, {
    returnDocument: "after",
  }).select("-password -role");

  console.log("Thông tin cập nhật:", dataToUpdate);

  return res.status(200).json({
    success: true,
    message: "Cập nhật thông tin thành công",
    data: updatedUser,
  });
});

// ==========================================
// 3. ADMIN: LẤY DANH SÁCH TOÀN BỘ USERS (CÓ TÌM KIẾM, SẮP XẾP)
// ==========================================
const getUsers = asyncHandler(async (req, res) => {
  const queries = { ...req.query };

  // Tách các trường đặc biệt ra khỏi query filter
  const excludeFields = ["limit", "sort", "page", "fields", "search"];
  excludeFields.forEach((el) => delete queries[el]);

  let formatedQueries = { ...queries };

  // Xử lý tìm kiếm (Search) theo fullName hoặc email
  if (req.query.search) {
    formatedQueries.$or = [
      { fullName: { $regex: req.query.search, $options: "i" } },
      { email: { $regex: req.query.search, $options: "i" } },
    ];
  }

  // Khởi tạo query command
  let queryCommand = User.find(formatedQueries).select("-password");

  // Xử lý sắp xếp (Sort)
  if (req.query.sort) {
    // Nếu user truyền sort=createdAt,-email -> đổi thành 'createdAt -email'
    const sortBy = req.query.sort.split(",").join(" ");
    queryCommand = queryCommand.sort(sortBy);
  } else {
    // Sắp xếp mặc định theo tên (fullName) theo bảng chữ cái
    queryCommand = queryCommand.sort("fullName");
  }

  // Xử lý giới hạn trường (Fields)
  if (req.query.fields) {
    const fields = req.query.fields.split(",").join(" ");
    queryCommand = queryCommand.select(fields);
  }

  // Xử lý phân trang (Pagination)
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20; // Mặc định lấy 20 user/trang
  const skip = (page - 1) * limit;
  queryCommand = queryCommand.skip(skip).limit(limit);

  // Thực thi lấy dữ liệu
  const users = await queryCommand;
  // Đếm tổng số lượng user thỏa mãn điều kiện (để làm phân trang ở Frontend)
  const counts = await User.countDocuments(formatedQueries);

  return res.status(200).json({
    success: true,
    counts,
    users,
  });
});

// ==========================================
// 4. ADMIN: XÓA USER BẤT KỲ
// ==========================================
const deleteUserByAdmin = asyncHandler(async (req, res) => {
  const { uid } = req.params;

  const user = await User.findByIdAndDelete(uid);

  return res.status(200).json({
    success: user ? true : false,
    message: user
      ? `Đã xóa user mang email '${user.email}' thành công`
      : "Không tìm thấy user để xóa",
  });
});

// ==========================================
// 5. LẤY THÔNG TIN CHI TIẾT 1 USER BẤT KỲ (DÀNH CHO XEM TRANG CÁ NHÂN)
// ==========================================
const getUser = asyncHandler(async (req, res) => {
  const { uid } = req.params;

  const user = await User.findById(uid).select("-password");

  return res.status(200).json({
    success: user ? true : false,
    data: user ? user : "Không tìm thấy người dùng",
  });
});

const getBlockUsers = asyncHandler(async (req, res) => {
  const blockUsers = await User.find({ status: "block" }).select("-password");

  return res.status(200).json({
    success: true,
    data: blockUsers,
  });
});

// ==========================================
// ADMIN: PHÊ DUYỆT TÀI KHOẢN
// ==========================================
const blockUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findById(userId);
  if (!user) {
    return res
      .status(404)
      .json({ success: false, message: "Không tìm thấy người dùng" });
  }

  // Đổi trạng thái thành active (hoặc trạng thái bạn đang dùng để cho phép đăng nhập)
  if (user.status === "block") {
    user.status = "active";
  } else {
    user.status = "block";
  }
  await user.save();

  return res.status(200).json({
    success: true,
    message: `Đã ${user.status === "block" ? "khóa" : "mở khóa"} tài khoản cho ${user.fullName}`,
  });
});

module.exports = {
  getCurrent,
  updateUser,
  getUsers,
  deleteUserByAdmin,
  getUser,
  getBlockUsers,
  blockUser,
};
