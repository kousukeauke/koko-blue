const socket = io();
const messages = document.getElementById("messages");
const userList = document.getElementById("userList");
const msgInput = document.getElementById("msgInput");

let myId = null;
let name = prompt("名前を入力してください:");
let room = prompt("ルームキーを入力してください:");

// ルーム参加
socket.emit("joinRoom", { name, room });
document.getElementById("roomInfo").textContent = `ルーム: ${room}`;

// メッセージ送信
document.getElementById("sendBtn").onclick = () => {
  const msg = msgInput.value;
  if (msg) {
    socket.emit("chatMessage", msg);
    msgInput.value = "";
  }
};

// 受信
socket.on("chatMessage", ({ name: sender, text, senderId }) => {
  const div = document.createElement("div");
  div.classList.add("message");
  div.classList.add(senderId === socket.id ? "self" : "other");
  div.textContent = `${sender}: ${text}`;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

socket.on("systemMessage", (msg) => {
  const div = document.createElement("div");
  div.classList.add("system");
  div.textContent = msg;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
});

socket.on("updateUsers", (users) => {
  userList.innerHTML = "";
  users.forEach(u => {
    const li = document.createElement("li");
    li.textContent = u;
    userList.appendChild(li);
  });
});

// 再接続時
window.addEventListener("focus", () => {
  socket.emit("reconnectUser");
});
