// frontend/pages/teacher/dashboard.js
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"

function Badge({ children }) {
  return <span style={{
    background: "rgba(0,0,0,0.03)", padding: "6px 10px", borderRadius: 10, fontWeight:700, fontSize:13
  }}>{children}</span>
}

function RecentActivityItem({ title, meta }) {
  return (
    <div style={{padding:10, borderBottom:"1px solid rgba(10,15,20,0.03)"}}>
      <div style={{fontWeight:800}}>{title}</div>
      <div style={{color:"var(--muted)",fontSize:13, marginTop:6}}>{meta}</div>
    </div>
  )
}

export default function TeacherDashboard() {
  const [title, setTitle] = useState("示例投票： 你偏好哪種學習方式?")
  const [optionsText, setOptionsText] = useState("線上, 面授, 混合")
  const [anonymous, setAnonymous] = useState(false)
  const [duration, setDuration] = useState(90) // seconds
  const [countdown, setCountdown] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [recentActivities] = useState([
    {title:"活動 A", meta:"測試投票 · 12 submissions"},
    {title:"活動 B", meta:"即時問答 · 3 submissions"},
    {title:"活動 C", meta:"詞雲 · 0 submissions"},
  ])

  const options = useMemo(() => optionsText.split(",").map(s=>s.trim()).filter(Boolean), [optionsText])
  const timerRef = useRef(null)

  useEffect(()=>{
    if (isLive) {
      setCountdown(duration)
      timerRef.current = setInterval(()=> {
        setCountdown(c => {
          if (c <= 1) {
            clearInterval(timerRef.current)
            setIsLive(false)
            return 0
          }
          return c - 1
        })
      }, 1000)
    } else {
      clearInterval(timerRef.current)
      setCountdown(null)
    }
    return ()=> clearInterval(timerRef.current)
  }, [isLive, duration])

  function startLive() {
    setIsLive(true)
    setPreviewOpen(false)
  }
  function stopLive() {
    setIsLive(false)
  }

  function simulateStudents(n=6) {
    alert(`模拟 ${n} 位学生提交（演示用）`)
  }

  function exportCSV() {
    const sample = [["studentId","option"], ["s1","線上"], ["s2","面授"]]
    const csv = sample.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(",")).join("\n")
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"})
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "activity_export.csv"; a.click(); URL.revokeObjectURL(url)
  }

  return (
    <div style={{padding:28, maxWidth:1160, margin:"0 auto"}}>
      <h1 style={{margin:0,fontSize:32}}>Teacher Dashboard</h1>
      <div style={{color:"var(--muted)", marginTop:8}}>快速建立並控制活動，右側顯示實時活動列表。</div>

      <div style={{display:"grid", gridTemplateColumns:"1fr 320px", gap:22, marginTop:20, alignItems:"start"}}>
        {/* left: form + preview */}
        <div>
          <div style={{
            background:"var(--panel)",
            borderRadius:14,
            padding:18,
            border:"1px solid var(--border)",
            boxShadow:"0 10px 30px rgba(11,35,55,0.03)"
          }}>
            <div style={{display:"flex", gap:12, alignItems:"center", justifyContent:"space-between"}}>
              <div style={{flex:1}}>
                <label style={{display:"block", fontWeight:700, marginBottom:8}}>Title</label>
                <input value={title} onChange={e=>setTitle(e.target.value)} style={{width:"100%", padding:12, borderRadius:8, border:"1px solid var(--border)"}} />
              </div>

              <div style={{width:220}}>
                <label style={{display:"block", fontWeight:700, marginBottom:8}}>Options (comma separated)</label>
                <input value={optionsText} onChange={e=>setOptionsText(e.target.value)} style={{width:"100%", padding:12, borderRadius:8, border:"1px solid var(--border)"}} />
              </div>
            </div>

            <div style={{display:"flex", gap:12, alignItems:"center", marginTop:18}}>
              <button className="btn primary" onClick={()=>simulateStudents(5)}>Create Activity</button>

              <button className="btn" onClick={()=>exportCSV()}>導出 CSV</button>
              <button className="btn" onClick={()=>alert("匯入學生 (模擬)：上傳 CSV")}>匯入學生</button>

              <div style={{marginLeft:"auto", display:"flex", gap:8, alignItems:"center"}}>
                <Badge>倒數 {duration}s</Badge>
                <label style={{display:"flex", alignItems:"center", gap:8, color:"var(--muted)"}}>
                  <input type="checkbox" checked={anonymous} onChange={e=>setAnonymous(e.target.checked)} /> 匿名
                </label>
              </div>
            </div>

            <div style={{marginTop:18, paddingTop:14, borderTop:"1px dashed rgba(0,0,0,0.04)"}}>
              <h3 style={{margin:"0 0 8px 0"}}>Live Stage Preview</h3>

              <div style={{
                marginTop:8, padding:16, background:"linear-gradient(180deg,#fff,#fbfdff)", borderRadius:10, border:"1px solid var(--border)"
              }}>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start"}}>
                  <div>
                    <div style={{fontWeight:900, fontSize:18}}>{title}</div>
                    <div style={{color:"var(--muted)", marginTop:6}}>{options.join(" · ")}</div>
                  </div>

                  <div style={{display:"flex", gap:8}}>
                    <button className="btn" onClick={()=>setPreviewOpen(true)}>Preview 大屏</button>
                    {!isLive ? <button className="btn primary" onClick={startLive}>Go Live</button> : <button className="btn" onClick={stopLive}>Stop</button>}
                  </div>
                </div>

                <div style={{display:"flex", gap:12, marginTop:18}}>
                  {options.map((o,i)=>(
                    <div key={o} style={{
                      flex:1, padding:18, background:"#fff", borderRadius:10, border:"1px solid var(--border)", textAlign:"center", fontWeight:800
                    }}>{o}<div style={{fontWeight:700,color:"var(--muted)",marginTop:8}}>0 票</div></div>
                  ))}
                </div>

                <div style={{display:"flex", justifyContent:"space-between",alignItems:"center", marginTop:18}}>
                  <div style={{color:"var(--muted)"}}>總提交: 0</div>

                  <div style={{display:"flex", alignItems:"center", gap:12}}>
                    <div style={{width:88, height:88, border:"4px solid rgba(10,50,120,0.06)", borderRadius:88}}></div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontWeight:900, fontSize:18}}>{ countdown == null ? "--:--" : `${Math.floor(countdown/60)}:${String(countdown%60).padStart(2,'0')}` }</div>
                      <div className="small">活動時間</div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* 下方：常用功能 tiles */}
          <div style={{display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginTop:16}}>
            <div className="tile">
              <div className="tile-body">
                <h4 style={{margin:0}}>Create Poll</h4>
                <div className="small" style={{marginTop:8}}>即時發佈到大屏，支持多校學生參與。</div>
              </div>
              <div className="tile-actions">
                <button className="btn primary">Create</button>
                <button className="btn">模板</button>
              </div>
            </div>

            <div className="tile">
              <div className="tile-body">
                <h4 style={{margin:0}}>AI Assistant</h4>
                <div className="small" style={{marginTop:8}}>生成題目、錯題重練與教學建議（中/英/粵語）。</div>
              </div>
              <div className="tile-actions">
                <button className="btn">Open AI</button>
                <button className="btn">設定</button>
              </div>
            </div>

            <div className="tile">
              <div className="tile-body">
                <h4 style={{margin:0}}>Reports</h4>
                <div className="small" style={{marginTop:8}}>跨校統計與錯題分析，導出 CSV。</div>
              </div>
              <div className="tile-actions">
                <button className="btn">View</button>
                <button className="btn">Export</button>
              </div>
            </div>
          </div>
        </div>

        {/* right: realtime list */}
        <aside style={{display:"flex", flexDirection:"column", gap:12}}>
          <div className="side-card" style={{padding:14}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
              <div>
                <div style={{fontWeight:800}}>最近活動</div>
                <div className="small" style={{marginTop:6}}>即時活動列表</div>
              </div>

              <div style={{display:"flex", gap:8}}>
                <button className="btn">導出 CSV</button>
                <button className="btn">匯入學生</button>
              </div>
            </div>

            <div style={{marginTop:10}}>
              {recentActivities.map((r,idx)=>(<RecentActivityItem key={idx} {...r} />))}
            </div>

            <div style={{display:"flex", gap:8, marginTop:10}}>
              <button className="btn" onClick={()=>simulateStudents(3)}>模擬學生</button>
              <button className="btn" onClick={()=>alert("開啟大屏預覽（模擬）")}>Preview 大屏</button>
            </div>
          </div>

          <div className="side-card" style={{padding:14}}>
            <div style={{fontWeight:800}}>活動設定</div>
            <div className="small" style={{marginTop:6}}>倒數、匿名、多校支持</div>

            <div style={{display:"flex", gap:8, marginTop:10}}>
              <label style={{display:"flex", alignItems:"center", gap:8}}><input type="checkbox" /> 開啟倒計時</label>
              <select value={duration} onChange={e=>setDuration(Number(e.target.value))} style={{padding:8, borderRadius:8, border:"1px solid var(--border)"}}>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
                <option value={90}>90s</option>
                <option value={180}>180s</option>
              </select>
            </div>
          </div>

        </aside>
      </div>
    </div>
  )
}
