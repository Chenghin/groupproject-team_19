export default function Sidebar({children}) {
  return (
    <aside style={{width:260}} className="card">
      {children}
    </aside>
  )
}
