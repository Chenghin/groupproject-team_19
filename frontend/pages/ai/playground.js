// frontend/pages/ai/playground.js
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import axios from "axios"

/*
  AI Playground - ChatGPT-like UI with Tool Switcher
  Tools: Transcription / Summarize / Q-Gen / Search / Chat
  Connected to real backend API endpoints
*/

const API_BASE = 'http://localhost:4000';

const TOOLS = [
  { id: "transcribe", label: "Transcription" },
  { id: "summarize", label: "Summarize" },
  { id: "qgen", label: "Question Gen" },
  { id: "search", label: "Semantic Search" },
  { id: "chat", label: "Chat" },
]

function ToolSwitcher({ value, onChange }) {
  return (
    <div className="tool-switcher" role="tablist" aria-label="AI Tool Switcher">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          className={`tool-btn ${value === t.id ? "active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

function Message({ m }) {
  return (
    <div className={`chat-bubble ${m.role === "user" ? "user" : "assistant"}`}>
      <div className="bubble-text">{m.text}</div>
      {m.meta && <div className="bubble-meta small">{m.meta}</div>}
    </div>
  )
}

export default function AIPlayground() {
  const [tool, setTool] = useState("transcribe")
  const [fileName, setFileName] = useState("")
  const [audioFile, setAudioFile] = useState(null)
  const [language, setLanguage] = useState("yue")
  const [model, setModel] = useState("gpt-4o-mini")
  const [temp, setTemp] = useState(0.2)
  const [loading, setLoading] = useState(false)

  // Transcript & outputs
  const [transcript, setTranscript] = useState("")
  const [summary, setSummary] = useState("")
  const [questions, setQuestions] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [searchHits, setSearchHits] = useState([])

  // Chat messages for Chat tool
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Welcome — 把工具切换到 Chat 模式，然后输入你的问题或粘贴转录文本。" },
  ])
  const [input, setInput] = useState("")
  const chatRef = useRef(null)

  useEffect(() => {
    // scroll chat to bottom on messages change
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  // ===== Real API operations =====
  async function realTranscribe() {
    if (!audioFile) {
      alert('请先选择音频文件');
      return;
    }
    
    setLoading(true)
    setTranscript("")
    setSummary("")
    setQuestions([])
    setSearchHits([])
    
    try {
      const formData = new FormData();
      formData.append('audio', audioFile);
      
      const res = await axios.post(`${API_BASE}/api/ai/transcribe`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setTranscript(res.data.text || res.data.text_en || '转录失败');
    } catch (error) {
      console.error(error);
      alert('转录错误：' + (error.response?.data?.error || error.message));
      setTranscript('转录失败，请检查后端服务');
    } finally {
      setLoading(false);
    }
  }

  async function realSummarize() {
    if (!transcript.trim()) {
      alert('请先进行转录或输入文本');
      return;
    }
    
    setLoading(true)
    try {
      const res = await axios.post(`${API_BASE}/api/ai/chat`, {
        messages: [
          { role: 'system', content: '你是一位文本总结专家，擅长提取关键要点。' },
          { role: 'user', content: `请将以下文本总结为简洁的要点：\n\n${transcript}` }
        ],
        temperature: temp
      });
      
      setSummary(res.data.reply || '总结失败');
    } catch (error) {
      console.error(error);
      alert('总结错误：' + (error.response?.data?.error || error.message));
      setSummary('总结失败');
    } finally {
      setLoading(false);
    }
  }

  async function realQGen() {
    if (!transcript.trim()) {
      alert('请先进行转录或输入文本');
      return;
    }
    
    setLoading(true)
    setQuestions([])
    try {
      const res = await axios.post(`${API_BASE}/api/ai/chat`, {
        messages: [
          { role: 'system', content: '你是一位教育专家，擅长根据教学内容生成高质量的测验题目。' },
          { role: 'user', content: `请根据以下内容生成5道选择题（包含问题和答案）：\n\n${transcript}\n\n请以JSON格式返回：[{"q":"问题","a":"答案"}]` }
        ],
        temperature: temp
      });
      
      const reply = res.data.reply || '[]';
      const jsonMatch = reply.match(/\[[\s\S]*\]/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      setQuestions(parsed.length > 0 ? parsed : [
        { q: "生成的题目", a: reply }
      ]);
    } catch (error) {
      console.error(error);
      alert('生成题目错误：' + (error.response?.data?.error || error.message));
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }

  function fakeSearch() {
    if (!searchQuery || !transcript) {
      setSearchHits([])
      return
    }
    const txt = transcript.toLowerCase()
    const q = searchQuery.toLowerCase()
    const idx = txt.indexOf(q)
    setSearchHits(idx === -1 ? [] : [{ context: transcript.slice(Math.max(0, idx - 20), Math.min(transcript.length, idx + q.length + 20)), idx }])
  }

  // Chat send (real AI chat)
  async function sendChat() {
    if (!input.trim()) return
    const userMsg = { role: "user", text: input.trim() }
    setMessages((s) => [...s, userMsg])
    setInput("")
    
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/api/ai/chat`, {
        messages: messages.concat([userMsg]).map(m => ({ role: m.role, content: m.text })),
        temperature: temp
      });
      
      const reply = { role: "assistant", text: res.data.reply || '回复失败' };
      setMessages((s) => [...s, reply]);
    } catch (error) {
      console.error(error);
      const errorMsg = { role: "assistant", text: `错误：${error.response?.data?.error || error.message}` };
      setMessages((s) => [...s, errorMsg]);
    } finally {
      setLoading(false);
    }
  }

  // Tool-dependent "run" button
  function runToolAction() {
    if (tool === "transcribe") realTranscribe()
    else if (tool === "summarize") realSummarize()
    else if (tool === "qgen") realQGen()
    else if (tool === "search") fakeSearch()
    else if (tool === "chat") sendChat()
  }

  // file select
  function onFileChange(e) {
    const f = e.target.files && e.target.files[0]
    setFileName(f ? f.name : "")
    setAudioFile(f || null)
  }

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      <div className="ai-topbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>AI Playground</h2>
          <div className="small">切换工具 → 选择 “Transcription / Chat / Summarize / Q-Gen / Search”。可把后端接口接到这里。</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ToolSwitcher value={tool} onChange={setTool} />
          <div style={{ display: "flex", gap: 8 }}>
            <Link href="/" className="btn">Back</Link>
            <button className="btn primary" onClick={runToolAction}>{tool === "chat" ? "Send" : "Run"}</button>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr 320px", gap: 16, marginTop: 18 }}>
        {/* LEFT: params / upload */}
        <aside className="side-card">
          <h4 style={{ margin: 0 }}>Controls</h4>
          <div className="small" style={{ marginTop: 8 }}>Tool: <strong>{TOOLS.find(t=>t.id===tool).label}</strong></div>

          <div style={{ marginTop: 12 }}>
            <label className="small">Audio File</label>
            <input style={{ marginTop: 8 }} type="file" accept="audio/*" onChange={onFileChange} />
            <div className="small" style={{ marginTop: 6 }}>{fileName || "No file selected"}</div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="small">Language</label>
            <select value={language} onChange={(e)=>setLanguage(e.target.value)} style={{ marginTop: 8, width: "100%", padding: 8 }}>
              <option value="yue">粵語（Cantonese）</option>
              <option value="zh">中文（普通話）</option>
              <option value="en">English</option>
            </select>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="small">Model</label>
            <select value={model} onChange={(e)=>setModel(e.target.value)} style={{ marginTop: 8, width: "100%", padding: 8 }}>
              <option value="gpt-4o-mini">gpt-4o-mini (GitHub Models)</option>
              <option value="gpt-4o">gpt-4o</option>
            </select>
          </div>

          <div style={{ marginTop: 12 }}>
            <label className="small">Temperature: {temp}</label>
            <input type="range" min="0" max="1" step="0.1" value={temp} onChange={(e)=>setTemp(Number(e.target.value))} />
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
            <button className="btn primary" onClick={() => { setTool("transcribe"); realTranscribe(); }} disabled={loading}>
              {loading ? '处理中...' : 'Upload & Transcribe'}
            </button>
            <button className="btn" onClick={() => { setTranscript(""); setSummary(""); setQuestions([]); setSearchHits([]); setFileName(""); setAudioFile(null); }}>Clear</button>
          </div>

          <hr style={{ margin: "12px 0", borderColor: "var(--border)" }} />

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => { setTool("summarize"); realSummarize(); }} disabled={loading}>Summarize</button>
            <button className="btn" onClick={() => { setTool("qgen"); realQGen(); }} disabled={loading}>Generate Quiz</button>
            <button className="btn" onClick={() => { setTool("search"); }}>To Search</button>
            <button className="btn" onClick={() => setTool("chat")}>To Chat</button>
          </div>

          <div className="small" style={{ marginTop: 12 }}>
            Connected to real backend AI API (GitHub Models - gpt-4o-mini)
          </div>
        </aside>

        {/* CENTER: main area changes by tool */}
        <main style={{ minHeight: 420 }}>
          {/* TRANSCRIBE / SUMMARIZE / QGEN / SEARCH central panel */}
          {tool !== "chat" ? (
            <div className="side-card">
              <h3 style={{ margin: 0 }}>{TOOLS.find(t=>t.id===tool).label}</h3>
              <div className="small" style={{ marginTop: 8 }}>
                {tool === "transcribe" && "Upload audio then click Upload & Transcribe. Transcript appears below."}
                {tool === "summarize" && "Summarize the transcript into concise bullets."}
                {tool === "qgen" && "Generate formative questions from the transcript."}
                {tool === "search" && "Search inside the transcript (semantic hits shown on the right)." }
              </div>

              {/* Transcript */}
              <div style={{ marginTop: 12 }}>
                <label className="small">Transcript</label>
                <textarea value={transcript} onChange={(e)=>setTranscript(e.target.value)} placeholder="Transcript will appear here..." style={{ width: "100%", minHeight: 160, padding: 12, borderRadius: 8, border: "1px solid var(--border)" }} />
              </div>

              {/* Actions */}
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <button className="btn primary" onClick={() => { if(tool==="transcribe") realTranscribe(); else if(tool==="summarize") realSummarize(); else if(tool==="qgen") realQGen(); }} disabled={loading}>
                  {loading ? '处理中...' : 'Run'}
                </button>
                <button className="btn" onClick={() => { if(tool==="search") fakeSearch(); }}>Find</button>
                <button className="btn" onClick={() => { navigator.clipboard?.writeText(transcript) }}>Copy</button>
              </div>

              {/* Outputs */}
              <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="side-card">
                  <h4 style={{ margin: 0 }}>Summary</h4>
                  <div className="small" style={{ marginTop: 8 }}>{summary || "No summary yet."}</div>
                </div>

                <div className="side-card">
                  <h4 style={{ margin: 0 }}>Generated Qs</h4>
                  <div className="small" style={{ marginTop: 8 }}>{questions.length ? questions.map((q,i)=>(<div key={i}><strong>{q.q}</strong><div className="small">{q.a}</div></div>)) : "No questions yet."}</div>
                </div>
              </div>
            </div>
          ) : (
            /* CHAT mode - chat-like interface */
            <div className="side-card" style={{ display: "flex", flexDirection: "column", height: 540 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Chat</h3>
                <div className="small">Model: {model} • Temp: {temp}</div>
              </div>

              <div ref={chatRef} className="chat-window" style={{ overflowY: "auto", marginTop: 12, padding: 8, borderRadius: 8, border: "1px solid var(--border)", background: "#fff", flex: 1 }}>
                {messages.map((m, i)=>(<Message key={i} m={m} />))}
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input aria-label="chat input" value={input} onChange={(e)=>setInput(e.target.value)} onKeyDown={(e)=>{ if(e.key==="Enter") sendChat(); }} placeholder="Type a question or paste transcript..." style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid var(--border)" }} />
                <button className="btn primary" onClick={sendChat}>Send</button>
              </div>
            </div>
          )}
        </main>

        {/* RIGHT: templates / search / history */}
        <aside className="side-card">
          <h4 style={{ margin: 0 }}>DeepSeek — semantic search</h4>
          <div className="small" style={{ marginTop: 8 }}>Search transcript</div>

          <div style={{ marginTop: 10 }}>
            <input value={searchQuery} onChange={(e)=>setSearchQuery(e.target.value)} placeholder="Search transcript..." style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)" }} />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn" onClick={fakeSearch}>Find</button>
              <button className="btn" onClick={() => { setSearchQuery(""); setSearchHits([]); }}>Clear</button>
            </div>
            <div style={{ marginTop: 12 }}>
              {searchHits.length===0 ? <div className="small">No hits</div> : searchHits.map((h, i)=>(<div key={i} style={{ padding: 8, background: "linear-gradient(180deg,#fff,#fbfdff)", borderRadius: 8, marginBottom: 8 }}>{h.context}</div>))}
            </div>
          </div>

          <hr style={{ margin: "12px 0", borderColor: "var(--border)" }} />

          <h4 style={{ margin: 0 }}>Prompt Templates</h4>
          <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
            <button className="btn" onClick={()=>{ setInput("请把以下转录分成 3 个要点："); setTool("chat"); }}>Summarize into 3 bullets</button>
            <button className="btn" onClick={()=>{ setInput("请根据以下转录生成 5 道选择题："); setTool("chat"); }}>Create formative quiz</button>
          </div>

          <hr style={{ margin: "12px 0", borderColor: "var(--border)" }} />

          <h4 style={{ margin: 0 }}>History</h4>
          <div className="small" style={{ marginTop: 8 }}>
            <ol>
              <li>Transcribed audio (demo)</li>
              <li>Generated quiz (demo)</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  )
}
