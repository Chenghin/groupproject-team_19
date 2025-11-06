import { useRouter } from 'next/router'
export default function CourseDetail(){
  const router = useRouter()
  const id = router.query.id
  return (
    <div className="card">
      <h2 className="text-xl font-semibold">Course {id}</h2>
      <p className="small mt-2">Student list, cross-school enrollment, and course settings would go here.</p>
    </div>
  )
}
