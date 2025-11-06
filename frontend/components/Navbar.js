// components/Navbar.js
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function Navbar(){
  const [school, setSchool] = useState('PolyU')
  const [careMode, setCareMode] = useState(false)

  useEffect(()=>{
    try {
      const s = localStorage.getItem('careMode') === 'true'
      setCareMode(s)
      if(s) document.documentElement.classList.add('care-mode')
    } catch(e){}
  },[])

  function toggleCare(){
    const next = !careMode
    setCareMode(next)
    try{ localStorage.setItem('careMode', next ? 'true' : 'false') }catch(e){}
    if(next) document.documentElement.classList.add('care-mode')
    else document.documentElement.classList.remove('care-mode')
  }

  return (
    <div className="topbar" role="banner">
      <div style={{display:'flex',alignItems:'center',gap:14}}>
        <div style={{fontWeight:900,fontSize:18}}>HK Class</div>

        <select value={school} onChange={e=>setSchool(e.target.value)} style={{padding:'6px 8px', borderRadius:8, border:'1px solid var(--border)'}}>
          <option>PolyU</option><option>HKU</option><option>CUHK</option>
        </select>

        <div style={{color:'var(--muted)'}}>{school}</div>
      </div>

      <div style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:12}}>
        <nav style={{display:'flex', gap:12, alignItems:'center'}}>
          <Link href="/" className="small">Home</Link>
          <Link href="/teacher/dashboard" className="small">Teacher</Link>
          <Link href="/student/join" className="small">Student</Link>
          <Link href="/reports" className="small">Reports</Link>
        </nav>

        {/* Inline care toggle + info */}
        <div className="nav-care" role="region" aria-label="关爱模式切换" style={{display:'flex', alignItems:'center', gap:8}}>
          <button
            onClick={toggleCare}
            aria-pressed={careMode}
            title={careMode ? '关闭关爱模式' : '开启关爱模式'}
            className="care-switch-btn"
            aria-describedby="care-help"
          >
            <span className="care-knob" aria-hidden="true" style={{
              display:'block', width:18, height:18, background:'#fff', borderRadius:12,
              transform: careMode ? 'translateX(18px)' : 'translateX(4px)', transition:'transform .16s'
            }} />
          </button>

          {/* info icon with tooltip */}
          <button
            id="care-help"
            className="care-info"
            aria-hidden="false"
            title="关爱模式：放大字体并简化界面，适合视障或长者使用"
            data-tooltip="关爱模式：放大字体并简化界面，适合视障或长者使用"
            style={{border:'none', background:'transparent', cursor:'pointer', padding:6}}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="10" stroke="#9aa6b2" strokeWidth="1.2"></circle>
              <path d="M11.5 8.5h1v1h-1v-1zM12 11.5c-.9 0-1.5.6-1.5 1.5v.5h3v-.5c0-.9-.6-1.5-1.5-1.5z" fill="#9aa6b2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
