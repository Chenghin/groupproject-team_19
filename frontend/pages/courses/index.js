import Link from 'next/link'

export default function Courses(){
  const demo = [
    {id:'c1', title:'計算機網絡導論', schools:['PolyU','HKU']},
    {id:'c2', title:'資料結構', schools:['CUHK']}
  ]
  return (
    <div className="grid gap-6">
      <h2 className="text-xl font-semibold">Courses</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {demo.map(c=>(
          <div className="card" key={c.id}>
            <div className="flex justify-between">
              <div>
                <strong>{c.title}</strong>
                <div className="small">{c.schools.join(' / ')}</div>
              </div>
              <div>
                <Link href={`/courses/${c.id}`} className="btn">Open</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
