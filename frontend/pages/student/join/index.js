import { useEffect, useState, useRef } from 'react'
import axios from 'axios'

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

export default function StudentJoin(){
  const [code, setCode] = useState('')
  const [activity, setActivity] = useState(null)
  const [status, setStatus] = useState(STATUS.NOT_STARTED)
  const [selection, setSelection] = useState(null)
  const [textValue, setTextValue] = useState('')
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [loading, setLoading] = useState(false)
  const socketRef = useRef(null)

  // Load courses from backend on component mount
  useEffect(()=>{
    fetchCourses()
  }, [])

  // Load courses from backend on component mount
  useEffect(()=>{
    fetchCourses()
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
      if(coursesWithActivities.length > 0) {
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
          <div className="options">
            {(activity.options || []).map(o=> (
              <div 
                key={o} 
                className={`option ${selection===o? 'active':''}`} 
                onClick={()=>{
                  if(status !== STATUS.ONGOING) {
                    if(status === STATUS.NOT_STARTED) return alert('❌ 活動尚未開始，無法選擇')
                    if(status === STATUS.ENDED) return alert('❌ 活動已結束，無法選擇')
                  }
                  setSelection(o)
                  alert(`✓ 已選擇：${o}`)
                }}
              >
                <div className="label">{o}</div>
                <div className="count">{(activity.stats && activity.stats.counts && activity.stats.counts[o]) || 0} 票</div>
              </div>
            ))}
          </div>
        )
      case 'WORDCLOUD':
        return (
          <div>
            <label className="small">輸入用於 Word Cloud 的文字</label>
            <input 
              className="w-full border p-2 rounded mt-2" 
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
            <label className="small">輸入你的短答</label>
            <textarea 
              className="w-full border p-2 rounded mt-2" 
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
          <div className="tile">
            <div className="tile-body">
              <h4 className="activity-title">迷你遊戲參與</h4>
              <p className="small">點擊參與，等待老師開始遊戲或收到進一步指示。</p>
            </div>
            <div className="tile-actions">
              <button 
                className="btn primary" 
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
          </div>
        )
      default:
        return <div className="small">未知活動類型</div>
    }
  }

  return (
    <div className="stage-card">
      {/* Backend connection status indicator */}
      <div style={{
        marginBottom: 20, 
        padding: 16, 
        background: '#1a1a1a', 
        borderRadius: 12, 
        color: 'white', 
        fontSize: 13, 
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        border: '1px solid #333'
      }}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div>
            <strong style={{fontSize: 16, letterSpacing: '0.5px'}}>🎓 學生活動參與系統</strong>
            <div style={{marginTop: 6, opacity: 0.8, fontSize: 12}}>
              系統狀態：{loading ? '⏳ 檢查中...' : courses.length > 0 ? '✓ 已連接' : '✗ 未連接'}
            </div>
          </div>
          <button 
            onClick={fetchCourses} 
            disabled={loading}
            style={{
              background: loading ? '#2a2a2a' : '#333', 
              border: '1px solid #444', 
              color: 'white', 
              padding: '8px 16px', 
              borderRadius: 8,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => !loading && (e.currentTarget.style.background = '#404040')}
            onMouseLeave={e => !loading && (e.currentTarget.style.background = '#333')}
          >
            {loading ? '載入中...' : '↻ 刷新'}
          </button>
        </div>
      </div>
      
      {!activity ? (
        <div>
          <h3 className="stage-title" style={{fontSize: 24, fontWeight: 700, marginBottom: 8, color: '#1a1a1a'}}>加入活動</h3>
          <p className="small" style={{color: '#666', fontSize: 14, marginBottom: 20}}>選擇課程並加入活動，或輸入活動代碼直接參與</p>
          
          {/* Quick join by code */}
          <div style={{
            marginTop:20, 
            padding: 20, 
            background: '#f5f5f5', 
            borderRadius: 12, 
            border: '1px solid #e0e0e0',
            transition: 'all 0.3s ease'
          }}>
            <div style={{fontWeight: 600, marginBottom: 12, fontSize: 15, color: '#1a1a1a'}}>🔍 快速加入</div>
            <div style={{display: 'flex', gap: 10}}>
              <input 
                className="w-full border p-2 rounded" 
                placeholder="輸入活動代碼 (例如: POLL01)" 
                value={code} 
                onChange={e=>setCode(e.target.value)}
                style={{
                  flex: 1, 
                  padding: '12px 16px', 
                  fontSize: 14, 
                  border: '1px solid #d0d0d0',
                  borderRadius: 8,
                  outline: 'none',
                  transition: 'border 0.2s ease'
                }}
                onFocus={e => e.target.style.border = '1px solid #666'}
                onBlur={e => e.target.style.border = '1px solid #d0d0d0'}
              />
              <button 
                className="btn primary" 
                onClick={join} 
                style={{
                  whiteSpace: 'nowrap',
                  background: '#1a1a1a',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: 8,
                  border: 'none',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: 14,
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#333'}
                onMouseLeave={e => e.currentTarget.style.background = '#1a1a1a'}
              >
                加入活動
              </button>
            </div>
          </div>

          {/* Course tabs */}
          <div style={{marginTop: 32}}>
            <h4 style={{margin: 0, marginBottom: 16, fontSize: 18, fontWeight: 700, color: '#1a1a1a'}}>📚 我的課程</h4>
            
            {loading && <div className="small" style={{padding: 40, textAlign: 'center', color: '#999', fontSize: 14}}>正在載入課程...</div>}
            
            {!loading && courses.length === 0 && (
              <div style={{padding: 50, textAlign: 'center', background: '#fafafa', borderRadius: 12, border: '1px solid #e0e0e0'}}>
                <div style={{fontSize: 48, marginBottom: 12, opacity: 0.3}}>📭</div>
                <div style={{color: '#999', fontSize: 14}}>暫無可用課程</div>
              </div>
            )}
            
            {!loading && courses.length > 0 && (
              <>
                {/* Course tabs */}
                <div style={{
                  display: 'flex', 
                  gap: 10, 
                  overflowX: 'auto', 
                  paddingBottom: 12, 
                  marginBottom: 24, 
                  borderBottom: '2px solid #e0e0e0'
                }}>
                  {courses.map(course => (
                    <button
                      key={course.id}
                      onClick={() => setSelectedCourse(course.id)}
                      style={{
                        padding: '12px 20px',
                        border: selectedCourse === course.id ? '2px solid #1a1a1a' : '2px solid #e0e0e0',
                        background: selectedCourse === course.id ? '#1a1a1a' : 'white',
                        color: selectedCourse === course.id ? 'white' : '#666',
                        borderRadius: 10,
                        cursor: 'pointer',
                        fontWeight: selectedCourse === course.id ? 600 : 500,
                        fontSize: 13,
                        whiteSpace: 'nowrap',
                        transition: 'all 0.3s ease',
                        boxShadow: selectedCourse === course.id ? '0 2px 8px rgba(0,0,0,0.15)' : 'none'
                      }}
                      onMouseEnter={e => {
                        if(selectedCourse !== course.id) {
                          e.currentTarget.style.borderColor = '#999';
                          e.currentTarget.style.background = '#fafafa';
                        }
                      }}
                      onMouseLeave={e => {
                        if(selectedCourse !== course.id) {
                          e.currentTarget.style.borderColor = '#e0e0e0';
                          e.currentTarget.style.background = 'white';
                        }
                      }}
                    >
                      <div style={{fontWeight: 600}}>{course.code}</div>
                      <div style={{fontSize: 11, opacity: 0.8, marginTop: 3}}>
                        {course.activities?.length || 0} 活動
                      </div>
                    </button>
                  ))}
                </div>

                {/* Selected course details */}
                {selectedCourse && (() => {
                  const course = courses.find(c => c.id === selectedCourse);
                  if (!course) return null;
                  
                  return (
                    <div>
                      {/* Course info card */}
                      <div style={{
                        padding: 24,
                        background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
                        borderRadius: 16,
                        marginBottom: 24,
                        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #d0d0d0'
                      }}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 16}}>
                          <div>
                            <div style={{fontSize: 22, fontWeight: 700, color: '#1a1a1a', letterSpacing: '-0.5px'}}>{course.name}</div>
                            <div style={{fontSize: 14, color: '#666', marginTop: 6}}>{course.name_en}</div>
                          </div>
                          <div style={{
                            padding: '6px 14px',
                            background: course.course_nature === '必修' ? '#1a1a1a' : '#666',
                            color: 'white',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 600,
                            letterSpacing: '0.5px'
                          }}>
                            {course.course_nature}
                          </div>
                        </div>
                        
                        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16, marginTop: 20}}>
                          <div>
                            <div style={{fontSize: 11, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>授課教師</div>
                            <div style={{fontSize: 14, fontWeight: 600, color: '#1a1a1a'}}>{course.teacher}</div>
                            <div style={{fontSize: 12, color: '#999', marginTop: 2}}>{course.teacher_en}</div>
                          </div>
                          <div>
                            <div style={{fontSize: 11, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>課程類型</div>
                            <div style={{fontSize: 14, fontWeight: 600, color: '#1a1a1a'}}>{course.course_type}</div>
                          </div>
                          <div>
                            <div style={{fontSize: 11, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>學期</div>
                            <div style={{fontSize: 14, fontWeight: 600, color: '#1a1a1a'}}>{course.semester}</div>
                          </div>
                          <div>
                            <div style={{fontSize: 11, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>學分</div>
                            <div style={{fontSize: 14, fontWeight: 600, color: '#1a1a1a'}}>{course.credits} 學分</div>
                          </div>
                        </div>
                        
                        {course.description && (
                          <div style={{marginTop: 20, paddingTop: 20, borderTop: '1px solid #d0d0d0'}}>
                            <div style={{fontSize: 11, color: '#999', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px'}}>課程簡介</div>
                            <div style={{fontSize: 13, color: '#4a4a4a', lineHeight: 1.8}}>{course.description}</div>
                          </div>
                        )}
                      </div>

                      {/* Activities */}
                      <div>
                        <div style={{fontSize: 16, fontWeight: 700, marginBottom: 16, color: '#1a1a1a'}}>
                          🎯 課程活動 <span style={{color: '#999', fontSize: 14, fontWeight: 500}}>({course.activities?.length || 0})</span>
                        </div>
                        
                        {(!course.activities || course.activities.length === 0) ? (
                          <div style={{padding: 50, textAlign: 'center', background: '#fafafa', borderRadius: 12, border: '1px solid #e0e0e0'}}>
                            <div style={{fontSize: 36, marginBottom: 10, opacity: 0.3}}>📝</div>
                            <div style={{color: '#999', fontSize: 14}}>此課程暫無活動</div>
                          </div>
                        ) : (
                          <div style={{display: 'grid', gap: 14}}>
                            {course.activities.map(a => (
                              <div key={a.id} style={{
                                border: '1px solid #e0e0e0',
                                borderRadius: 12,
                                overflow: 'hidden',
                                background: 'white',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                                transition: 'all 0.3s ease',
                                cursor: 'pointer'
                              }}
                              onMouseEnter={e => {
                                e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.12)';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
                                e.currentTarget.style.transform = 'translateY(0)';
                              }}
                              >
                                <div style={{padding: 20}}>
                                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12}}>
                                    <div style={{flex: 1}}>
                                      <div style={{fontSize: 16, fontWeight: 700, color: '#1a1a1a', marginBottom: 8}}>
                                        {a.title}
                                      </div>
                                      <div style={{display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center'}}>
                                        <span style={{
                                          fontSize: 11,
                                          padding: '4px 10px',
                                          background: '#f0f0f0',
                                          color: '#333',
                                          borderRadius: 6,
                                          fontWeight: 600,
                                          letterSpacing: '0.5px',
                                          textTransform: 'uppercase'
                                        }}>
                                          {a.type}
                                        </span>
                                        <span style={{fontSize: 12, color: '#999'}}>
                                          代碼: <strong style={{color: '#666'}}>{a.code}</strong>
                                        </span>
                                        <span style={{fontSize: 12, color: '#999'}}>
                                          👥 <strong style={{color: '#666'}}>{a.stats?.submissions || 0}</strong> 人參與
                                        </span>
                                      </div>
                                    </div>
                                    <div style={{textAlign: 'right', marginLeft: 16}}>
                                      <div style={{fontSize: 10, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>狀態</div>
                                      <div style={{
                                        fontSize: 12,
                                        fontWeight: 700,
                                        padding: '5px 12px',
                                        borderRadius: 8,
                                        background: detectStatus(a) === STATUS.ONGOING ? '#1a1a1a' : 
                                                   detectStatus(a) === STATUS.ENDED ? '#e0e0e0' : '#f5f5f5',
                                        color: detectStatus(a) === STATUS.ONGOING ? 'white' : 
                                               detectStatus(a) === STATUS.ENDED ? '#666' : '#999',
                                        letterSpacing: '0.5px'
                                      }}>
                                        {detectStatus(a)}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <div style={{
                                  padding: '14px 20px',
                                  background: '#fafafa',
                                  borderTop: '1px solid #e8e8e8',
                                  display: 'flex',
                                  justifyContent: 'flex-end'
                                }}>
                                  <button 
                                    className="btn primary" 
                                    onClick={() => { setActivity(a); setStatus(detectStatus(a)) }}
                                    style={{
                                      padding: '10px 24px',
                                      fontSize: 13,
                                      fontWeight: 600,
                                      background: '#1a1a1a',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: 8,
                                      cursor: 'pointer',
                                      transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#333'}
                                    onMouseLeave={e => e.currentTarget.style.background = '#1a1a1a'}
                                  >
                                    進入活動 →
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      ) : (
        <div>
          {/* Back button */}
          <button 
            onClick={() => {setActivity(null); setSelection(null); setTextValue('')}}
            style={{
              marginBottom: 20,
              padding: '10px 18px',
              background: 'white',
              border: '1px solid #d0d0d0',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              color: '#333',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = '#f5f5f5';
              e.currentTarget.style.borderColor = '#999';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'white';
              e.currentTarget.style.borderColor = '#d0d0d0';
            }}
          >
            ← 返回課程列表
          </button>

          <div className="stage-header" style={{
            background: '#1a1a1a',
            padding: 24,
            borderRadius: 16,
            color: 'white',
            marginBottom: 24,
            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
            border: '1px solid #333'
          }}>
            <div>
              <div className="stage-title" style={{color: 'white', fontSize: 22, marginBottom: 10, fontWeight: 700, letterSpacing: '-0.5px'}}>{activity.title}</div>
              <div style={{fontSize: 13, opacity: 0.8}}>
                類型：<strong>{(activity.type||'POLL')}</strong> • 代碼：<strong>{activity.code || activity.id}</strong>
              </div>
            </div>
            <div style={{textAlign:'right', marginTop: 16}}>
              <div style={{fontSize: 10, opacity: 0.7, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '1px'}}>活動狀態</div>
              <div style={{
                display: 'inline-block',
                padding: '8px 16px',
                background: status === STATUS.ONGOING ? 'white' : 'rgba(255,255,255,0.2)',
                color: status === STATUS.ONGOING ? '#1a1a1a' : 'white',
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.5px',
                border: status === STATUS.ONGOING ? 'none' : '1px solid rgba(255,255,255,0.3)'
              }}>
                {status}
              </div>
            </div>
          </div>

          <div style={{marginTop:20}}>
            {renderOptions()}
          </div>

          <div style={{
            marginTop: 24,
            padding: 20,
            background: '#f5f5f5',
            borderRadius: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            border: '1px solid #e0e0e0'
          }}>
            <div>
              <div style={{fontSize: 11, color: '#999', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px'}}>參與統計</div>
              <div style={{fontSize: 24, fontWeight: 700, color: '#1a1a1a'}}>
                {(activity.stats && activity.stats.submissions) || 0} <span style={{fontSize: 14, fontWeight: 500, color: '#666'}}>人次</span>
              </div>
            </div>
            <button 
              className="btn primary" 
              onClick={submit} 
              disabled={status!==STATUS.ONGOING}
              style={{
                padding: '14px 36px',
                fontSize: 15,
                fontWeight: 600,
                background: status===STATUS.ONGOING ? '#1a1a1a' : '#d0d0d0',
                color: status===STATUS.ONGOING ? 'white' : '#999',
                border: 'none',
                borderRadius: 10,
                cursor: status===STATUS.ONGOING ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={e => {
                if(status===STATUS.ONGOING) e.currentTarget.style.background = '#333';
              }}
              onMouseLeave={e => {
                if(status===STATUS.ONGOING) e.currentTarget.style.background = '#1a1a1a';
              }}
            >
              {status===STATUS.ONGOING ? '✓ 提交答案' : '無法提交'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
