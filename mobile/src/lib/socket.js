import { io } from "socket.io-client";
import { API_ORIGIN, getAccessToken } from "../api/client";

/**
 * One live connection to api.recruitkr.com. The server authenticates the
 * handshake with the same access token as the REST API and pushes events to
 * this user's room: "message", "message-read", "typing", "application-updated".
 */
let socket = null;

export function connectSocket() {
  const token = getAccessToken();
  if (!token) return null;
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }
  socket = io(API_ORIGIN, {
    transports: ["websocket"],
    auth: { token },
    reconnectionDelay: 2000,
    reconnectionDelayMax: 15000,
  });
  // A token refreshed by the REST client is picked up on the next reconnect.
  socket.on("connect_error", () => {
    const fresh = getAccessToken();
    if (fresh) socket.auth = { token: fresh };
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

/** Subscribe to a server event; returns the unsubscribe function. */
export function onLive(event, handler) {
  const s = connectSocket();
  if (!s) return () => {};
  s.on(event, handler);
  return () => s.off(event, handler);
}
