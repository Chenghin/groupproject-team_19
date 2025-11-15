// frontend/pages/admin/activities.js
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import { ArrowLeft, Trash2, Eye } from 'lucide-react'

export default function AdminActivities() {
  const router = useRouter()
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchActivities()
  }, [])

  const fetchActivities = async () => {
    setLoading(true)
    try {
      const res = await axios.get('http://localhost:4000/api/admin/activities', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      setActivities(res.data.activities || [])
    } catch (error) {
      console.error(error)
      if (error.response?.status === 401) {
        router.push('/admin/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (activityId) => {
    if (!confirm('确定删除此活动？此操作不可恢复。')) return
    try {
      await axios.delete(`http://localhost:4000/api/admin/activities/${activityId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('删除成功')
      fetchActivities()
    } catch (error) {
      alert('删除失败：' + (error.response?.data?.error || error.message))
    }
  }

  const getActivityTypeName = (type) => {
    const types = {
      'POLL': '投票',
      'QUIZ': '测验',
      'SHORT_ANSWER': '简答题',
      'WORDCLOUD': '词云'
    }
    return types[type] || type
  }

  return (
    <div style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', background: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/admin/dashboard')} className="btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft className="h-4 w-4" /> 返回
          </button>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 'bold' }}>活动管理</h1>
        </div>
      </div>

      {/* Activities Table */}
      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>加载中...</div>
        ) : activities.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>暂无活动</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>活动码</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>标题</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>类型</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>课程</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>状态</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>提交数</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>创建时间</th>
                <th style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: '#374151' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr key={activity.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 500 }}>{activity.code}</td>
                  <td style={{ padding: '12px', fontWeight: 500 }}>{activity.title}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: 12, fontSize: 12, background: '#f3f4f6', color: '#374151' }}>
                      {getActivityTypeName(activity.type)}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: '#666' }}>{activity.course_id || '-'}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      padding: '4px 12px', 
                      borderRadius: 12, 
                      fontSize: 12, 
                      background: activity.live ? '#dcfce7' : '#f3f4f6',
                      color: activity.live ? '#166534' : '#666'
                    }}>
                      {activity.live ? '进行中' : '草稿'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{activity.submission_count || 0}</td>
                  <td style={{ padding: '12px', color: '#666', fontSize: 14 }}>{new Date(activity.created_at).toLocaleString('zh-CN')}</td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => router.push(`/teacher/activity/${activity.id}`)} className="btn" style={{ padding: '6px 12px', fontSize: 14 }}>
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(activity.id)} className="btn" style={{ padding: '6px 12px', fontSize: 14, color: '#dc2626' }}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
