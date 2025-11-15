// frontend/pages/index.js
import { useEffect, useRef, useState } from "react"
import Link from "next/link"

function Ring({ percent = 0, size = 88 }) {
  const r = 36
  const c = 2 * Math.PI * r
  const dash = c * (1 - percent / 100)
  return (
    <svg className="ring" viewBox="0 0 84 84" width={size} height={size} aria-hidden>
      <circle className="bg" cx="42" cy="42" r={r} />
      <circle className="fg" cx="42" cy="42" r={r} strokeDasharray={c} strokeDashoffset={dash} />
    </svg>
  )
}

function RightColumn() {
  // 把 Quick Actions、Quick Summary、Leaderboard 放一起（统一堆叠）
  return (
    <aside className="right-column" aria-label="Right column">
      <div className="side-card quick-actions" aria-label="Quick Actions">
        <h4 style={{ margin: 0 }}>Quick Actions</h4>
        <div className="small" style={{ marginTop: 8 }}>Create activity, import students, open large screen</div>

        <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/teacher/dashboard" className="btn primary">New Activity</Link>
          <Link href="/student/join" className="btn">Student</Link>
          <Link href="/admin/import" className="btn">Import</Link>
        </div>

        <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/reports" className="btn">Reports</Link>
          <Link href="/ai/playground" className="btn">AI</Link>
          <Link href="/admin/login" className="btn">Admin</Link>
        </div>

        <div style={{ marginTop: 14 }}>
          <h5 style={{ margin: 0 }}>Courses</h5>
          <div className="small" style={{ marginTop: 8 }}>計網 • 資料結構 • 人工智能導論</div>
        </div>
      </div>

      <div className="side-card quick-summary" aria-label="Quick Summary" style={{ marginTop: 12 }}>
        <h4 style={{ margin: 0 }}>Quick Summary</h4>
        <div className="small" style={{ marginTop: 8 }}>跨校學生數、最近 24 小時互動</div>
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="small">PolyU — 120 students</div>
          <div className="small">HKU — 85 students</div>
          <div className="small">CUHK — 40 students</div>
        </div>
      </div>

      <div className="side-card leaderboard" aria-label="Leaderboard" style={{ marginTop: 12 }}>
        <h4 style={{ margin: 0 }}>Leaderboard</h4>
        <div className="small" style={{ marginTop: 8 }}>Top active students</div>
        <ol style={{ marginTop: 10 }}>
          <li className="small">1. Student A — 34 pts</li>
          <li className="small">2. Student B — 25 pts</li>
          <li className="small">3. Student C — 18 pts</li>
        </ol>
      </div>
    </aside>
  )
}

export default function Home() {
  const [options] = useState(["線上", "面授", "混合"])
  const [active, setActive] = useState(0)
  const [votes, setVotes] = useState([0, 0, 0])
  const [seconds, setSeconds] = useState(80)
  const timerRef = useRef(null)

  useEffect(() => {
    timerRef.current = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  const total = votes.reduce((a, b) => a + b, 0)
  const percent = Math.round(((80 - seconds) / 80) * 100)

  function vote(i) {
    const arr = votes.slice()
    arr[i] += 1
    setVotes(arr)
    setActive(i)
  }

  return (
    <div className="app" role="main">
      {/* main stage column */}
      <main className="stage-wrap" aria-live="polite">
        <div className="stage-card" role="region" aria-label="Live stage">
          <div className="stage-header">
            <div>
              <div className="stage-title">示例題目：你偏好哪種學習方式？</div>
              <div className="stage-sub">示例投票 · 直播預覽</div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn" type="button">Preview</button>
              <Link href="/teacher/activity/a1" className="btn primary">Go Live</Link>
            </div>
          </div>

          <div className="options" role="list">
            {options.map((o, i) => (
              <div
                key={o}
                className={`option ${i === active ? "active" : ""}`}
                role="button"
                aria-pressed={i === active}
                tabIndex={0}
                onClick={() => vote(i)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") vote(i) }}
              >
                <div className="label">{o}</div>
                <div className="count">{votes[i]} 票</div>
              </div>
            ))}
          </div>

          <div className="stage-footer">
            <div className="small">總提交: <strong>{total}</strong></div>

            <div className="ring-wrap">
              <div style={{ textAlign: "right" }}>
                <Ring percent={percent} />
              </div>
              <div style={{ textAlign: "left" }}>
                <div className="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</div>
                <div className="small">活動時間</div>
              </div>
            </div>
          </div>
        </div>

        <div className="tile-row" style={{ marginTop: 14 }}>
          <div className="tile" role="region" aria-label="Create Poll">
            <div className="tile-body">
              <h4 style={{ margin: 0 }}>Create Poll</h4>
              <div className="small" style={{ marginTop: 10 }}>即時發佈到大屏，支持多校學生參與。可設定時間、選項與匿名模式。</div>
            </div>
            <div className="tile-actions">
              <Link href="/teacher/dashboard" className="btn primary">Create</Link>
              <Link href="/teacher/create" className="btn">模板</Link>
            </div>
          </div>

          <div className="tile" role="region" aria-label="AI Assistant">
            <div className="tile-body">
              <h4 style={{ margin: 0 }}>AI Assistant</h4>
              <div className="small" style={{ marginTop: 10 }}>自動生成題目、錯題重練與教學建議（支援中/英/粵語輸入與播報）。</div>
            </div>
            <div className="tile-actions">
              <Link href="/ai/playground" className="btn">Open AI</Link>
              <Link href="/ai/settings" className="btn">設定</Link>
            </div>
          </div>

          <div className="tile" role="region" aria-label="Reports">
            <div className="tile-body">
              <h4 style={{ margin: 0 }}>Reports</h4>
              <div className="small" style={{ marginTop: 10 }}>跨校統計、導出 CSV、錯題分析建議；可按學校與課程篩選。</div>
            </div>
            <div className="tile-actions">
              <Link href="/reports" className="btn">View</Link>
              <Link href="/reports/export" className="btn">Export</Link>
            </div>
          </div>
        </div>
      </main>

      {/* right column: Quick Actions + Quick Summary + Leaderboard (stacked) */}
      <RightColumn />
    </div>
  )
}
