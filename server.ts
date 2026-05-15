import express from "express";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import { open } from "sqlite";
import sqlite3 from "sqlite3";
import { nanoid } from "nanoid";

async function startServer() {
  console.log("Starting server process...");
  const app = express();
  const httpServer = createServer(app);
  
  // Database setup - using absolute path for robustness
  const dbPath = path.join(process.cwd(), "database.sqlite");
  console.log(`Initializing database at: ${dbPath}`);
  
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  await db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      name TEXT,
      state TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Game Logic Helper
  const BOARD_SIZE = 19;

  function getNeighbors(x: number, y: number, size: number) {
    const neighbors = [];
    if (x > 0) neighbors.push({ x: x - 1, y });
    if (x < size - 1) neighbors.push({ x: x + 1, y });
    if (y > 0) neighbors.push({ x, y: y - 1 });
    if (y < size - 1) neighbors.push({ x, y: y + 1 });
    return neighbors;
  }

  function getGroup(board: (string | null)[][], x: number, y: number) {
    const size = board.length;
    const color = board[y][x];
    if (!color) return null;

    const group = [{ x, y }];
    const visited = new Set([`${x},${y}`]);
    const liberties = new Set<string>();

    let i = 0;
    while (i < group.length) {
      const current = group[i++];
      for (const next of getNeighbors(current.x, current.y, size)) {
        const nextColor = board[next.y][next.x];
        const key = `${next.x},${next.y}`;
        if (nextColor === color) {
          if (!visited.has(key)) {
            visited.add(key);
            group.push(next);
          }
        } else if (nextColor === null) {
          liberties.add(key);
        }
      }
    }

    return { group, liberties: Array.from(liberties) };
  }

  function processMove(board: (string | null)[][], x: number, y: number, color: string) {
    const size = board.length;
    if (board[y][x]) return { success: false, error: "Point is already occupied" };

    const newBoard = board.map(row => [...row]);
    newBoard[y][x] = color;

    let capturedTotal = 0;
    const opponentColor = color === "black" ? "white" : "black";
    
    // Check neighbors for captures
    for (const neighbor of getNeighbors(x, y, size)) {
      if (newBoard[neighbor.y][neighbor.x] === opponentColor) {
        const result = getGroup(newBoard, neighbor.x, neighbor.y);
        if (result && result.liberties.length === 0) {
          // Captured!
          for (const stone of result.group) {
            newBoard[stone.y][stone.x] = null;
            capturedTotal++;
          }
        }
      }
    }

    // Check suicide
    const selfResult = getGroup(newBoard, x, y);
    if (selfResult && selfResult.liberties.length === 0) {
      return { success: false, error: "Suicide move is illegal" };
    }

    return { success: true, board: newBoard, captured: capturedTotal };
  }

  // API Routes
  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  app.post("/api/rooms", async (req, res) => {
    try {
      const { name, size, userName, preferredColor, timeSettings } = req.body;
      const boardSize = size || 19;
      const initialTime = (timeSettings?.initial || 600); // Default 10 mins
      const id = nanoid(6).toUpperCase();
      
      const isBlack = preferredColor === "black" || !preferredColor;

      const initialState = {
        board: Array(boardSize).fill(null).map(() => Array(boardSize).fill(null)),
        turn: "black",
        capturedWhite: 0,
        capturedBlack: 0,
        history: [],
        lastPass: false,
        gameOver: false,
        messages: [],
        moveLog: ["Game created"],
        blackName: isBlack ? userName : null,
        whiteName: !isBlack ? userName : null,
        size: boardSize,
        blackTime: initialTime,
        whiteTime: initialTime,
        timeSettings: {
          initial: initialTime,
          increment: timeSettings?.increment || 0
        },
        lastActionTime: Date.now()
      };
      await db.run("INSERT INTO rooms (id, name, state) VALUES (?, ?, ?)", [id, name || "Unnamed Room", JSON.stringify(initialState)]);
      res.json({ id });
    } catch (err) {
      console.error("Error creating room:", err);
      res.status(500).json({ error: "Failed to create room" });
    }
  });

  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [req.params.id]);
      if (!room) return res.status(404).json({ error: "Room not found" });
      const state = JSON.parse(room.state);
      
      // Calculate current time if game is ongoing
      if (!state.gameOver && state.history.length > 0) {
        const now = Date.now();
        const elapsed = Math.floor((now - state.lastActionTime) / 1000);
        if (state.turn === "black") {
          state.blackTime = Math.max(0, state.blackTime - elapsed);
        } else {
          state.whiteTime = Math.max(0, state.whiteTime - elapsed);
        }
      }
      
      res.json({ ...room, state });
    } catch (err) {
      console.error("Error fetching room:", err);
      res.status(500).json({ error: "Failed to fetch room" });
    }
  });

  // Socket.io
  io.on("connection", (socket) => {
    console.log("A user connected", socket.id);

    async function emitState(roomId: string, state?: any) {
      if (!state) {
        const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
        if (!room) return;
        state = JSON.parse(room.state);
      }
      if (state) {
        const clients = io.sockets.adapter.rooms.get(roomId);
        state.spectatorCount = clients ? clients.size : 0;
        io.to(roomId).emit("state-update", state);
      }
    }

    socket.on("join-room", async ({ roomId, userName, preferredColor }) => {
      socket.join(roomId);
      (socket as any).roomId = roomId;
      console.log(`User ${userName} (${socket.id}) joined room ${roomId}`);
      
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (room) {
        let state = JSON.parse(room.state);
        let changed = false;

        // Try to assign preferred color if available
        if (preferredColor === "black" && !state.blackName) {
          state.blackName = userName;
          state.moveLog.push(`${userName} joined as Black`);
          changed = true;
        } else if (preferredColor === "white" && !state.whiteName) {
          state.whiteName = userName;
          state.moveLog.push(`${userName} joined as White`);
          changed = true;
        } else {
          // Assign whatever is left
          if (!state.blackName && state.whiteName !== userName) {
            state.blackName = userName;
            state.moveLog.push(`${userName} joined as Black`);
            changed = true;
          } else if (!state.whiteName && state.blackName !== userName) {
            state.whiteName = userName;
            state.moveLog.push(`${userName} joined as White`);
            changed = true;
          }
        }

        if (changed) {
          state.lastActionTime = Date.now();
          await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
        }
        await emitState(roomId, state);
      }
    });

    socket.on("move", async ({ roomId, x, y, color }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      if (state.turn !== color || state.gameOver) return;

      // Update time before processing move
      const now = Date.now();
      const elapsed = Math.floor((now - state.lastActionTime) / 1000);
      if (color === "black") {
        state.blackTime = Math.max(0, state.blackTime - elapsed) + (state.timeSettings?.increment || 0);
      } else {
        state.whiteTime = Math.max(0, state.whiteTime - elapsed) + (state.timeSettings?.increment || 0);
      }
      state.lastActionTime = now;

      if ((color === "black" && state.blackTime <= 0) || (color === "white" && state.whiteTime <= 0)) {
        state.gameOver = true;
        state.moveLog.push(`${color === "black" ? "Black" : "White"} lost on time`);
        await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
        await emitState(roomId, state);
        return;
      }

      const result = processMove(state.board, x, y, color);
      if (!result.success) {
        socket.emit("invalid-move", result.error || "Illegal move");
        return;
      }

      // Ko rule check (simplified: compare with previous board)
      const boardStr = JSON.stringify(result.board);
      if (state.history.includes(boardStr)) {
        socket.emit("invalid-move", "Ko rule: Position has appeared recently");
        return;
      }

      // Update state
      state.board = result.board;
      state.turn = color === "black" ? "white" : "black";
      if (color === "black") state.capturedWhite += result.captured;
      else state.capturedBlack += result.captured;
      
      state.history.push(JSON.stringify(state.board));
      if (state.history.length > 5) state.history.shift(); // Keep small history
      state.lastPass = false;

      const coord = "ABCDEFGHJKLMNOPQRST"[x] + (state.size - y);
      state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} placed at ${coord}`);
      if (result.captured > 0) {
        state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} captured ${result.captured} stone${result.captured > 1 ? 's' : ''}`);
      }

      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("pass", async ({ roomId, color }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      if (state.turn !== color || state.gameOver) return;

      // Update time
      const now = Date.now();
      const elapsed = Math.floor((now - state.lastActionTime) / 1000);
      if (color === "black") {
        state.blackTime = Math.max(0, state.blackTime - elapsed);
      } else {
        state.whiteTime = Math.max(0, state.whiteTime - elapsed);
      }
      state.lastActionTime = now;

      if (state.lastPass) {
        state.gameOver = true;
      } else {
        state.lastPass = true;
      }

      state.turn = color === "black" ? "white" : "black";
      state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} passed`);
      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("chat-message", async ({ roomId, sender, text }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      const newMessage = {
        id: nanoid(),
        sender,
        text,
        timestamp: Date.now()
      };
      
      state.messages.push(newMessage);
      if (state.messages.length > 50) state.messages.shift(); // Max 50 messages

      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("resign", async ({ roomId, color }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      if (state.gameOver) return;

      state.gameOver = true;
      state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} resigned`);
      
      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("offer-draw", async ({ roomId, color }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      if (state.gameOver) return;

      state.drawOfferedBy = color;
      state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} offered a draw`);

      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("respond-draw", async ({ roomId, color, accepted }) => {
      const room = await db.get("SELECT * FROM rooms WHERE id = ?", [roomId]);
      if (!room) return;

      const state = JSON.parse(room.state);
      if (state.gameOver || !state.drawOfferedBy || state.drawOfferedBy === color) return;

      if (accepted) {
        state.gameOver = true;
        state.moveLog.push("Draw accepted");
      } else {
        state.moveLog.push(`${color === "black" ? (state.blackName || "Black") : (state.whiteName || "White")} declined the draw`);
      }
      
      state.drawOfferedBy = null;

      await db.run("UPDATE rooms SET state = ? WHERE id = ?", [JSON.stringify(state), roomId]);
      await emitState(roomId, state);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected", socket.id);
      const roomId = (socket as any).roomId;
      if (roomId) {
        emitState(roomId);
      }
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
