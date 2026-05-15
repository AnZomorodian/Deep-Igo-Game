/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { GameState } from "../types";

interface BoardProps {
  gameState: GameState;
  onMove: (x: number, y: number) => void;
  playerColor: "black" | "white" | null;
  theme?: "midnight" | "solar" | "traditional";
  scale?: number;
}

export function Board({ gameState, onMove, playerColor, theme = "midnight", scale = 1 }: BoardProps) {
  const size = gameState.size || 19;
  
  const themeColors = {
    midnight: { bg: "#1a1a1a", lines: "#333", labels: "#666", border: "#000" },
    solar: { bg: "#eee8d5", lines: "#93a1a1", labels: "#586e75", border: "#fdf6e3" },
    traditional: { bg: "#DDBB88", lines: "#222", labels: "#5D4037", border: "#8B4513" }
  };
  
  const colors = themeColors[theme];

  const padding = 30 * scale; 
  const baseCellSize = size > 13 ? 30 : size > 9 ? 40 : 50;
  const cellSize = baseCellSize * scale;
  const boardWidth = (size - 1) * cellSize + padding * 2;
  
  const getStarPoints = (s: number) => {
    if (s === 9) return [{x:2,y:2}, {x:2,y:6}, {x:4,y:4}, {x:6,y:2}, {x:6,y:6}];
    if (s === 13) return [{x:3,y:3}, {x:3,y:9}, {x:6,y:6}, {x:9,y:3}, {x:9,y:9}];
    const h = [3, 9, 15];
    const points = [];
    for (const x of h) for (const y of h) points.push({x, y});
    return points;
  };

  const starPoints = getStarPoints(size);
  const columns = "ABCDEFGHJKLMNOPQRST".slice(0, size).split(""); 
  const rows = Array.from({ length: size }, (_, i) => size - i);

  // Get last move from history/log logic if possible
  // For now, let's just make the stones look nicer with gradients
  
  return (
    <div className={`relative inline-block shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-2 rounded-sm border-[8px]`} style={{ backgroundColor: colors.bg, borderColor: colors.border }}>
      <svg
        width={boardWidth}
        height={boardWidth}
        viewBox={`0 0 ${boardWidth} ${boardWidth}`}
        className="cursor-pointer"
      >
        <defs>
          <radialGradient id="blackStoneGradient" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#444" />
            <stop offset="100%" stopColor="#000" />
          </radialGradient>
          <radialGradient id="whiteStoneGradient" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="100%" stopColor="#ddd" />
          </radialGradient>
          <filter id="stoneShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1" />
            <feOffset dx="1" dy="1" result="offsetblur" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.4" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Labels - Columns */}
        {columns.map((label, i) => (
          <text
            key={`col-${i}`}
            x={padding + i * cellSize}
            y={padding - 12 * scale}
            textAnchor="middle"
            fontSize={10 * scale}
            fill={colors.labels}
            fontWeight="bold"
            className="select-none"
          >
            {label}
          </text>
        ))}
        {columns.map((label, i) => (
          <text
            key={`col-bottom-${i}`}
            x={padding + i * cellSize}
            y={boardWidth - padding + 20 * scale}
            textAnchor="middle"
            fontSize={10 * scale}
            fill={colors.labels}
            fontWeight="bold"
            className="select-none"
          >
            {label}
          </text>
        ))}

        {/* Labels - Rows */}
        {rows.map((label, i) => (
          <text
            key={`row-left-${i}`}
            x={padding - 15 * scale}
            y={padding + i * cellSize + 4 * scale}
            textAnchor="middle"
            fontSize={10 * scale}
            fill={colors.labels}
            fontWeight="bold"
            className="select-none"
          >
            {label}
          </text>
        ))}
        {rows.map((label, i) => (
          <text
            key={`row-right-${i}`}
            x={boardWidth - padding + 15 * scale}
            y={padding + i * cellSize + 4 * scale}
            textAnchor="middle"
            fontSize={10 * scale}
            fill={colors.labels}
            fontWeight="bold"
            className="select-none"
          >
            {label}
          </text>
        ))}

        {/* Board Lines */}
        {Array.from({ length: size }).map((_, i) => (
          <line
            key={`h-${i}`}
            x1={padding}
            y1={padding + i * cellSize}
            x2={boardWidth - padding}
            y2={padding + i * cellSize}
            stroke={colors.lines}
            strokeWidth="0.8"
            strokeOpacity="0.8"
          />
        ))}
        {Array.from({ length: size }).map((_, i) => (
          <line
            key={`v-${i}`}
            x1={padding + i * cellSize}
            y1={padding}
            x2={padding + i * cellSize}
            y2={boardWidth - padding}
            stroke={colors.lines}
            strokeWidth="0.8"
            strokeOpacity="0.8"
          />
        ))}

        {/* Star Points (Hoshi) */}
        {starPoints.map((point, i) => (
          <circle
            key={`hoshi-${i}`}
            cx={padding + point.x * cellSize}
            cy={padding + point.y * cellSize}
            r={3 * scale}
            fill={colors.lines}
          />
        ))}

        {/* Hover Layer / Interaction Grid */}
        {gameState.board.map((row, y) =>
          row.map((stone, x) => (
            <g key={`cell-${x}-${y}`} onClick={() => !stone && onMove(x, y)}>
              {/* Invisible touch target */}
              <rect
                x={padding + x * cellSize - cellSize / 2}
                y={padding + y * cellSize - cellSize / 2}
                width={cellSize}
                height={cellSize}
                fill="transparent"
                className="hover:fill-white/10 transition-colors"
                style={{ cursor: stone ? 'default' : 'pointer' }}
              />
              
              {/* Stone Shadow */}
              {stone && (
                <circle
                  cx={padding + x * cellSize + 1.5 * scale}
                  cy={padding + y * cellSize + 1.5 * scale}
                  r={cellSize / 2 - 2 * scale}
                  fill="rgba(0,0,0,0.3)"
                />
              )}

              {/* Stone */}
              {stone && (
                <motion.circle
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  cx={padding + x * cellSize}
                  cy={padding + y * cellSize}
                  r={cellSize / 2 - 2 * scale}
                  fill={stone === "black" ? "url(#blackStoneGradient)" : "url(#whiteStoneGradient)"}
                  filter="url(#stoneShadow)"
                />
              )}
            </g>
          ))
        )}
      </svg>
    </div>
  );
}
