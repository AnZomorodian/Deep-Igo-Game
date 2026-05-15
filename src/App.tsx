/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Board } from "./components/Board";
import { AIAnalyst } from "./components/AIAnalyst";
import { Chat } from "./components/Chat";
import { useSocket } from "./hooks/useSocket";
import { Trophy, Users, Hash, ChevronRight, Play, User, LogOut, Info, Sparkles, MessageSquare, Copy, Check, Settings, Plus, Minus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const [playerColor, setPlayerColor] = useState<"black" | "white" | null>(null);
  const [inputRoomId, setInputRoomId] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [selectedSize, setSelectedSize] = useState(19);
  const [timeMode, setTimeMode] = useState("rapid");
  const [selectedTheme, setSelectedTheme] = useState("midnight");
  const [preferredColor, setPreferredColor] = useState<"black" | "white">("black");
  const [boardScale, setBoardScale] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  const themes = {
    midnight: { bg: "bg-[#111]", board: "#1a1a1a", lines: "#333" },
    solar: { bg: "bg-[#fdf6e3]", board: "#eee8d5", lines: "#93a1a1" },
    traditional: { bg: "bg-[#2d2d2d]", board: "#DDBB88", lines: "#8B4513" }
  };

  const timeModes: Record<string, { initial: number, increment: number }> = {
    blitz: { initial: 180, increment: 2 },
    rapid: { initial: 600, increment: 5 },
    classic: { initial: 1800, increment: 10 },
    zen: { initial: 86400, increment: 0 }
  };

  const { gameState, makeMove, pass, sendMessage, resign, offerDraw, respondDraw, error, moveError } = useSocket(roomId, userName, preferredColor);

  const [localBlackTime, setLocalBlackTime] = useState(0);
  const [localWhiteTime, setLocalWhiteTime] = useState(0);

  useEffect(() => {
    if (gameState) {
      setLocalBlackTime(gameState.blackTime);
      setLocalWhiteTime(gameState.whiteTime);
      
      // Determine actual assigned color once in room
      if (gameState.blackName === userName) setPlayerColor("black");
      else if (gameState.whiteName === userName) setPlayerColor("white");
    }
  }, [gameState, userName]);

  useEffect(() => {
    if (!gameState || gameState.gameOver || gameState.history.length === 0) return;

    const timer = setInterval(() => {
      if (gameState.turn === "black") {
        setLocalBlackTime(prev => Math.max(0, prev - 1));
      } else {
        setLocalWhiteTime(prev => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const createRoom = async () => {
    if (!newRoomName || !userName) {
      alert("Please enter a session name and your username");
      return;
    }
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        name: newRoomName, 
        size: selectedSize, 
        userName,
        preferredColor,
        timeSettings: timeModes[timeMode]
      }),
    });
    const data = await res.json();
    setRoomId(data.id);
    setRoomName(newRoomName);
    setPlayerColor(preferredColor);
  };

  const joinRoom = async (id: string) => {
    if (!userName) {
      alert("Please enter your username first");
      return;
    }
    const res = await fetch(`/api/rooms/${id}`);
    if (res.ok) {
      const data = await res.json();
      setRoomId(data.id);
      setRoomName(data.name);
      // Actual color will be determined via socket join response but let's take preference
    } else {
      alert("Room not found");
    }
  };

  const copyCode = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleResign = () => {
    if (!playerColor || !roomId) return;
    if (window.confirm("Are you sure you want to resign this session?")) {
      resign(playerColor);
    }
  };

  const handleOfferDraw = () => {
    if (!playerColor || !roomId) return;
    if (window.confirm("Offer a draw to your opponent?")) {
      offerDraw(playerColor);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111] text-white">
        <h1 className="text-2xl font-bold mb-4">Connection Failed</h1>
        <p className="text-gray-400">{error}</p>
        <button onClick={() => window.location.reload()} className="mt-4 px-6 py-2 bg-blue-600 rounded-xl hover:bg-blue-500 transition-all font-bold">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111] text-gray-100 font-sans selection:bg-blue-500/30 overflow-hidden">
      <AnimatePresence mode="wait">
        {!roomId ? (
          <motion.div
            key="lobby"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-screen overflow-y-auto px-6 py-12 bg-radial-gradient from-[#1a1a1a] to-[#0a0a0a]"
          >
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col md:flex-row items-center justify-between gap-12 mb-20 pt-10">
                <div className="max-w-xl text-center md:text-left">
                  <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20 text-[10px] font-black uppercase tracking-[0.2em] mb-6"
                  >
                    <Sparkles size={12} /> New Transmission Online
                  </motion.div>
                  <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white mb-6 leading-[0.9]">
                    DEEP IGO <br /><span className="text-blue-500">MASTER</span>
                  </h1>
                  <p className="text-gray-400 text-lg md:text-xl leading-relaxed max-w-md">
                    Experience the 2,500 year old game of strategy with real-time multiplayer, AI analysis, and deep-space aesthetics.
                  </p>
                </div>
                
                <div className="relative group">
                  <div className="absolute -inset-4 bg-blue-500/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                  <div className="w-64 h-64 md:w-80 md:h-80 bg-[#DDBB88] rounded-[2rem] flex items-center justify-center shadow-[0_50px_100px_rgba(0,0,0,0.8)] border-[12px] border-[#8B4513] rotate-3 hover:rotate-0 transition-transform duration-500">
                    <div className="grid grid-cols-3 gap-4">
                      {[...Array(9)].map((_, i) => (
                        <div key={i} className={`w-12 h-12 rounded-full border-2 ${i % 2 === 0 ? 'bg-[#1a1a1a] border-gray-900' : 'bg-gray-100 border-gray-300'} shadow-lg`} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Username Selection (New Idea) */}
              <div className="max-w-2xl mx-auto mb-12 bg-[#1a1a1a] p-8 rounded-[2rem] border border-gray-800 shadow-2xl">
                 <div className="grid md:grid-cols-2 gap-8">
                    <div>
                        <div className="flex items-center gap-4 mb-6 text-gray-400">
                            <User size={20} className="text-blue-500" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Pilot Identification</span>
                        </div>
                        <input
                            type="text"
                            placeholder="Enter callsign (e.g. MasterGo)"
                            className="w-full bg-[#0a0a0a] border border-gray-800 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-bold placeholder:text-gray-700"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                        />
                    </div>
                    <div>
                        <div className="flex items-center gap-4 mb-6 text-gray-400">
                            <Sparkles size={20} className="text-white" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Initial Allegiance</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setPreferredColor("black")}
                                className={`py-5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${preferredColor === "black" ? 'border-blue-500 bg-blue-500/10' : 'border-gray-800 bg-[#0a0a0a]'}`}
                            >
                                <div className="w-6 h-6 bg-black rounded-full border border-gray-600 shadow-lg" />
                                <span className={`text-[10px] font-black uppercase tracking-widest ${preferredColor === "black" ? 'text-white' : 'text-gray-600'}`}>Black Stones</span>
                            </button>
                            <button
                                onClick={() => setPreferredColor("white")}
                                className={`py-5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${preferredColor === "white" ? 'border-white bg-white/5' : 'border-gray-800 bg-[#0a0a0a]'}`}
                            >
                                <div className="w-6 h-6 bg-white rounded-full border border-gray-300 shadow-lg" />
                                <span className={`text-[10px] font-black uppercase tracking-widest ${preferredColor === "white" ? 'text-white' : 'text-gray-600'}`}>White Stones</span>
                            </button>
                        </div>
                    </div>
                 </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8 relative z-10">
                {/* Host */}
                <div className="bg-[#1a1a1a]/80 backdrop-blur-xl p-10 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col justify-between group">
                  <div>
                    <h2 className="text-3xl font-black text-white mb-2">Initialize Room</h2>
                    <p className="text-gray-500 mb-8">Start a new encrypted session and invite your opponent.</p>
                  </div>
                  <div className="space-y-4">
                    <input
                      type="text"
                      placeholder="Session Identifier (e.g. Kyoto 2049)"
                      className="w-full bg-[#0a0a0a] border border-gray-800 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-gray-700"
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                    />
                    <button
                      onClick={() => setShowSettings(!showSettings)}
                      className="w-full bg-[#111] hover:bg-gray-800 border border-gray-800 text-gray-400 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 mb-2"
                    >
                      <Settings size={16} /> Board Configuration: {selectedSize}x{selectedSize}
                    </button>

                    <AnimatePresence>
                      {showSettings && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="bg-[#0a0a0a] border border-gray-800 rounded-2xl p-4 mb-4 overflow-hidden"
                        >
                          <div className="text-[10px] text-gray-500 font-black uppercase tracking-widest mb-3">Grid Dimensions</div>
                          <div className="grid grid-cols-3 gap-2">
                             {[9, 13, 19].map(s => (
                               <button
                                 key={s}
                                 onClick={() => setSelectedSize(s)}
                                 className={`py-2 rounded-lg text-xs font-bold transition-all border ${selectedSize === s ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#111] border-gray-800 text-gray-500 hover:border-gray-600'}`}
                               >
                                 {s}x{s}
                               </button>
                             ))}
                          </div>
                          <div className="mt-4 text-[10px] text-gray-500 font-black uppercase tracking-widest mb-3">Time Protocol</div>
                          <div className="grid grid-cols-2 gap-2">
                             {Object.keys(timeModes).map(m => (
                               <button
                                 key={m}
                                 onClick={() => setTimeMode(m)}
                                 className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${timeMode === m ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#111] border-gray-800 text-gray-500 hover:border-gray-600'}`}
                               >
                                 {m} ({formatTime(timeModes[m].initial)})
                               </button>
                             ))}
                          </div>
                          <div className="mt-4 text-[10px] text-gray-500 font-black uppercase tracking-widest mb-3">Skin Selection</div>
                          <div className="grid grid-cols-3 gap-2">
                             {Object.keys(themes).map(t => (
                               <button
                                 key={t}
                                 onClick={() => setSelectedTheme(t)}
                                 className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${selectedTheme === t ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#111] border-gray-800 text-gray-500 hover:border-gray-600'}`}
                               >
                                 {t}
                               </button>
                             ))}
                          </div>
                          <div className="mt-4 text-[10px] text-gray-500 font-black uppercase tracking-widest mb-3">Optical Zoom ({Math.round(boardScale * 100)}%)</div>
                          <div className="flex items-center gap-4">
                            <input 
                              type="range" 
                              min="0.5" 
                              max="1.5" 
                              step="0.1" 
                              value={boardScale} 
                              onChange={(e) => setBoardScale(parseFloat(e.target.value))}
                              className="flex-1 accent-blue-500"
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      onClick={createRoom}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-blue-600/20 active:scale-[0.98] uppercase tracking-widest text-sm"
                    >
                      Host Arena
                    </button>
                  </div>
                </div>

                {/* Join */}
                <div className="bg-[#1a1a1a]/80 backdrop-blur-xl p-10 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col justify-between">
                  <div>
                    <h2 className="text-3xl font-black text-white mb-2">Sync Connection</h2>
                    <p className="text-gray-500 mb-8">Enter the 6-digit frequency code to join an active game.</p>
                  </div>
                  <div className="space-y-4">
                    <input
                      type="text"
                      placeholder="Transmission Code"
                      className="w-full bg-[#0a0a0a] border border-gray-800 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all placeholder:text-gray-700 uppercase tracking-[0.5em] text-center font-mono"
                      value={inputRoomId}
                      onChange={(e) => setInputRoomId(e.target.value)}
                    />
                    <button
                      onClick={() => joinRoom(inputRoomId.toUpperCase())}
                      className="w-full bg-purple-600 hover:bg-purple-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-purple-600/20 active:scale-[0.98] uppercase tracking-widest text-sm"
                    >
                      Establish Link
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <footer className="max-w-6xl mx-auto py-12 border-t border-gray-800/50 flex flex-col md:flex-row items-center justify-between gap-6 opacity-30">
               <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                    <Sparkles size={14} className="text-blue-500" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em]">DeepIgo Master Prototype</span>
               </div>
               <div className="flex items-center gap-6">
                  <span className="text-[10px] font-black uppercase tracking-widest">Constructed by</span>
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500">DeepInk Team</span>
               </div>
            </footer>
          </motion.div>
        ) : (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col h-screen"
          >
            {/* Game Header */}
            <header className="bg-[#1a1a1a] border-b border-gray-800 px-6 py-4 flex items-center justify-between shadow-2xl z-20">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#DDBB88] rounded-xl flex items-center justify-center border-2 border-[#8B4513]">
                    <div className="w-5 h-5 bg-[#1A1A1A] rounded-full border border-gray-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white uppercase tracking-tight">{roomName}</h2>
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] text-blue-500 font-bold uppercase tracking-widest">Master Range</span>
                       <div className="flex items-center gap-1.5 px-2 py-0.5 bg-gray-800 rounded-full group cursor-pointer" onClick={copyCode}>
                          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">ID: {roomId}</span>
                          {copied ? <Check size={10} className="text-green-400" /> : <Copy size={10} className="text-gray-500 group-hover:text-white transition-colors" />}
                       </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-8 px-8 py-2 bg-black/40 rounded-2xl border border-gray-800">
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2.5 h-2.5 bg-[#1A1A1A] rounded-full border border-gray-600" />
                        <span className="text-[8px] text-gray-500 font-black uppercase tracking-[0.2em]">{gameState?.blackName || "Black"}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs font-black text-white">{gameState?.capturedWhite || 0} C</span>
                        <div className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black ${gameState?.turn === 'black' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
                          {formatTime(localBlackTime)}
                        </div>
                      </div>
                   </div>
                   <div className="w-px h-6 bg-gray-800" />
                   <div className="flex flex-col items-center">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2.5 h-2.5 bg-gray-100 rounded-full border border-gray-400" />
                        <span className="text-[8px] text-gray-500 font-black uppercase tracking-[0.2em]">{gameState?.whiteName || "White"}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs font-black text-white">{gameState?.capturedBlack || 0} C</span>
                        <div className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black ${gameState?.turn === 'white' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
                          {formatTime(localWhiteTime)}
                        </div>
                      </div>
                   </div>
                </div>
                
              <div className="flex items-center gap-4">
                {!playerColor && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Spectating</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 rounded-full border border-gray-700">
                  <Users size={14} className="text-gray-400" />
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{(gameState?.spectatorCount || 0)} Signals</span>
                </div>

                {playerColor && !gameState?.gameOver && (
                  <>
                    <button 
                      onClick={handleResign}
                      className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      Resign
                    </button>
                    <button 
                      onClick={handleOfferDraw}
                      className="px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      Offer Draw
                    </button>
                  </>
                )}
                
                <button 
                  onClick={() => { setRoomId(null); setPlayerColor(null); }}
                  className="p-3 text-gray-500 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </header>

            {/* Main Area */}
            <main className="flex-1 flex overflow-hidden">
              {/* Left Column: AI & Log */}
              <div className="w-80 bg-[#151515] border-r border-gray-800 p-6 flex flex-col gap-6 overflow-y-auto scrollbar-hide">
                <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-gray-800 shadow-xl">
                  <div className="text-[9px] text-gray-600 font-black uppercase tracking-widest mb-6 border-b border-gray-800 pb-2">Status & Turn</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className={`p-4 rounded-2xl transition-all border ${gameState?.turn === 'black' ? 'bg-gray-100 text-[#111] border-white' : 'bg-transparent border-gray-800 opacity-30 text-gray-500'}`}>
                      <div className="w-6 h-6 bg-black rounded-full mb-3" />
                      <span className="text-xs font-black uppercase tracking-widest">{gameState?.blackName || "Black"}</span>
                    </div>
                    <div className={`p-4 rounded-2xl transition-all border ${gameState?.turn === 'white' ? 'bg-gray-100 text-[#111] border-white' : 'bg-transparent border-gray-800 opacity-30 text-gray-500'}`}>
                      <div className="w-6 h-6 bg-white rounded-full mb-3 border border-gray-300" />
                      <span className="text-xs font-black uppercase tracking-widest">{gameState?.whiteName || "White"}</span>
                    </div>
                  </div>
                  {gameState?.turn === playerColor && !gameState.gameOver && (
                    <motion.div initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-6 p-3 bg-blue-500/20 text-blue-400 rounded-xl text-[10px] font-black text-center uppercase tracking-[0.2em] animate-pulse">
                      Action Required
                    </motion.div>
                  )}
                </div>

                {gameState && <AIAnalyst gameState={gameState} playerColor={playerColor} />}

                <div className="bg-[#1a1a1a] rounded-2xl p-4 border border-gray-800 shadow-xl mt-auto">
                    <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${playerColor === 'black' ? 'bg-black border border-gray-600' : 'bg-white'}`} />
                        <div>
                            <div className="text-[9px] text-gray-500 font-bold uppercase tracking-widest leading-none mb-1">Pilot Callsign</div>
                            <div className="text-xs font-black text-white uppercase">{userName} <span className="opacity-40 ml-1">({playerColor})</span></div>
                        </div>
                    </div>
                </div>

                {/* Move Log */}
                <div className="flex-1 flex flex-col bg-[#1a1a1a] rounded-2xl border border-gray-800 overflow-hidden shadow-xl">
                    <div className="p-4 border-b border-gray-800 flex items-center gap-2">
                        <Hash size={14} className="text-gray-500" />
                        <h3 className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Chronicle</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-hide">
                        {gameState?.moveLog.slice().reverse().map((log, i) => (
                            <div key={i} className="text-[11px] text-gray-400 font-medium py-2 border-b border-gray-900/50">
                                <span className="opacity-30 mr-2">[{gameState.moveLog.length - i}]</span>
                                {log}
                            </div>
                        ))}
                    </div>
                </div>
              </div>

              {/* Center Area: Board and Error Visual */}
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#111] relative overflow-hidden">
                <AnimatePresence>
                  {gameState?.drawOfferedBy && gameState.drawOfferedBy !== playerColor && !gameState.gameOver && (
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="absolute top-12 z-50 px-8 py-6 bg-blue-600/95 backdrop-blur-md text-white rounded-[2rem] shadow-2xl flex flex-col items-center gap-4 border border-blue-400"
                    >
                      <div className="text-xs font-black uppercase tracking-widest">Draw Offered by {gameState.drawOfferedBy === 'black' ? (gameState.blackName || 'Black') : (gameState.whiteName || 'White')}</div>
                      <div className="flex gap-4">
                        <button 
                          onClick={() => respondDraw(playerColor!, true)}
                          className="px-6 py-2 bg-white text-blue-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-50 transition-all"
                        >
                          Accept Draw
                        </button>
                        <button 
                          onClick={() => respondDraw(playerColor!, false)}
                          className="px-6 py-2 bg-blue-800/50 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-800 transition-all border border-blue-400/30"
                        >
                          Decline
                        </button>
                      </div>
                    </motion.div>
                  )}
                  {moveError && (
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="absolute top-12 z-50 px-6 py-4 bg-red-500/90 backdrop-blur-md text-white rounded-2xl shadow-2xl flex items-center gap-3 border border-red-400 font-bold"
                    >
                      <Info size={20} />
                      {moveError}
                    </motion.div>
                  )}
                </AnimatePresence>

                {gameState && (
                  <div className="relative group">
                    {/* Floating Zoom Controls */}
                    <div className="absolute -right-20 top-0 flex flex-col gap-2 bg-[#1a1a1a]/80 backdrop-blur-md p-2 rounded-2xl border border-gray-800 shadow-2xl z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="text-[8px] text-gray-500 font-black text-center uppercase tracking-widest mb-1">Zoom</div>
                      <button 
                        onClick={() => setBoardScale(s => Math.min(1.5, s + 0.1))}
                        className="p-2 bg-gray-800/50 hover:bg-blue-600 hover:text-white rounded-xl text-gray-400 transition-all shadow-lg"
                      >
                         <Plus size={16} />
                      </button>
                      <button 
                        onClick={() => setBoardScale(1)}
                        className="text-[9px] font-black text-blue-500 hover:text-blue-400 p-2 text-center"
                      >
                         RST
                      </button>
                      <button 
                         onClick={() => setBoardScale(s => Math.max(0.5, s - 0.1))}
                         className="p-2 bg-gray-800/50 hover:bg-blue-600 hover:text-white rounded-xl text-gray-400 transition-all shadow-lg"
                      >
                         <Minus size={16} />
                      </button>
                    </div>

                    <Board
                      theme={selectedTheme as any}
                      scale={boardScale}
                      gameState={gameState}
                      onMove={(x, y) => playerColor && makeMove(x, y, playerColor)}
                      playerColor={playerColor}
                    />
                    
                    {gameState.gameOver && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 bg-[#000]/90 backdrop-blur-xl rounded-lg flex flex-col items-center justify-center z-50 text-center p-8"
                      >
                        <Trophy size={80} className="text-[#DDBB88] mb-8" />
                        <h2 className="text-5xl font-black text-white mb-4 uppercase tracking-tighter">Arena Closed</h2>
                        <div className="p-8 bg-gray-900/50 rounded-3xl border border-gray-800 mb-10 w-full max-w-sm">
                            <div className="flex justify-between mb-4">
                                <span className="text-gray-500 text-xs font-bold uppercase tracking-widest">Final captures</span>
                                <span className="text-blue-500 text-xs font-black">Sync Complete</span>
                            </div>
                            <div className="flex justify-between gap-12">
                                <div className="text-center">
                                    <div className="text-3xl font-black text-white mb-1">{gameState.capturedWhite}</div>
                                    <div className="text-[10px] text-gray-500 uppercase tracking-widest font-black">By Black</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-3xl font-black text-white mb-1">{gameState.capturedBlack}</div>
                                    <div className="text-[10px] text-gray-500 uppercase tracking-widest font-black">By White</div>
                                </div>
                            </div>
                        </div>
                        <button onClick={() => window.location.reload()} className="px-10 py-5 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-500 transition-all uppercase text-xs tracking-widest shadow-2xl shadow-blue-600/30">
                            Return to Nexus
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
                
                {/* Board Controls */}
                <div className="mt-8 flex gap-4">
                    <button
                        disabled={gameState?.turn !== playerColor || gameState?.gameOver}
                        onClick={() => playerColor && pass(playerColor)}
                        className="px-8 py-3 bg-[#1a1a1a] border border-gray-800 hover:border-gray-700 text-gray-300 hover:text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-20"
                    >
                        Relinquish Turn (Pass)
                    </button>
                </div>
              </div>

              {/* Right Column: Chat */}
              <div className="w-80 bg-[#151515] border-l border-gray-800 p-6 flex flex-col gap-6">
                <Chat 
                  messages={gameState?.messages || []} 
                  onSendMessage={(text) => sendMessage(text, playerColor || "spectator")} 
                  playerColor={playerColor} 
                />
              </div>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
