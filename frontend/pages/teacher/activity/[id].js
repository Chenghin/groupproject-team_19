import { useEffect, useState } from 'react'
import io from 'socket.io-client'
import axios from 'axios'

let socket

export default function ActivityPage(){
  const [activity, setActivity] = useState(null)
  const [counts, setCounts] = useState({})
  const [subCount, setSubCount] = useState(0)

  useEffect(()=>{
    const id = typeof window !== 'undefined' ? window.location.pathname.split('/').pop() : null
    if(!id) return
    axios.get('http://localhost:4000/api/activities/'+id).then(r=>{ setActivity(r.data); setCounts(r.data.stats?.counts || {}); setSubCount(r.data.stats?.submissions || 0) })
    socket = io('http://localhost:4000')
    socket.emit('join', { room: id })
    socket.on('submission:update', data=>{ setSubCount((s)=>s+1) })
    socket.on('activity:start', ()=>console.log('started'))
    return ()=> socket?.disconnect()
  },[])

  async function start(){ const id = activity.id; await axios.post(`http://localhost:4000/api/activities/${id}/start`); }
  async function stop(){ const id = activity.id; await axios.post(`http://localhost:4000/api/activities/${id}/stop`); }

  if(!activity) return <div className="card">Loading...</div>
  return (
    <div className="card">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <div>
          <h2 className="text-xl font-semibold">{activity.title}</h2>
          <div className="small">Code: <code>{activity.code}</code></div>
        </div>
        <div className="controls-row">
          <button className="btn primary" onClick={start}>Start</button>
          <button className="btn" onClick={stop}>Stop</button>
        </div>
      </div>

      <div className="mt-4 stage">
        <div className="title">現場投票（大屏）</div>
        <div className="big-options" role="list">
          {activity.options.map(o=>(
            <div key={o} className="big-option">{o} <div className="small" style={{marginTop:6}}>{counts[o] || 0} 票</div></div>
          ))}
        </div>

        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <div className="small">總提交: <span className="badge">{subCount}</span></div>
          <div className="small">教師預覽模式</div>
        </div>
      </div>
    </div>
  )
}
