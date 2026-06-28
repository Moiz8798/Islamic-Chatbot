import { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

/* ─── Constants ─── */
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SUGGESTED_QUESTIONS = [
  { icon: "🕌", text: "What are the 5 pillars of Islam?" },
  { icon: "📖", text: "Teach me Surah Al-Fatiha" },
  { icon: "🤲", text: "Share a Dua for anxiety and stress" },
  { icon: "🌟", text: "What is the importance of Salah?" },
  { icon: "✨", text: "Explain the meaning of Ayatul Kursi" },
];

/* ─── Helpers ─── */
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(date) {
  return date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

/* ─── Icons ─── */
function CrescentIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <path
        d="M13 3C9.5 3 6.8 4.7 5.2 7.2C6.5 6.8 7.9 6.6 9.4 6.9C13.2 7.6 15.8 11.1 15.5 15C15.3 17.2 14.2 19.1 12.5 20.4C15.7 20.4 18.4 18.7 19.9 16.2C21.7 13.3 21.4 9.6 19.2 7.1C17.6 5 15.2 3 13 3Z"
        fill="#c9a84c"
      />
      <circle cx="19.5" cy="5" r="1.8" fill="#c9a84c" />
      <circle cx="22" cy="3.2" r="1.1" fill="rgba(201,168,76,0.55)" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

/* ─── Geometric pattern SVGs ─── */
function GeometricPattern({ size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="60,0 120,60 60,120 0,60" stroke="#1a5c38" strokeWidth="1.5" fill="none" />
      <polygon points="60,15 105,60 60,105 15,60" stroke="#1a5c38" strokeWidth="1" fill="none" />
      <polygon points="60,30 90,60 60,90 30,60" stroke="#c9a84c" strokeWidth="1" fill="none" />
      <line x1="0" y1="60" x2="120" y2="60" stroke="#1a5c38" strokeWidth="0.5" />
      <line x1="60" y1="0" x2="60" y2="120" stroke="#1a5c38" strokeWidth="0.5" />
    </svg>
  );
}

/* ─── Sub-components ─── */
function LoadingDots() {
  return (
    <div className="loading-dots" aria-label="Loading response">
      <span /><span /><span />
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`message-row ${isUser ? "user-row" : "bot-row"}`}>
      {!isUser && (
        <div className="bot-avatar">
          <CrescentIcon size={18} />
        </div>
      )}
      <div className={`message-bubble ${isUser ? "user-bubble" : "bot-bubble"}`}>
        <p className="message-text">{msg.content}</p>
        <div className="message-meta">
          <span className="message-time">{msg.time}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Main App ─── */
export default function App() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      content:
        "Assalamu Alaikum wa Rahmatullahi wa Barakatuh 🌙\n\nI'm here to help you explore Islamic knowledge — from Quranic verses and Hadith to prayer, duas, and daily guidance. What would you like to learn today?",
      time: formatTime(new Date()),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  /* Auto-scroll */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, error]);

  /* Auto-grow textarea */
  const autoGrow = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 100) + "px";
  };

  /* Build history for API */
  const getHistory = useCallback(
    () => messages.map((m) => ({ role: m.role, content: m.content })),
    [messages]
  );

  /* Send message */
  const sendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      setError(null);
      setShowSuggestions(false);
      setInput("");

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      const userMsg = {
        id: Date.now(),
        role: "user",
        content: trimmed,
        time: formatTime(new Date()),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await fetch(`${API_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: getHistory(),
          }),
        });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        const reply =
          data.reply ||
          "I'm sorry, I couldn't retrieve a response. Please try again.";

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "assistant",
            content: reply,
            time: formatTime(new Date()),
          },
        ]);
      } catch (err) {
        console.error("Chat error:", err);
        setError(
          "Something went wrong. Make sure the backend is running on port 5000 and try again."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, getHistory]
  );

  /* Handle Enter key */
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  /* Clear chat */
  const clearChat = () => {
    setMessages([
      {
        id: Date.now(),
        role: "assistant",
        content:
          "Assalamu Alaikum wa Rahmatullahi wa Barakatuh 🌙\n\nI'm here to help you explore Islamic knowledge — from Quranic verses and Hadith to prayer, duas, and daily guidance. What would you like to learn today?",
        time: formatTime(new Date()),
      },
    ]);
    setShowSuggestions(true);
    setError(null);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const canSend = input.trim().length > 0 && !isLoading;

  return (
    <div className="app-container">
      {/* Decorative geometric corners */}
      <div className="geo-corner geo-top-right" aria-hidden="true">
        <GeometricPattern size={120} />
      </div>
      <div className="geo-corner geo-bottom-left" aria-hidden="true">
        <GeometricPattern size={100} />
      </div>

      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-left">
          <div className="header-logo">
            <CrescentIcon size={24} />
          </div>
          <div className="header-text">
            <h1 className="header-title">Islamic Assistant</h1>
            <span className="header-arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
            <div className="header-status">
              <div className="status-dot" />
              <span className="status-text">Available 24/7 · Smart Jamat Finder Chatbot</span>
            </div>
          </div>
        </div>
        <button className="clear-btn" onClick={clearChat} aria-label="Clear chat">
          <TrashIcon />
          <span className="btn-label">Clear</span>
        </button>
      </header>

      {/* Gold divider */}
      <div className="header-divider" aria-hidden="true" />

      {/* ── Messages ── */}
      <main
        className="messages-area"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        <div className="date-badge">
          <span>{formatDate(new Date())}</span>
        </div>

        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {isLoading && (
          <div className="message-row bot-row">
            <div className="bot-avatar" aria-hidden="true">
              <CrescentIcon size={18} />
            </div>
            <div className="message-bubble bot-bubble loading-bubble">
              <LoadingDots />
            </div>
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            <AlertIcon />
            {error}
          </div>
        )}

        {showSuggestions && !isLoading && (
          <div className="suggestions-area">
            <p className="suggestions-label">Quick questions</p>
            <div className="suggestions-grid">
              {SUGGESTED_QUESTIONS.map(({ icon, text }) => (
                <button
                  key={text}
                  className="suggestion-btn"
                  onClick={() => sendMessage(text)}
                  disabled={isLoading}
                >
                  <span className="suggestion-icon" aria-hidden="true">
                    {icon}
                  </span>
                  {text}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* ── Input ── */}
      <footer className="input-area">
        <div className="input-row">
          <textarea
            ref={textareaRef}
            className="chat-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              autoGrow();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about Islam…"
            rows={1}
            disabled={isLoading}
            aria-label="Type your message"
          />
          <button
            className="send-btn"
            onClick={() => sendMessage(input)}
            disabled={!canSend}
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </div>
        <div className="input-hint" aria-hidden="true">
          <span>Enter to send</span>
          <span className="hint-sep" />
          <span>Shift + Enter for new line</span>
        </div>
      </footer>
    </div>
  );
}