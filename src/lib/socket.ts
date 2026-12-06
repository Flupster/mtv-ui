import { toast } from "react-toastify";
import { io, Socket } from "socket.io-client";

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io("https://minusten.tv", {
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  randomizationFactor: 0.5,
  autoConnect: true,
  transports: ["websocket"],
});

socket.on("disconnect", () => {
  toast.warn("Disconnected from the server");
});

socket.io.on("reconnect", () => {
  toast.success("Reconnected to the server");
});

socket.io.on("reconnect_failed", () => {
  toast.error("This is bad, we can't reconnect to the server, refresh the page in a few minutes", { autoClose: false });
});
