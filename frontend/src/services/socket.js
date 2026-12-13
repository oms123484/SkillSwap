
import { io } from "socket.io-client";

const socket = io(
    import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
    {
        autoConnect: false,
        transports: ["websocket"],
        auth: (callback) => {
            const token = localStorage.getItem("token");

            callback({ token });
        },
    });

export default socket;
