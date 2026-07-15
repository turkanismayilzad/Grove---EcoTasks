import { useState } from 'react';
import { post } from '../lib/api';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hi! 🌿 I'm Grove's AI assistant. Ask me anything about eco tasks or sustainable living." },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    try {
      const { reply } = await post<{ reply: string }>('/chat', { message: text });
      setMessages((m) => [...m, { role: 'assistant', content: reply || "Sorry, I couldn't come up with a reply. Try asking again." }]);
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'assistant', content: `Error: ${err.message || 'something went wrong'}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ position: 'fixed', bottom: 80, right: 16, zIndex: 50 }}>
      {open && (
        <div
          style={{
            width: 320,
            maxHeight: 440,
            display: 'flex',
            flexDirection: 'column',
            background: 'white',
            borderRadius: 12,
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
            overflow: 'hidden',
            marginBottom: 8,
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              background: '#2f7d4f',
              color: 'white',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>🌿 AI Chat</span>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
              ✕
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 10, fontSize: 14 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  textAlign: m.role === 'user' ? 'right' : 'left',
                  margin: '6px 0',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    padding: '6px 10px',
                    borderRadius: 10,
                    background: m.role === 'user' ? '#2f7d4f' : '#eee',
                    color: m.role === 'user' ? 'white' : '#111',
                    maxWidth: '85%',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {m.content}
                </span>
              </div>
            ))}
            {loading && <div style={{ fontSize: 13, color: '#888' }}>Thinking…</div>}
          </div>
          <div style={{ display: 'flex', borderTop: '1px solid #eee' }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message…"
              style={{ flex: 1, border: 'none', padding: '10px 12px', fontSize: 14, outline: 'none' }}
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              style={{ border: 'none', background: '#2f7d4f', color: 'white', padding: '0 16px', cursor: 'pointer' }}
            >
              Send
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: '#2f7d4f',
          color: 'white',
          border: 'none',
          fontSize: 22,
          boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
          cursor: 'pointer',
        }}
      >
        💬
      </button>
    </div>
  );
}
