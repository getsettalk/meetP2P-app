import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Toast from "react-native-toast-message";

const WS_URL = "wss://meetp2p.onrender.com";
const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const ws = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const listeners = useRef([]);
  const joinedRooms = useRef(new Set()); // Track joined rooms

  useEffect(() => {
    connectWebSocket();
    return () => ws.current?.close();
  }, []);

  const connectWebSocket = () => {
    if (ws.current) return; // Already connected

    ws.current = new WebSocket(WS_URL);

    ws.current.onopen = () => {
      setIsConnected(true);
      Toast.show({ type: "success", text1: "Connected to signaling server" });
      console.log("WebSocket connected");
    };

    ws.current.onclose = () => {
      setIsConnected(false);
      Toast.show({ type: "error", text1: "Disconnected. Reconnecting..." });
      console.log("WebSocket disconnected. Reconnecting in 3s...");
      setTimeout(connectWebSocket, 3000);
    };

    ws.current.onerror = (e) => console.log("WS ERROR:", e.message);

    ws.current.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data);
        console.log("WS Message:", data);

        switch (data.type) {
          case "full":
            Toast.show({ type: "error", text1: "Room is full" });
            break;
          case "joined":
            Toast.show({ type: "success", text1: "Joined room" });
            break;
          case "peer-joined":
            Toast.show({ type: "info", text1: "Peer joined the room" });
            break;
          case "peer-left":
            Toast.show({ type: "info", text1: "Peer left the room" });
            break;
          case "error":
            Toast.show({ type: "error", text1: `Server error: ${data.reason}` });
            break;
        }

        listeners.current.forEach((cb) => cb(data));
      } catch (err) {
        console.log("WS Parse Error:", err);
      }
    };
  };

  const send = (obj) => {
    if (ws.current && isConnected) ws.current.send(JSON.stringify(obj));
    else console.log("WS not connected yet");
  };

  // --- Server-compatible methods ---
  const joinRoom = (roomId) => {
    if (joinedRooms.current.has(roomId)) {
      console.log(`[WS] Already joined room ${roomId}, skipping`);
      return;
    }
    joinedRooms.current.add(roomId);
    send({ type: "join", roomId });
  };

  const leaveRoom = (roomId) => {
    if (joinedRooms.current.has(roomId)) {
      send({ type: "leave", roomId });
      joinedRooms.current.delete(roomId);
    }
  };

  const sendOffer = (roomId, offer) => send({ type: "offer", roomId, offer });
  const sendAnswer = (roomId, answer) => send({ type: "answer", roomId, answer });
  const sendIceCandidate = (roomId, candidate) => send({ type: "candidate", roomId, candidate });

  const onMessage = (cb) => {
    listeners.current.push(cb);
    return () => {
      listeners.current = listeners.current.filter((fn) => fn !== cb);
    };
  };

  return (
    <WebSocketContext.Provider
      value={{
        ws,
        isConnected,
        joinRoom,
        leaveRoom,
        sendOffer,
        sendAnswer,
        sendIceCandidate,
        onMessage,
      }}
    >
      {children}
      <Toast />
    </WebSocketContext.Provider>
  );
};

export const useWS = () => useContext(WebSocketContext);
