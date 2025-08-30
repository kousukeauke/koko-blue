const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

let users = {};
let disconnectTimers = {};

io.on("connection", (socket) => {
  socket.on("joinRoom", ({ name, room }) => {
    users[socket.id] = { name, room };
    socket.join(room);

    io.to(room).emit("systemMessage", `${name} が入室しました`);
    updateUserList(room);
  });

  socket.on("chatMessage", (msg) => {
    const user = users[socket.id];
    if (user) {
      io.to(user.room).emit("chatMessage", {
        name: user.name,
        text: msg,
        senderId: socket.id
      });
    }
  });

  socket.on("changeName", (newName) => {
    const user = users[socket.id];
    if (user) {
      const oldName = user.name;
      user.name = newName;
      io.to(user.room).emit("systemMessage", `${oldName} が ${newName} に変更しました`);
      updateUserList(user.room);
    }
  });

  socket.on("disconnect", () => {
    const user = users[socket.id];
    if (user) {
      disconnectTimers[socket.id] = setTimeout(() => {
        io.to(user.room).emit("systemMessage", `${user.name} が退出しました`);
        delete users[socket.id];
        delete disconnectTimers[socket.id];
        updateUserList(user.room);
      }, 3600000); // 1時間
    }
  });

  socket.on("reconnectUser", () => {
    const user = users[socket.id];
    if (user && disconnectTimers[socket.id]) {
      clearTimeout(disconnectTimers[socket.id]);
      delete disconnectTimers[socket.id];
      io.to(user.room).emit("systemMessage", `${user.name} が再接続しました`);
      updateUserList(user.room);
    }
  });

  function updateUserList(room) {
    const roomUsers = Object.values(users)
      .filter(u => u.room === room)
      .map(u => u.name);
    io.to(room).emit("updateUsers", roomUsers);
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
