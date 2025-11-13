import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { Search, LogIn, BookOpen, Activity, CheckCircle, XCircle, Clock, Settings } from 'lucide-react'

const STATUS = {
  NOT_STARTED: '未開始',
  ONGOING: '進行中',
  ENDED: '已結束'
}

function detectStatus(act){
  if(!act) return STATUS.NOT_STARTED
  if(act.live === 1) return STATUS.ONGOING
  if(act.stats && act.stats.submissions > 0) return STATUS.ENDED
  return STATUS.NOT_STARTED
}

const TypeBadge = ({ type }) => {
  const style = {
    POLL: "bg-sky-100 text-sky-700",
    QUIZ: "bg-violet-100 text-violet-700",
    WORDCLOUD: "bg-emerald-100 text-emerald-700",
    SHORT_ANSWER: "bg-amber-100 text-amber-800",
    MINI_GAME: "bg-rose-100 text-rose-700",
  }[type] || "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>{type}</span>;
};

const StateDot = ({ status }) => {
  const color = status === STATUS.ONGOING ? "bg-emerald-500" : status === STATUS.ENDED ? "bg-slate-300" : "bg-slate-400";
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="text-slate-600 text-sm">{status}</span>
    </div>
  );
};

export default function StudentJoin(){
  const [code, setCode] = useState('')
  const [activity, setActivity] = useState(null)
  const [status, setStatus] = useState(STATUS.NOT_STARTED)
  const [selection, setSelection] = useState(null)
  const [textValue, setTextValue] = useState('')
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeSidebar, setActiveSidebar] = useState("Courses")
  const [myActivities, setMyActivities] = useState([]) // 我参与过的活动
  const [activityHistory, setActivityHistory] = useState([]) // 历史记录
  const socketRef = useRef(null)

  // Load courses from backend on component mount
  useEffect(()=>{
    fetchCourses()
    loadMyActivities()
    loadHistory()
  }, [])

  useEffect(()=>{
    setStatus(detectStatus(activity))
  },[activity])

  useEffect(()=>{
    return ()=>{
      if(socketRef.current){
        try{ socketRef.current.disconnect() }catch(e){}
        socketRef.current = null
      }
    }
  },[])

  // Fetch all courses from backend
  async function fetchCourses(){
    setLoading(true)
    try{
      console.log('Fetching courses from backend...')
      const res = await axios.get('http://localhost:4000/api/courses')
      const coursesData = res.data
      console.log(`✅ Loaded ${coursesData.length} courses`)
      
      // Fetch activities for each course
      const coursesWithActivities = await Promise.all(
        coursesData.map(async (course) => {
          try {
            const courseDetail = await axios.get(`http://localhost:4000/api/courses/${course.id}`)
            return courseDetail.data
          } catch (err) {
            console.warn(`Failed to load activities for course ${course.id}`)
            return { ...course, activities: [] }
          }
        })
      )
      
      setCourses(coursesWithActivities)
      if(coursesWithActivities.length > 0 && !selectedCourse) {
        setSelectedCourse(coursesWithActivities[0].id)
      }
      
      if(coursesWithActivities.length === 0){
        alert('⚠️ 無法連接到後端服務器或沒有可用課程。\n請確保後端正在運行 (http://localhost:4000)')
      }
    }catch(err){
      console.error('Failed to fetch courses:', err)
      alert('❌ 獲取課程失敗：' + err.message)
    }finally{
      setLoading(false)
    }
  }

  // Load my participated activities
  async function loadMyActivities(){
    try {
      // 获取所有课程的所有活动
      const res = await axios.get('http://localhost:4000/api/courses')
      const allActivities = []
      
      for(const course of res.data) {
        try {
          const courseDetail = await axios.get(`http://localhost:4000/api/courses/${course.id}`)
          if(courseDetail.data.activities) {
            courseDetail.data.activities.forEach(act => {
              allActivities.push({
                ...act,
                courseName: course.name,
                courseCode: course.code
              })
            })
          }
        } catch(err) {
          console.warn('Failed to load activities for course', course.id)
        }
      }
      
      // 按状态分类：进行中的活动优先
      const ongoing = allActivities.filter(a => detectStatus(a) === STATUS.ONGOING)
      const ended = allActivities.filter(a => detectStatus(a) === STATUS.ENDED)
      const notStarted = allActivities.filter(a => detectStatus(a) === STATUS.NOT_STARTED)
      
      setMyActivities([...ongoing, ...notStarted, ...ended])
    } catch(err) {
      console.error('Failed to load my activities:', err)
    }
  }

  // Load activity history
  async function loadHistory(){
    try {
      const res = await axios.get('http://localhost:4000/api/courses')
      const historyActivities = []
      
      for(const course of res.data) {
        try {
          const courseDetail = await axios.get(`http://localhost:4000/api/courses/${course.id}`)
          if(courseDetail.data.activities) {
            courseDetail.data.activities
              .filter(a => detectStatus(a) === STATUS.ENDED)
              .forEach(act => {
                historyActivities.push({
                  ...act,
                  courseName: course.name,
                  courseCode: course.code,
                  endTime: new Date().toISOString() // 实际应从后端获取
                })
              })
          }
        } catch(err) {
          console.warn('Failed to load history for course', course.id)
        }
      }
      
      // 按时间排序（最新的在前）
      historyActivities.sort((a, b) => new Date(b.endTime) - new Date(a.endTime))
      setActivityHistory(historyActivities)
    } catch(err) {
      console.error('Failed to load history:', err)
    }
  }

  async function join(){
    if(!code) return alert('請輸入活動代碼或ID')
    try {
      const res = await axios.get(`http://localhost:4000/api/activities/${code}`)
      const act = res.data
      act.options = act.options || []
      setActivity(act)

      try{
        const { io } = await import('socket.io-client')
        const s = io('http://localhost:4000')
        socketRef.current = s
        s.on('connect', ()=>{ s.emit('join', { room: act.id }) })
        s.on('activity:start', (payload)=>{ if(payload && payload.id === act.id){ setActivity(prev => ({ ...prev, live: 1 })); setStatus(STATUS.ONGOING) } })
        s.on('activity:stop', (payload)=>{ if(payload && payload.id === act.id){ setActivity(prev => ({ ...prev, live: 0 })); setStatus(STATUS.ENDED) } })
        s.on('submission:update', ()=>{ fetchActivity(act.id) })
      }catch(e){ console.warn('socket init failed', e) }

    } catch(e){ console.error(e); alert('找不到活動 / 請檢查代碼') }
  }

  async function fetchActivity(id){
    try{ const res = await axios.get(`http://localhost:4000/api/activities/${id}`); setActivity(res.data); setStatus(detectStatus(res.data)) }catch(err){ console.warn('fetchActivity err', err) }
  }

  async function submit(){
    if(!activity) return alert('⚠️ 未選擇活動')
    
    // Check status before allowing submission
    if(status === STATUS.NOT_STARTED) {
      return alert('❌ 活動尚未開始，無法提交。請等待老師開始活動。')
    }
    if(status === STATUS.ENDED) {
      return alert('❌ 活動已結束，無法提交。')
    }
    if(status !== STATUS.ONGOING) {
      return alert('❌ 活動未在進行中，不能提交')
    }

    const base = { student_id: 'U1234567', user_name: 'Student Demo' }
    
    // Submit to backend
    try{
      let payload = {}
      
      if(activity.type === 'WORDCLOUD'){
        if(!textValue.trim()) return alert('⚠️ 請輸入文字')
        payload = { text: textValue.trim() }
      } else if(activity.type === 'SHORT_ANSWER'){
        if(!textValue.trim()) return alert('⚠️ 請輸入答案')
        payload = { text: textValue.trim() }
      } else if(activity.type === 'MINI_GAME'){
        if(!selection) {
          alert('⚠️ 請先點擊"參與遊戲"按鈕')
          return
        }
        payload = { action: selection }
      } else {
        // POLL / QUIZ
        if(!selection) return alert('⚠️ 請選擇一個選項')
        payload = { option: selection }
      }

      // Submit to backend
      await axios.post(`http://localhost:4000/api/activities/${activity.id}/submit`, {
        ...base,
        payload
      })

      // Show success message
      if(activity.type === 'WORDCLOUD'){
        alert('✅ 提交成功！您的文字已加入字雲')
        setTextValue('')
      } else if(activity.type === 'SHORT_ANSWER'){
        alert('✅ 提交成功！您的答案已記錄')
        setTextValue('')
      } else if(activity.type === 'MINI_GAME'){
        alert('✅ 已參與遊戲！等待老師指示下一步')
        setSelection(null)
      } else {
        alert(`✅ 提交成功！您選擇了：${selection}`)
        setSelection(null)
      }

      // Refresh activity data
      await fetchActivity(activity.id)
      
    }catch(err){ 
      console.error(err); 
      alert('❌ 提交失敗：' + (err.response?.data?.error || err.message || '未知錯誤'))
    }
  }

  function renderOptions(){
    if(!activity) return null
    const t = (activity.type || 'POLL').toUpperCase()
    switch(t){
      case 'POLL':
      case 'QUIZ':
        return (
          <div className="grid gap-3">
            {(activity.options || []).map(o=> (
              <div 
                key={o} 
                className={`rounded-xl border p-4 cursor-pointer transition-all ${
                  selection===o 
                    ? 'border-slate-900 bg-slate-900 text-white' 
                    : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                }`}
                onClick={()=>{
                  if(status !== STATUS.ONGOING) {
                    if(status === STATUS.NOT_STARTED) return alert('❌ 活動尚未開始，無法選擇')
                    if(status === STATUS.ENDED) return alert('❌ 活動已結束，無法選擇')
                  }
                  setSelection(o)
                  alert(`✓ 已選擇：${o}`)
                }}
              >
                <div className="flex justify-between items-center">
                  <div className="font-semibold">{o}</div>
                  <div className={`text-sm ${selection===o ? 'text-slate-200' : 'text-slate-500'}`}>
                    {(activity.stats && activity.stats.counts && activity.stats.counts[o]) || 0} 票
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      case 'WORDCLOUD':
        return (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">輸入用於 Word Cloud 的文字</label>
            <input 
              className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:text-slate-500" 
              value={textValue} 
              onChange={e=>setTextValue(e.target.value)}
              onFocus={()=>{
                if(status !== STATUS.ONGOING) {
                  if(status === STATUS.NOT_STARTED) alert('⚠️ 活動尚未開始')
                  if(status === STATUS.ENDED) alert('⚠️ 活動已結束')
                }
              }}
              disabled={status !== STATUS.ONGOING}
              placeholder={status !== STATUS.ONGOING ? '活動未開放' : '輸入關鍵詞...'}
            />
          </div>
        )
      case 'SHORT_ANSWER':
        return (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">輸入你的短答</label>
            <textarea 
              className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-100 disabled:text-slate-500" 
              rows={4} 
              value={textValue} 
              onChange={e=>setTextValue(e.target.value)}
              onFocus={()=>{
                if(status !== STATUS.ONGOING) {
                  if(status === STATUS.NOT_STARTED) alert('⚠️ 活動尚未開始')
                  if(status === STATUS.ENDED) alert('⚠️ 活動已結束')
                }
              }}
              disabled={status !== STATUS.ONGOING}
              placeholder={status !== STATUS.ONGOING ? '活動未開放' : '輸入你的回答...'}
            />
          </div>
        )
      case 'MINI_GAME':
        return (
          <div className="rounded-xl border border-slate-200 p-6">
            <h4 className="text-lg font-semibold text-slate-900 mb-2">迷你遊戲參與</h4>
            <p className="text-sm text-slate-600 mb-4">點擊參與，等待老師開始遊戲或收到進一步指示。</p>
            <button 
              className={`px-6 py-3 rounded-xl text-sm font-semibold transition-colors ${
                status !== STATUS.ONGOING 
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed' 
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
              onClick={()=>{
                if(status !== STATUS.ONGOING) {
                  if(status === STATUS.NOT_STARTED) return alert('❌ 遊戲尚未開始')
                  if(status === STATUS.ENDED) return alert('❌ 遊戲已結束')
                }
                setSelection('join')
                alert('✅ 已加入遊戲！')
              }}
              disabled={status !== STATUS.ONGOING}
            >
              {status !== STATUS.ONGOING ? '遊戲未開放' : '參與遊戲'}
            </button>
          </div>
        )
      default:
        return <div className="text-sm text-slate-500">未知活動類型</div>
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 顶栏 - 模仿 teacher 页面 */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-3">
          <div className="font-semibold">Interactive Learning · 學生端</div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block w-64">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
                <input 
                  className="pl-8 w-full border rounded-xl h-9 px-3 text-sm" 
                  placeholder="搜索活動代碼..." 
                  value={code}
                  onChange={e=>setCode(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && join()}
                />
              </div>
            </div>
            <button 
              className="rounded-xl border px-3 h-9 text-sm flex items-center gap-2 hover:bg-slate-50"
              onClick={join}
            >
              快速加入 <LogIn className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl grid grid-cols-12 gap-4 px-4 py-6">
        {/* 左側邊欄 - 模仿 teacher 頁面 */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="rounded-2xl shadow-sm bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold flex items-center gap-2">
                <BookOpen className="h-5 w-5" /> 導航
              </div>
              <div className="text-slate-500 text-sm mt-1">選擇您的課程與活動</div>
            </div>

            <div className="p-4 grid gap-2">
              {["Courses", "My Activities", "History", "Settings"].map((name) => (
                <button
                  key={name}
                  onClick={() => setActiveSidebar(name)}
                  className={`flex items-center gap-2 h-10 px-3 rounded-xl text-left ${
                    activeSidebar === name ? "bg-slate-900 text-white" : "hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {name}
                </button>
              ))}

              {/* 連接狀態 */}
              <div className="mt-4 rounded-xl bg-slate-100 p-3">
                <div className="text-xs text-slate-600 mb-2">系統狀態</div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">後端連接</span>
                  <div className="flex items-center gap-2">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${
                      courses.length > 0 ? 'bg-emerald-500' : 'bg-slate-400'
                    }`} />
                    <span className="text-xs text-slate-600">
                      {loading ? '檢查中' : courses.length > 0 ? '已連接' : '未連接'}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={fetchCourses}
                  disabled={loading}
                  className="mt-2 w-full rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs h-7 disabled:opacity-50"
                >
                  {loading ? '載入中...' : '↻ 刷新課程'}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* 主內容區 - 模仿 teacher 頁面的卡片佈局 */}
        <main className="col-span-12 lg:col-span-9 grid gap-4">
          {!activity ? (
            <>
              {/* Courses 视图 */}
              {activeSidebar === "Courses" && (
                <>
                  {/* 課程選擇區 - 類似 Live Session Control */}
                  <div className="grid grid-cols-12 gap-4">
                    <div className="col-span-12 rounded-2xl bg-white border">
                      <div className="p-5 border-b">
                        <div className="text-base font-semibold flex items-center gap-2">
                          <BookOpen className="h-5 w-5" /> 我的課程
                        </div>
                        <div className="text-slate-500 text-sm">選擇課程查看可用活動</div>
                      </div>
                      
                      {loading && (
                        <div className="p-12 text-center text-slate-500 text-sm">
                          正在載入課程...
                        </div>
                      )}
                      
                      {!loading && courses.length === 0 && (
                        <div className="p-12 text-center">
                          <div className="text-4xl mb-3 opacity-30">📭</div>
                          <div className="text-slate-500 text-sm mb-4">暫無可用課程</div>
                          <button 
                            onClick={fetchCourses}
                            className="rounded-xl bg-slate-900 text-white px-4 h-9 text-sm hover:bg-slate-800"
                          >
                            重新載入
                          </button>
                        </div>
                      )}
                      
                      {!loading && courses.length > 0 && (
                        <div className="p-5">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {courses.map(course => (
                              <button
                                key={course.id}
                                onClick={() => setSelectedCourse(course.id)}
                                className={`text-left rounded-xl border p-4 transition-all ${
                                  selectedCourse === course.id
                                    ? 'border-slate-900 bg-slate-50 shadow-sm'
                                    : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                                }`}
                              >
                                <div className="font-semibold text-slate-900 mb-1">{course.code}</div>
                                <div className="text-xs text-slate-600 mb-2">{course.name}</div>
                                <div className="flex items-center justify-between">
                                  <span className={`text-xs px-2 py-0.5 rounded ${
                                    course.course_nature === '必修' 
                                      ? 'bg-slate-900 text-white' 
                                      : 'bg-slate-200 text-slate-700'
                                  }`}>
                                    {course.course_nature}
                                  </span>
                                  <span className="text-xs text-slate-500">
                                    {course.activities?.length || 0} 活動
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 課程詳情 - 類似 teacher 的統計卡片 */}
                  {selectedCourse && (() => {
                    const course = courses.find(c => c.id === selectedCourse);
                    if (!course) return null;
                    
                    return (
                      <div className="grid grid-cols-12 gap-4">
                        {/* 課程資訊卡片 */}
                        <div className="col-span-12 md:col-span-8 rounded-2xl bg-white border">
                          <div className="p-5 border-b">
                            <div className="text-base font-semibold">{course.name}</div>
                            <div className="text-slate-500 text-sm">{course.name_en}</div>
                          </div>
                          <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">授課教師</div>
                              <div className="text-sm font-semibold text-slate-900">{course.teacher}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">課程類型</div>
                              <div className="text-sm font-semibold text-slate-900">{course.course_type}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">學期</div>
                              <div className="text-sm font-semibold text-slate-900">{course.semester}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">學分</div>
                              <div className="text-sm font-semibold text-slate-900">{course.credits} 學分</div>
                            </div>
                          </div>
                        </div>

                        {/* 統計卡片 */}
                        <div className="col-span-12 md:col-span-4 rounded-2xl bg-white border">
                          <div className="p-5">
                            <div className="text-xs text-slate-500 mb-1">課程活動總數</div>
                            <div className="text-3xl font-semibold mb-1">{course.activities?.length || 0}</div>
                            <div className="text-xs text-slate-500">
                              {course.activities?.filter(a => detectStatus(a) === STATUS.ONGOING).length || 0} 進行中
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 活動列表 - 類似 teacher 的活動表格 */}
                  {selectedCourse && (() => {
                    const course = courses.find(c => c.id === selectedCourse);
                    if (!course) return null;
                    
                    return (
                      <div className="rounded-2xl bg-white border">
                        <div className="p-5 border-b">
                          <div className="text-base font-semibold flex items-center gap-2">
                            <Activity className="h-5 w-5" /> 課程活動
                          </div>
                          <div className="text-slate-500 text-sm">點擊活動卡片進入參與</div>
                        </div>
                        
                        {(!course.activities || course.activities.length === 0) ? (
                          <div className="p-12 text-center">
                            <div className="text-3xl mb-2 opacity-30">📝</div>
                            <div className="text-slate-500 text-sm">此課程暫無活動</div>
                          </div>
                        ) : (
                          <div className="p-5 overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead className="text-left text-slate-500">
                                <tr>
                                  <th className="py-2">類型</th>
                                  <th className="py-2">標題</th>
                                  <th className="py-2">狀態</th>
                                  <th className="py-2 text-right">參與數</th>
                                  <th className="py-2">操作</th>
                                </tr>
                              </thead>
                              <tbody>
                                {course.activities.map((a) => (
                                  <tr key={a.id} className="border-t hover:bg-slate-50">
                                    <td className="py-3 whitespace-nowrap">
                                      <TypeBadge type={a.type} />
                                    </td>
                                    <td className="py-3 font-medium">{a.title}</td>
                                    <td className="py-3">
                                      <StateDot status={detectStatus(a)} />
                                    </td>
                                    <td className="py-3 text-right">{a.stats?.submissions || 0}</td>
                                    <td className="py-3">
                                      <button
                                        onClick={() => { setActivity(a); setStatus(detectStatus(a)) }}
                                        className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs hover:bg-slate-800"
                                      >
                                        進入 →
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}

              {/* My Activities 视图 */}
              {activeSidebar === "My Activities" && (
                <div className="rounded-2xl bg-white border">
                  <div className="p-5 border-b">
                    <div className="text-base font-semibold flex items-center gap-2">
                      <Activity className="h-5 w-5" /> 我的活動
                    </div>
                    <div className="text-slate-500 text-sm">所有課程的活動彙總</div>
                  </div>
                  
                  {myActivities.length === 0 ? (
                    <div className="p-12 text-center">
                      <div className="text-3xl mb-2 opacity-30">📋</div>
                      <div className="text-slate-500 text-sm mb-4">暫無活動</div>
                      <button 
                        onClick={loadMyActivities}
                        className="rounded-xl bg-slate-900 text-white px-4 h-9 text-sm hover:bg-slate-800"
                      >
                        重新載入
                      </button>
                    </div>
                  ) : (
                    <div className="p-5 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-left text-slate-500">
                          <tr>
                            <th className="py-2">課程</th>
                            <th className="py-2">類型</th>
                            <th className="py-2">標題</th>
                            <th className="py-2">狀態</th>
                            <th className="py-2 text-right">參與數</th>
                            <th className="py-2">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {myActivities.map((a) => (
                            <tr key={a.id} className="border-t hover:bg-slate-50">
                              <td className="py-3">
                                <div className="font-medium text-slate-900">{a.courseCode}</div>
                                <div className="text-xs text-slate-500">{a.courseName}</div>
                              </td>
                              <td className="py-3 whitespace-nowrap">
                                <TypeBadge type={a.type} />
                              </td>
                              <td className="py-3 font-medium">{a.title}</td>
                              <td className="py-3">
                                <StateDot status={detectStatus(a)} />
                              </td>
                              <td className="py-3 text-right">{a.stats?.submissions || 0}</td>
                              <td className="py-3">
                                <button
                                  onClick={() => { setActivity(a); setStatus(detectStatus(a)) }}
                                  className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-xs hover:bg-slate-800"
                                >
                                  進入 →
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* History 视图 */}
              {activeSidebar === "History" && (
                <div className="rounded-2xl bg-white border">
                  <div className="p-5 border-b">
                    <div className="text-base font-semibold flex items-center gap-2">
                      <Clock className="h-5 w-5" /> 歷史記錄
                    </div>
                    <div className="text-slate-500 text-sm">已結束的活動</div>
                  </div>
                  
                  {activityHistory.length === 0 ? (
                    <div className="p-12 text-center">
                      <div className="text-3xl mb-2 opacity-30">📜</div>
                      <div className="text-slate-500 text-sm">暫無歷史記錄</div>
                    </div>
                  ) : (
                    <div className="p-5 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-left text-slate-500">
                          <tr>
                            <th className="py-2">課程</th>
                            <th className="py-2">類型</th>
                            <th className="py-2">標題</th>
                            <th className="py-2 text-right">參與數</th>
                            <th className="py-2">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activityHistory.map((a) => (
                            <tr key={a.id} className="border-t hover:bg-slate-50">
                              <td className="py-3">
                                <div className="font-medium text-slate-900">{a.courseCode}</div>
                                <div className="text-xs text-slate-500">{a.courseName}</div>
                              </td>
                              <td className="py-3 whitespace-nowrap">
                                <TypeBadge type={a.type} />
                              </td>
                              <td className="py-3 font-medium">{a.title}</td>
                              <td className="py-3 text-right">{a.stats?.submissions || 0}</td>
                              <td className="py-3">
                                <button
                                  onClick={() => { setActivity(a); setStatus(detectStatus(a)) }}
                                  className="rounded-lg bg-slate-200 text-slate-700 px-3 py-1.5 text-xs hover:bg-slate-300"
                                >
                                  查看 →
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Settings 视图 */}
              {activeSidebar === "Settings" && (
                <div className="rounded-2xl bg-white border">
                  <div className="p-5 border-b">
                    <div className="text-base font-semibold flex items-center gap-2">
                      <Settings className="h-5 w-5" /> 設置
                    </div>
                    <div className="text-slate-500 text-sm">個人偏好設置</div>
                  </div>
                  <div className="p-5">
                    <div className="grid gap-4">
                      <div className="flex items-center justify-between py-3 border-b">
                        <div>
                          <div className="font-medium text-slate-900">學生資訊</div>
                          <div className="text-sm text-slate-500 mt-1">ID: U1234567</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between py-3 border-b">
                        <div>
                          <div className="font-medium text-slate-900">顯示語言</div>
                          <div className="text-sm text-slate-500 mt-1">繁體中文</div>
                        </div>
                        <button className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50">
                          更改
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-3 border-b">
                        <div>
                          <div className="font-medium text-slate-900">通知設置</div>
                          <div className="text-sm text-slate-500 mt-1">活動開始時接收通知</div>
                        </div>
                        <label className="inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" defaultChecked />
                          <div className="relative w-11 h-6 rounded-full ring-1 ring-slate-300 bg-slate-300 transition-colors peer-checked:bg-emerald-500 peer-checked:ring-emerald-500/50 after:content-[''] after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
                        </label>
                      </div>
                      <div className="pt-4">
                        <button className="w-full rounded-xl bg-slate-900 text-white px-4 h-10 text-sm hover:bg-slate-800">
                          保存設置
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* 活動參與界面 */}
              <div className="col-span-12">
                <button 
                  onClick={() => {setActivity(null); setSelection(null); setTextValue('')}}
                  className="rounded-xl border border-slate-300 px-4 h-9 text-sm font-medium text-slate-700 hover:bg-slate-100 mb-4"
                >
                  ← 返回課程列表
                </button>
              </div>

              {/* 活動標題卡 */}
              <div className="col-span-12 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xl font-bold text-white mb-2">{activity.title}</div>
                      <div className="text-sm text-slate-400 flex items-center gap-3">
                        <span>類型：<TypeBadge type={activity.type} /></span>
                        <span>代碼：<strong>{activity.code || activity.id}</strong></span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400 mb-2 uppercase">狀態</div>
                      <StateDot status={status} />
                    </div>
                  </div>
                </div>
              </div>

              {/* 活動內容 */}
              <div className="col-span-12 md:col-span-8 rounded-2xl bg-white border">
                <div className="p-5 border-b">
                  <div className="text-base font-semibold">參與活動</div>
                  <div className="text-slate-500 text-sm">請在下方完成互動內容</div>
                </div>
                <div className="p-5">
                  {renderOptions()}
                </div>
              </div>

              {/* 統計與提交 */}
              <div className="col-span-12 md:col-span-4 grid gap-4">
                <div className="rounded-2xl bg-white border">
                  <div className="p-5">
                    <div className="text-xs text-slate-500 mb-1">參與統計</div>
                    <div className="text-3xl font-semibold mb-1">
                      {(activity.stats && activity.stats.submissions) || 0}
                    </div>
                    <div className="text-xs text-slate-500">人次提交</div>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border">
                  <div className="p-5">
                    <div className="text-xs text-slate-500 mb-3">提交答案</div>
                    <button 
                      className={`w-full py-3 rounded-xl text-sm font-semibold transition-colors ${
                        status===STATUS.ONGOING 
                          ? 'bg-slate-900 text-white hover:bg-slate-800' 
                          : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      }`}
                      onClick={submit} 
                      disabled={status!==STATUS.ONGOING}
                    >
                      {status===STATUS.ONGOING ? '✓ 提交答案' : '活動未開放'}
                    </button>
                    {status !== STATUS.ONGOING && (
                      <div className="mt-2 text-xs text-slate-500 text-center">
                        {status === STATUS.NOT_STARTED ? '⏳ 等待老師開始活動' : '✓ 活動已結束'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
