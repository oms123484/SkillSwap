
import { useEffect } from "react";
import socket from "../services/socket";

const useSocket = (
  onNewMessage,
  onOnlineUsers,
  onUserStatusChanged,
  onUserTyping,
  onMessageStatusUpdated
) => {
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return;

    socket.on("new_message", onNewMessage);
    socket.on("online_users", onOnlineUsers);
    socket.on("user_status_changed", onUserStatusChanged);
    socket.on("user_typing", onUserTyping);
    socket.on("message_status_updated", onMessageStatusUpdated);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("new_message", onNewMessage);
      socket.off("online_users", onOnlineUsers);
      socket.off("user_status_changed", onUserStatusChanged);
      socket.off("user_typing", onUserTyping);
      socket.off("message_status_updated", onMessageStatusUpdated);

      // Do not disconnect the shared socket here.
    };
  }, [
    onNewMessage,
    onOnlineUsers,
    onUserStatusChanged,
    onUserTyping,
    onMessageStatusUpdated,
  ]);
};

export default useSocket;
