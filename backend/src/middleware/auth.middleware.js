import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const protectRoute = async (req, res, next) => {
  try {
    // ? ambil token dari cookies
    const token = req.cookies.jwt;

    // ? jika tidak ada token kembalikan error
    if (!token) {
      return res
        .status(401)
        .json({ message: "Unauthorized - No Token Provided" });
    }

    // ? mengecek ke valid tan token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ? jika tidak valid kembalikan error
    if (!decoded) {
      return res.status(401).json({ message: "Unauthorized - Invalid Token" });
    }

    // ? cari user dari database dan ambil semua data kecuali password
    const user = await User.findById(decoded.userId).select("-password");

    // ? jika tidak ada user return error
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ? isi object request dengan data user
    req.user = user;

    // ? lanjut ke middleware selanjutnya
    next();
  } catch (error) {
    console.log("Error in protectRoute middleware: ", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
