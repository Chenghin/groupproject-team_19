// frontend/pages/admin/users.js
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import { ArrowLeft, UserPlus, Edit2, Ban, CheckCircle, Trash2, Save, X } from 'lucide-react'

export default function AdminUsers() {
  const router = useRouter()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [formData, setFormData] = useState({ username: '', password: '', role: 'user' })

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await axios.get('http://localhost:4000/api/admin/users', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      setUsers(res.data.users || [])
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
    if (!formData.username || !formData.password) {
      alert('请填写用户名和密码')
      return
    }
    try {
      await axios.post('http://localhost:4000/api/admin/users', formData, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('添加成功')
      setShowAddModal(false)
      setFormData({ username: '', password: '', role: 'user' })
      fetchUsers()
    } catch (error) {
      alert('添加失败：' + (error.response?.data?.error || error.message))
    }
  }

  const handleUpdate = async () => {
    try {
      const payload = { role: formData.role }
      if (formData.password) {
        payload.password = formData.password
      }
      await axios.put(`http://localhost:4000/api/admin/users/${editingUser.id}`, payload, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('更新成功')
      setEditingUser(null)
      setFormData({ username: '', password: '', role: 'user' })
      fetchUsers()
    } catch (error) {
      alert('更新失败：' + (error.response?.data?.error || error.message))
    }
  }

  const handleToggleStatus = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'banned' : 'active'
    try {
      await axios.patch(`http://localhost:4000/api/admin/users/${userId}/status`, 
        { status: newStatus },
        { headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }}
      )
      alert(newStatus === 'banned' ? '用户已封禁' : '用户已激活')
      fetchUsers()
    } catch (error) {
      alert('操作失败：' + (error.response?.data?.error || error.message))
    }
  }

  const handleDelete = async (userId) => {
    if (!confirm('确定删除此用户？此操作不可恢复。')) return
    try {
      await axios.delete(`http://localhost:4000/api/admin/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
      })
      alert('删除成功')
      fetchUsers()
    } catch (error) {
      alert('删除失败：' + (error.response?.data?.error || error.message))
    }
  }

  const startEdit = (user) => {
    setEditingUser(user)
    setFormData({ username: user.username, password: '', role: user.role })
  }

  return (
    <div style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', background: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/admin/dashboard')} className="btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft className="h-4 w-4" /> 返回
          </button>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 'bold' }}>用户管理</h1>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <UserPlus className="h-4 w-4" /> 添加用户
        </button>
      </div>

      {/* Users Table */}
      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>加载中...</div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>暂无用户</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>用户名</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>角色</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>状态</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>创建时间</th>
                <th style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: '#374151' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px', fontWeight: 500 }}>{user.username}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      padding: '4px 12px', 
                      borderRadius: 12, 
                      fontSize: 12, 
                      background: user.role === 'admin' ? '#dbeafe' : '#f3f4f6',
                      color: user.role === 'admin' ? '#1e40af' : '#374151'
                    }}>
                      {user.role === 'admin' ? '管理员' : '普通用户'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      padding: '4px 12px', 
                      borderRadius: 12, 
                      fontSize: 12, 
                      background: user.status === 'active' ? '#dcfce7' : '#fee2e2',
                      color: user.status === 'active' ? '#166534' : '#991b1b'
                    }}>
                      {user.status === 'active' ? '正常' : '封禁'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: '#666' }}>{new Date(user.created_at).toLocaleString('zh-CN')}</td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => startEdit(user)} className="btn" style={{ padding: '6px 12px', fontSize: 14 }}>
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleToggleStatus(user.id, user.status)} 
                        className="btn" 
                        style={{ padding: '6px 12px', fontSize: 14, color: user.status === 'active' ? '#dc2626' : '#16a34a' }}
                        disabled={user.role === 'admin'}
                      >
                        {user.status === 'active' ? <Ban className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </button>
                      <button 
                        onClick={() => handleDelete(user.id)} 
                        className="btn" 
                        style={{ padding: '6px 12px', fontSize: 14, color: '#dc2626' }}
                        disabled={user.role === 'admin'}
                      >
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
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 'bold' }}>添加用户</h2>
              <button onClick={() => { setShowAddModal(false); setFormData({ username: '', password: '', role: 'user' }) }} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>用户名 *</label>
                <input type="text" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} placeholder="用户名" style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>密码 *</label>
                <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="密码" style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>角色</label>
                <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }}>
                  <option value="user">普通用户</option>
                  <option value="admin">管理员</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button onClick={handleAdd} className="btn primary" style={{ flex: 1 }}>
                  <Save className="h-4 w-4" style={{ marginRight: 6 }} /> 保存
                </button>
                <button onClick={() => { setShowAddModal(false); setFormData({ username: '', password: '', role: 'user' }) }} className="btn" style={{ flex: 1 }}>取消</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 'bold' }}>编辑用户</h2>
              <button onClick={() => { setEditingUser(null); setFormData({ username: '', password: '', role: 'user' }) }} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>用户名</label>
                <input type="text" value={formData.username} disabled style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8, background: '#f3f4f6' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>新密码（留空则不修改）</label>
                <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="留空则不修改密码" style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>角色</label>
                <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} style={{ width: '100%', padding: 10, border: '1px solid #d1d5db', borderRadius: 8 }} disabled={editingUser.role === 'admin'}>
                  <option value="user">普通用户</option>
                  <option value="admin">管理员</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button onClick={handleUpdate} className="btn primary" style={{ flex: 1 }}>
                  <Save className="h-4 w-4" style={{ marginRight: 6 }} /> 更新
                </button>
                <button onClick={() => { setEditingUser(null); setFormData({ username: '', password: '', role: 'user' }) }} className="btn" style={{ flex: 1 }}>取消</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
