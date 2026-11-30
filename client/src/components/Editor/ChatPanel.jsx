import React, { useState, useRef, useEffect } from 'react';
import { useRoom } from '../../context/RoomContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { MessageSquare, Send, Smile } from 'lucide-react';

export function ChatPanel() {
  const { messages, sendMessage } = useRoom();
  const { user } = useAuth();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e?.preventDefault();
    if (!input.trim()) return;

    sendMessage(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="w-80 h-full bg-dark-900 border-l border-dark-700 flex flex-col select-none">
      {/* Chat Header */}
      <div className="h-9 px-3 border-b border-dark-700 bg-dark-850 flex items-center justify-between text-xs font-semibold text-dark-300 uppercase tracking-wider">
        <span className="flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-brand-400" />
          Room Chat
        </span>
        <span className="text-[10px] text-dark-500 font-normal lowercase">
          {messages.length} messages
        </span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-dark-500">
            <MessageSquare className="w-8 h-8 text-dark-600 mb-2 stroke-1" />
            <p className="text-xs font-medium text-dark-400">No messages yet</p>
            <p className="text-[11px] mt-1 leading-snug">
              Discuss architecture, share ideas, or coordinate changes in real-time.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.senderId?._id === user?._id || msg.senderId === user?._id;
            const senderName = msg.senderId?.displayName || 'Collaborator';
            const senderColor = msg.senderId?.color || '#6366f1';

            return (
              <div key={msg._id || idx} className={`flex items-start gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white uppercase flex-shrink-0 mt-0.5 shadow-sm"
                  style={{ backgroundColor: senderColor }}
                >
                  {senderName.charAt(0)}
                </div>

                <div className={`max-w-[78%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[11px] font-medium text-dark-300">
                      {isMe ? 'You' : senderName}
                    </span>
                    <span className="text-[9px] text-dark-500">
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>

                  <div
                    className={`px-3 py-1.5 rounded-lg text-xs break-words leading-relaxed ${
                      isMe
                        ? 'bg-brand-600 text-white rounded-tr-none'
                        : 'bg-dark-800 text-dark-100 rounded-tl-none border border-dark-700'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSend} className="p-2 border-t border-dark-700 bg-dark-850">
        <div className="flex items-center gap-1.5 bg-dark-900 border border-dark-700 rounded-lg px-2.5 py-1.5 focus-within:border-brand-500 transition-colors">
          <input
            type="text"
            placeholder="Type a message... (Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-xs text-white placeholder-dark-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="p-1 rounded text-brand-400 hover:text-brand-300 disabled:opacity-30 disabled:text-dark-500 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}

