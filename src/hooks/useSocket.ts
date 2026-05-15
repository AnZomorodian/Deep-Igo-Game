import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { GameState } from "../types";

export function useSocket(roomId: string | null, userName: string, preferredColor?: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  useEffect(() => {
    const s = io();
    setSocket(s);

    if (roomId && userName) {
      s.emit("join-room", { roomId, userName, preferredColor });
      
      // Fetch initial state
      fetch(`/api/rooms/${roomId}`)
        .then(res => res.json())
        .then(data => {
          if (data.error) setError(data.error);
          else setGameState(data.state);
        });
    }

    s.on("state-update", (newState: GameState) => {
      setGameState(newState);
      setMoveError(null);
    });

    s.on("invalid-move", (msg: string) => {
      setMoveError(msg);
      // Auto-clear after 3 seconds
      setTimeout(() => setMoveError(null), 3000);
    });

    return () => {
      s.disconnect();
    };
  }, [roomId]);

  const makeMove = (x: number, y: number, color: string) => {
    if (socket && roomId) {
      socket.emit("move", { roomId, x, y, color });
    }
  };

  const pass = (color: string) => {
    if (socket && roomId) {
      socket.emit("pass", { roomId, color });
    }
  };

  const sendMessage = (text: string, sender: string) => {
    if (socket && roomId) {
      socket.emit("chat-message", { roomId, sender, text });
    }
  };

  const resign = (color: string) => {
    if (socket && roomId) {
      socket.emit("resign", { roomId, color });
    }
  };

  const offerDraw = (color: string) => {
    if (socket && roomId) {
      socket.emit("offer-draw", { roomId, color });
    }
  };

  const respondDraw = (color: string, accepted: boolean) => {
    if (socket && roomId) {
      socket.emit("respond-draw", { roomId, color, accepted });
    }
  };

  return { gameState, makeMove, pass, sendMessage, resign, offerDraw, respondDraw, error, moveError };
}
