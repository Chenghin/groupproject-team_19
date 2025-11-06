import { useState } from 'react'
import axios from 'axios'

export default function StudentJoin(){
  const [code, setCode] = useState('')
  const [activity, setActivity] = useState(null)
  const [sel, setSel] = useState(null)

  async function join(){
    try {
      const res = await axios.get(`http://localhost:4000/api/activities/${code}`)
      setActivity(res.data)
    } catch(e){
      alert('找不到活動 / 請檢查代碼')
    }
  }

  async function submit(){
    await axios.post(`http://localhost:4000/api/activities/${activity.id}/submit`, { option: sel, student_id: 'U1234567', user_name: 'Student Demo' })
    alert('提交成功')
  }

  return (
    <div className="card">
      {!activity ? (
        <>
          <label className="small">輸入活動 ID（或 code）</label>
          <input className="w-full border p-2 rounded mt-2" value={code} onChange={e=>setCode(e.target.value)} />
          <div className="mt-4">
            <button className="btn primary" onClick={join}>加入活動</button>
          </div>
        </>
      ) : (
        <>
          <h3 className="text-lg font-semibold">{activity.title}</h3>
          <div className="mt-3 big-options">
            {activity.options.map(o=>(
              <button key={o} onClick={()=>setSel(o)} className={`big-option ${sel===o?'active':''}`}>{o}</button>
            ))}
          </div>
          <div className="mt-4">
            <button className="btn primary" onClick={submit}>提交</button>
          </div>
        </>
      )}
    </div>
  )
}
