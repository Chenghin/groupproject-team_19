// frontend/pages/admin/courses.js
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import { ArrowLeft, Plus, Edit2, Trash2, Save, X } from 'lucide-react'

export default function AdminCourses() {
  const router = useRouter()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [formData, setFormData] = useState({ id: '', name: '', description: '' })

  useEffect(() => {
    fetchCourses()
  }, [])

  const fetchCourses = async () => {
    setLoading(true)
    try {
      const res = await axios.get('http://localhost:4000/api/admin/courses', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      setCourses(res.data.courses || [])
    } catch (error) {
      console.error(error)
      if (error.response?.status === 401) {
        router.push('/admin/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    if (!formData.id || !formData.name) {
      alert('请填写课程ID和名称')
      return
    }
    try {
      await axios.post('http://localhost:4000/api/admin/courses', formData, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('添加成功')
      setShowAddModal(false)
      setFormData({ id: '', name: '', description: '' })
      fetchCourses()
    } catch (error) {
      alert('添加失败：' + (error.response?.data?.error || error.message))
    }
  }

  const handleUpdate = async () => {
    try {
      await axios.put(`http://localhost:4000/api/admin/courses/${editingCourse.id}`, formData, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('更新成功')
      setEditingCourse(null)
      setFormData({ id: '', name: '', description: '' })
      fetchCourses()
    } catch (error) {
      alert('更新失败：' + (error.response?.data?.error || error.message))
    }
  }

  const handleDelete = async (courseId) => {
    if (!confirm('确定删除此课程？这将删除所有相关活动。')) return
    try {
      await axios.delete(`http://localhost:4000/api/admin/courses/${courseId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('删除成功')
      fetchCourses()
    } catch (error) {
      alert('删除失败：' + (error.response?.data?.error || error.message))
    }
  }

  const startEdit = (course) => {
    setEditingCourse(course)
    setFormData({ id: course.id, name: course.name, description: course.description || '' })
  }

  return (
    <div style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', background: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/admin/dashboard')} className="btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft className="h-4 w-4" /> 返回
          </button>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 'bold' }}>课程管理</h1>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus className="h-4 w-4" /> 添加课程
        </button>
      </div>

      {/* Courses Table */}
      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>加载中...</div>
        ) : courses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>暂无课程</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>课程ID</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>课程名称</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>描述</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>活动数</th>
                <th style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: '#374151' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px' }}>{course.id}</td>
                  <td style={{ padding: '12px', fontWeight: 500 }}>{course.name}</td>
                  <td style={{ padding: '12px', color: '#666' }}>{course.description || '-'}</td>
                  <td style={{ padding: '12px' }}>{course.activity_count || 0}</td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => startEdit(course)} className="btn" style={{ padding: '6px 12px', fontSize: 14 }}>
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(course.id)} className="btn" style={{ padding: '6px 12px', fontSize: 14, color: '#dc2626' }}>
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

      {/* Add Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 'bold' }}>添加课程</h2>
              <button onClick={() => { setShowAddModal(false); setFormData({ id: '', name: '', description: '' }) }} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>课程ID *</label>
                <input type="text" value={formData.id} onChange={(e) => setFormData({ ...formData, id: e.target.value })} placeholder="例如: c1" style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>课程名称 *</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="例如: 互动系统设计" style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>描述</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="课程描述..." rows={3} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button onClick={handleAdd} className="btn primary" style={{ flex: 1 }}>
                  <Save className="h-4 w-4" style={{ marginRight: 6 }} /> 保存
                </button>
                <button onClick={() => { setShowAddModal(false); setFormData({ id: '', name: '', description: '' }) }} className="btn" style={{ flex: 1 }}>取消</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingCourse && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 'bold' }}>编辑课程</h2>
              <button onClick={() => { setEditingCourse(null); setFormData({ id: '', name: '', description: '' }) }} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>课程ID</label>
                <input type="text" value={formData.id} disabled style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8, background: '#f3f4f6' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>课程名称 *</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>描述</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button onClick={handleUpdate} className="btn primary" style={{ flex: 1 }}>
                  <Save className="h-4 w-4" style={{ marginRight: 6 }} /> 更新
                </button>
                <button onClick={() => { setEditingCourse(null); setFormData({ id: '', name: '', description: '' }) }} className="btn" style={{ flex: 1 }}>取消</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
