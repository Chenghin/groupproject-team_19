// pages/screens/large/[id].js
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

export default function LargeScreen(){
  const router = useRouter()
  const { id } = router.query
  const [votes,setVotes] = useState([0,0,0])
  const [options] = useState(['線上','面授','混合'])

  // demo: animate a few votes
  useEffect(()=>{
    const t = setInterval(()=> {
      setVotes(v=> v.map((x,i)=> x + (Math.random() > 0.7 ? 1 : 0)))
    }, 1200)
    return ()=> clearInterval(t)
  },[])

  return (
    <div style={{height:'100vh', width:'100vw', background:'#071226', color:'#fff', display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', gap:40}}>
      <div style={{fontSize:36, fontWeight:800}}>Live — {id || 'demo'}</div>
      <div style={{display:'flex', gap:24, alignItems:'stretch', padding:'20px'}}>
        {options.map((o,i)=>(
          <div key={o} style={{minWidth:260, minHeight:200, borderRadius:18, background:'linear-gradient(180deg,#0c1622,#071226)', boxShadow:'0 40px 120px rgba(2,8,16,0.6)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8}}>
            <div style={{fontSize:26, fontWeight:800}}>{o}</div>
            <div style={{fontSize:42, fontWeight:900}}>{votes[i]}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:18, color:'rgba(255,255,255,0.6)'}}>Press ESC to exit</div>
    </div>
  )
}
