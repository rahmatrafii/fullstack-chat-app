import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    // ? ambil id user yang login saat ini
    const loggedInUserId = req.user._id;

    // ? ambil semua data user kecuali password dan keculai user yang login saat ini
    const filteredUsers = await User.find({
      _id: { $ne: loggedInUserId },
    }).select("-password");

    // ? kembalikan data user
    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    // ? ambil id yang sedang dichat user
    const { id: userToChatId } = req.params;

    // ? ambil id user saat ini
    const myId = req.user._id;

    // ? ambil semua data message yang pengirimnya user atau sebaliknya
    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    // ? kembalikan data user
    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    // ? ambil teks dan juga gambar
    const { text, image } = req.body;

    // ? ambil id yang dichat oleh user
    const { id: receiverId } = req.params;

    // ? ambil id user saat ini
    const senderId = req.user._id;

    // ? buat variable kosong
    let imageUrl;

    // ? jika ada gambar yang dikirim
    if (image) {
      // ! Upload base64 image to cloudinary
      // ? upload gambar yang dikirim ke cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      // ? simpan urlnya kedalam variable
      imageUrl = uploadResponse.secure_url;
    }

    // ? membuat instance dari model message dan diberi data yang kirim
    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    // ? menyimpannya ke dallam database
    await newMessage.save();

    // ? fungsi yang mengembalikan id socket milik penerima pesan
    const receiverSocketId = getReceiverSocketId(receiverId);

    // ? jika terhubung
    if (receiverSocketId) {
      // ? mengirimkan pesan baru ke penerima secara real-time menggunakan Socket.io.
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
