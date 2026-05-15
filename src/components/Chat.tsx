/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Send, User as UserIcon } from "lucide-react";
import { ChatMessage } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  playerColor: string | null;
}

export function Chat({ messages, onSendMessage, playerColor }: ChatProps) {
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText("");
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#2A2A2A] rounded-2xl border border-gray-800 shadow-lg overflow-hidden">
      <div className="p-4 border-b border-gray-800 bg-gray-900/30 flex items-center justify-between">
        <h3 className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Communication</h3>
        <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Live</span>
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex flex-col ${msg.sender === playerColor ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 mb-1 px-1">
                <span className={`text-[9px] font-black uppercase tracking-widest ${
                  msg.sender === 'black' ? 'text-gray-400' : 
                  msg.sender === 'white' ? 'text-white' : 'text-blue-400'
                }`}>
                  {msg.sender === playerColor ? 'You' : msg.sender}
                </span>
                <span className="text-[8px] text-gray-600 font-medium">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className={`px-3 py-2 rounded-2xl text-sm max-w-[85%] break-words shadow-sm ${
                msg.sender === playerColor 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : (msg.sender === 'black' ? 'bg-[#111] text-gray-100' : 'bg-gray-100 text-[#111]') + ' rounded-tl-none'
              }`}>
                {msg.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 text-center p-4">
            <Send size={32} className="mb-2" />
            <p className="text-xs uppercase tracking-widest font-black">Begin Transmission</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-gray-900/30 border-t border-gray-800">
        <div className="relative group">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Send message..."
            className="w-full bg-[#1A1A1A] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-gray-600 pr-12"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all disabled:opacity-30 active:scale-95"
          >
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
}
