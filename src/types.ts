export interface ChatMessage {
  id: string;
  sender: "black" | "white" | "spectator";
  text: string;
  timestamp: number;
}

export interface GameState {
  board: (string | null)[][];
  turn: "black" | "white";
  capturedWhite: number;
  capturedBlack: number;
  history: string[];
  lastPass: boolean;
  gameOver: boolean;
  messages: ChatMessage[];
  moveLog: string[];
  blackName?: string;
  whiteName?: string;
  size: number;
  blackTime: number; // in seconds
  whiteTime: number; // in seconds
  spectatorCount?: number;
  drawOfferedBy?: "black" | "white" | null;
  timeSettings?: {
    initial: number;
    increment: number;
  };
}

export interface Room {
  id: string;
  name: string;
  state: GameState;
}
