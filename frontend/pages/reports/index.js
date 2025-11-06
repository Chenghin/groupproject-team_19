export default function Reports(){
  return (
    <div className="card">
      <h2 className="text-xl font-semibold">Reports & Analytics</h2>
      <p className="small mt-2">Cross-school metrics, activity-level breakdowns, export CSV.</p>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-lg">Activity Summary</h3>
          <p className="small">Placeholder charts and tables.</p>
        </div>
        <div className="card">
          <h3 className="text-lg">School Comparison</h3>
          <p className="small">Compare PolyU / HKU / CUHK.</p>
        </div>
      </div>
    </div>
  )
}
