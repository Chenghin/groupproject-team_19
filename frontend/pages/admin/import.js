import { useState } from 'react'
import axios from 'axios'
export default function AdminImport(){
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  async function submit(){
    if(!file) return alert('select file')
    const fd = new FormData()
    fd.append('file', file)
    const res = await axios.post('http://localhost:4000/api/import/students', fd)
    setResult(res.data)
  }
  return (
    <div className="card">
      <h2 className="text-xl font-semibold">Import Students (CSV)</h2>
      <p className="small mt-2">CSV should have header: name,student_id</p>
      <input type="file" accept=".csv" onChange={e=>setFile(e.target.files[0])} className="mt-4" />
      <div className="mt-4">
        <button className="btn primary" onClick={submit}>Upload</button>
      </div>
      {result && <pre className="mt-4">{JSON.stringify(result,null,2)}</pre>}
    </div>
  )
}
