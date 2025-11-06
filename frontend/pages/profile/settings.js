import { useState } from 'react'
export default function Settings(){
  const [large, setLarge] = useState(false)
  const [tts, setTts] = useState(true)
  return (
    <div className="card">
      <h2 className="text-xl font-semibold">Profile & Accessibility</h2>
      <div className="mt-4">
        <label className="small">Enable large-font mode</label>
        <div><input type="checkbox" checked={large} onChange={()=>setLarge(!large)} /></div>
      </div>
      <div className="mt-4">
        <label className="small">Enable TTS (粤语)</label>
        <div><input type="checkbox" checked={tts} onChange={()=>setTts(!tts)} /></div>
      </div>
    </div>
  )
}
