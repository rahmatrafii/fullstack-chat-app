import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

// ? mengizinka cross agar klien port 5173 diizinkan mengakses server
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
  },
});

// ? mencetak key berupa user id, yang akan dipasangkan dengan value berupa socket id
export function getReceiverSocketId(userId) {
  return userSocketMap[userId];
}

// ! used to store online users
// ? object untuk menyimpan key berupa user id dan value berupa socket id
const userSocketMap = {}; // {userId: socketId}

// ?  menangkap event saat klien terhubung ke server.
io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  // ? mengambil userId dari parameter permintaan saat pengguna terhubung.
  const userId = socket.handshake.query.userId;

  // ? menympannya ke object
  if (userId) userSocketMap[userId] = socket.id;

  // ! io.emit() is used to send events to all the connected clients
  // ? mengirimkan daftar userId yang online ke semua klien yang terhubung.
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  // ? menangkap event saat pengguna memutuskan koneksi.
  socket.on("disconnect", () => {
    // ? menampilkan user yang diskoneck
    console.log("A user disconnected", socket.id);
    // ? menghapus user id dari daftar user yang online
    delete userSocketMap[userId];
    // ? mengirimpan data terbaru user yang sedang online
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { io, app, server };
