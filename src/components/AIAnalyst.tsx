/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { GoogleGenAI } from "@google/genai";
import { Sparkles, Loader2, BrainCircuit } from "lucide-react";
import { GameState } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface AIAnalystProps {
  gameState: GameState;
  playerColor: "black" | "white" | null;
}

export function AIAnalyst({ gameState, playerColor }: AIAnalystProps) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const analyzeBoard = async () => {
    if (!process.env.GEMINI_API_KEY) {
      alert("AI Key not found. Please set GEMINI_API_KEY in secrets.");
      return;
    }

    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Convert board to a simple string representation
      const boardStr = gameState.board
        .map(row => row.map(cell => (cell === "black" ? "B" : cell === "white" ? "W" : ".")).join(""))
        .join("\n");

      const prompt = `
        You are DeepInk Igo Core, a 9-dan professional Go (Igo/Baduk) advisor. 
        Analyze the current board state (${gameState.size}x${gameState.size}).
        B = Black, W = White, . = Empty.
        
        Player color: ${playerColor || "Spectator"}
        Turn: ${gameState.turn}
        Captured White by Black: ${gameState.capturedWhite}
        Captured Black by White: ${gameState.capturedBlack}

        Current Board:
        ${boardStr}

        Provide a concise strategic insight (max 3 sentences). 
        Mention one "urgent point" or a Go proverb that applies. 
        Be professional and Zen-like.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setAnalysis(response.text || "The stones are silent. No insight found.");
    } catch (error) {
      console.error("AI Analysis failed:", error);
      setAnalysis("The connection to the ethereal plane is weak. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#2A2A2A] rounded-2xl p-6 border border-gray-800 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BrainCircuit size={18} className="text-blue-400" />
          <h3 className="text-[10px] text-gray-500 font-black uppercase tracking-widest">InkCore 3.0 Analysis</h3>
        </div>
        <button
          onClick={analyzeBoard}
          disabled={loading}
          className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-all disabled:opacity-50"
          title="Consult the AI Master"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {analysis ? (
          <motion.div
            key="analysis"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-sm text-gray-300 leading-relaxed italic border-l-2 border-blue-500/30 pl-4 py-1"
          >
            "{analysis}"
          </motion.div>
        ) : (
          <motion.div
            key="placeholder"
            className="text-[11px] text-gray-500 italic"
          >
            Click the sparkle to ask for a strategic evaluation of the current flow...
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
