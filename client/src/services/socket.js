import { io } from 'socket.io-client';

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL && import.meta.env.VITE_SOCKET_URL !== '/') {
    return import.meta.env.VITE_SOCKET_URL;
  }
  const hostname = window.location.hostname || 'localhost';
  return `http://${hostname}:5001`;
};

export const SOCKET_URL = getSocketUrl();

export function createSocketConnection(token) {
  return io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}

