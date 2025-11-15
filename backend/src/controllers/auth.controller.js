import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {
    // ? jika filed ada yang kosong kembalikan error message
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // ? jika pasword dibawah 6  karakter kembalikan error
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // ? cari akun dengan email yang dikirim
    const user = await User.findOne({ email });

    // ? jika ada kembalikan error
    if (user) return res.status(400).json({ message: "Email already exists" });

    // ? enkripsi password yang dikirim
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ? buat instace dari model user yang diisi data yang dikirim
    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    // ? berhasil membuat instance
    if (newUser) {
      // ! generate jwt token here
      generateToken(newUser._id, res);

      // ? simpan kedalam database
      await newUser.save();

      // ? beri respon berupa data
      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    // ? cari email
    const user = await User.findOne({ email });

    // ? jika tidak ada kembalikan error
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // ? cocokkan dengan password yang dikirim
    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    // ? jika ssalah kembalikan error
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // ? generate token baru
    generateToken(user._id, res);

    // ? kembalikan data user
    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logout = (req, res) => {
  try {
    // ? hapus token
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { profilePic } = req.body;
    const userId = req.user._id;

    // ? jika tidak ada foto kemmbalikan error
    if (!profilePic) {
      return res.status(400).json({ message: "Profile pic is required" });
    }

    // ? upload foto di cloudinary
    const uploadResponse = await cloudinary.uploader.upload(profilePic);
    //  ? upload link foto di database
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadResponse.secure_url },
      { new: true }
    );

    // ? kembalikan data user
    res.status(200).json(updatedUser);
  } catch (error) {
    console.log("error in update profile:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const checkAuth = (req, res) => {
  try {
    // ? kembalikan data user
    res.status(200).json(req.user);
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
