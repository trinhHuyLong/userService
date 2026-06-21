const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");

const initRoutes = (app) => {
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);

  // SỬA LẠI ĐOẠN NÀY (Bỏ cái '*' đi)
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Không tìm thấy đường dẫn ${req.originalUrl} trên server!`,
    });
  });
};

module.exports = initRoutes;
