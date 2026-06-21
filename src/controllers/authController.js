const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const Otp = require("../models/Otp");
const sendEmail = require("../utils/sendEmail");

// Hàm tạo Token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// ==========================================
// 1. BƯỚC 1: GỬI OTP ĐĂNG KÝ
// ==========================================
exports.sendOtpToRegister = async (req, res) => {
  try {
    const { email } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      if (existingUser.status === "pending") {
        return res.status(400).json({
          message: "Tài khoản đang chờ Admin phê duyệt, vui lòng đợi!",
        });
      }
      return res.status(400).json({ message: "Email này đã được sử dụng!" });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.deleteMany({ email });
    await Otp.create({ email, otp: otpCode });
    const html = `Mã OTP để đăng ký tài khoản của bạn là: <strong>${otpCode}</strong>. Mã có hiệu lực trong 5 phút.`;
    await sendEmail({ email, subject: "Mã xác nhận đăng ký", html });
    res.status(200).json({ message: "Mã OTP đã được gửi đến email của bạn!" });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi server, không thể gửi OTP.",
      error: error.message,
    });
  }
};

// ==========================================
// 2. BƯỚC 2: XÁC NHẬN OTP & TẠO TÀI KHOẢN (PENDING)
// ==========================================
exports.verifyOtpAndRegister = async (req, res) => {
  try {
    const { email, password, fullName, otpCode } = req.body;

    const otpRecord = await Otp.findOne({ email }).sort({ createdAt: -1 });

    if (!otpRecord || otpRecord.otp !== otpCode) {
      return res
        .status(400)
        .json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Tạo User nhưng status là 'pending'
    const newUser = await User.create({
      email,
      password: hashedPassword,
      fullName,
      role: "user",
      avatar: {
        url: "https://sloganhay.com/wp-content/uploads/2026/03/avatar-facebook-mac-dinh-3.jpg",
        public_id: "",
      },
    });

    await Otp.deleteMany({ email });
    res.status(200).json({
      _id: newUser._id,
      fullName: newUser.fullName,
      role: newUser.role,
      avatar: newUser.avatar.url,
      token: generateToken(newUser._id, newUser.role),
    });
  } catch (error) {
    res.status(500).json({ message: "Lỗi server, không thể tạo tài khoản." });
  }
};

// ==========================================
// 4. ĐĂNG NHẬP
// ==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Email hoặc mật khẩu không đúng." });
    }

    // Kiểm tra trạng thái tài khoản
    if (user.status === "block") {
      return res.status(403).json({ message: "Tài khoản của bạn đã bị khóa." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ message: "Email hoặc mật khẩu không đúng." });
    }

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      role: user.role,
      avatar: user.avatar.url,
      email: user.email,
      token: generateToken(user._id, user.role),
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Lỗi server khi đăng nhập.", error: error.message });
  }
};

// ==========================================
// 5. ĐĂNG XUẤT
// ==========================================
exports.logout = async (req, res) => {
  // Với JWT (Bearer Token), đăng xuất chủ yếu được xử lý ở Frontend
  // bằng cách xóa Token khỏi localStorage/sessionStorage.
  // Ở backend, ta chỉ cần trả về thông báo thành công.
  res.status(200).json({ message: "Đã đăng xuất thành công!" });
};

// ==========================================
// 6. QUÊN MẬT KHẨU (Gửi Token qua mail)
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.status === "block") {
      return res
        .status(404)
        .json({ message: "Tài khoản không tồn tại hoặc đã bị khóa." });
    }

    // 1. Tạo một mã OTP gồm 6 chữ số (Dễ dàng cho user nhập vào form)
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // 2. Mã hóa OTP bằng SHA256 để lưu vào DB (Bảo mật, phòng trường hợp DB bị hack)

    await Otp.deleteMany({ email });
    await Otp.create({ email, otp: otpCode });
    // 4. Nội dung email chỉ chứa mã OTP (Không dùng link nữa)
    const html = `Mã xác nhận khôi phục mật khẩu của bạn là: ${otpCode}\n\nMã này sẽ hết hạn sau 5 phút. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.`;

    await sendEmail({
      email: user.email,
      subject: "Mã OTP khôi phục mật khẩu",
      html,
    });

    res.status(200).json({
      status: "success",
      message: "Mã OTP khôi phục mật khẩu đã được gửi đến email của bạn.",
    });
  } catch (error) {
    const user = await Otp.findOne({ email: req.body.email });
    if (user) {
      await Otp.deleteOne({ email: req.body.email });
    }
    res.status(500).json({ message: "Không thể gửi email khôi phục lúc này." });
  }
};

exports.verifyOtpAndResetPassword = async (req, res) => {
  try {
    const { email, otpCode, newPassword } = req.body;

    // 1. Kiểm tra xem người dùng có nhập đủ thông tin không
    if (!email || !otpCode || !newPassword) {
      return res.status(400).json({
        message: "Vui lòng cung cấp đủ email, mã OTP và mật khẩu mới.",
      });
    }

    // 2. Mã hóa lại mã OTP người dùng gửi lên bằng chuẩn SHA256 để so sánh với DB

    // 3. Tìm user có email khớp, OTP khớp và OTP chưa hết hạn
    const user = await Otp.findOne({
      email: email,
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn." });
    }

    if (user.otp !== otpCode) {
      return res
        .status(400)
        .json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    const updatedUser = await User.findOneAndUpdate(
      { email },
      { password: hashedPassword },
      { new: true },
    );
    await user.save();

    res.status(200).json({
      status: "success",
      message:
        "Tuyệt vời! Mật khẩu của bạn đã được cập nhật thành công. Vui lòng đăng nhập lại.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Có lỗi xảy ra trong quá trình đặt lại mật khẩu." });
  }
};
