import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [adminUser, setAdminUser] = useState(null);
  
  // 设置编辑
  const [editingKey, setEditingKey] = useState('');
  const [editingValue, setEditingValue] = useState('');

  useEffect(() => {
    // 检查登录状态
    const token = localStorage.getItem('admin_token');
    const user = localStorage.getItem('admin_user');
    
    if (!token || !user) {
      router.push('/admin/login');
      return;
    }
    
    setAdminUser(JSON.parse(user));
    loadData(token);
  }, []);

  const loadData = async (token) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      // 加载统计数据
      const statsRes = await axios.get('http://localhost:4000/api/admin/stats', { headers });
      setStats(statsRes.data.stats);
      
      // 加载用户列表
      const usersRes = await axios.get('http://localhost:4000/api/admin/users', { headers });
      setUsers(usersRes.data.users);
      
      // 加载系统设置
      const settingsRes = await axios.get('http://localhost:4000/api/admin/settings', { headers });
      setSettings(settingsRes.data.settings);
      
      setLoading(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    router.push('/admin/login');
  };

  const handleUserStatusChange = async (userId, newStatus) => {
    const token = localStorage.getItem('admin_token');
    try {
      await axios.put(
        `http://localhost:4000/api/admin/users/${userId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // 刷新用户列表
      const usersRes = await axios.get('http://localhost:4000/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(usersRes.data.users);
      alert('用户状态已更新');
    } catch (err) {
      alert('更新失败：' + (err.response?.data?.error || err.message));
    }
  };

  const handleUpdateSetting = async () => {
    if (!editingKey) return;
    
    const token = localStorage.getItem('admin_token');
    try {
      await axios.put(
        'http://localhost:4000/api/admin/settings',
        { key: editingKey, value: editingValue },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // 刷新设置
      const settingsRes = await axios.get('http://localhost:4000/api/admin/settings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSettings(settingsRes.data.settings);
      setEditingKey('');
      setEditingValue('');
      alert('设置已更新');
    } catch (err) {
      alert('更新失败：' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '18px', color: '#666' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      {/* 顶部导航栏 */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #e0e0e0',
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#1a1a1a' }}>
            管理员后台
          </h1>
          <Link href="/" style={{ fontSize: '14px', color: '#667eea', textDecoration: 'none' }}>
            返回首页
          </Link>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '14px', color: '#666' }}>
            {adminUser?.username} (管理员)
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 16px',
              background: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            退出登录
          </button>
        </div>
      </div>

      <div style={{ padding: '24px' }}>
        {/* 标签页切换 */}
        <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', borderBottom: '2px solid #e0e0e0' }}>
          {['overview', 'users', 'settings'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 24px',
                background: activeTab === tab ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === tab ? '2px solid #667eea' : '2px solid transparent',
                marginBottom: '-2px',
                cursor: 'pointer',
                fontSize: '15px',
                fontWeight: activeTab === tab ? '600' : '400',
                color: activeTab === tab ? '#667eea' : '#666'
              }}
            >
              {tab === 'overview' && '系统概览'}
              {tab === 'users' && '用户管理'}
              {tab === 'settings' && '系统设置'}
            </button>
          ))}
        </div>

        {/* 系统概览 */}
        {activeTab === 'overview' && stats && (
          <div>
            {/* 统计卡片 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
              <div onClick={() => router.push('/admin/courses')}>
                <StatCard title="课程数量" value={stats.courses} color="#4caf50" clickable />
              </div>
              <div onClick={() => router.push('/admin/users')}>
                <StatCard title="活跃用户" value={stats.activeUsers} color="#2196f3" clickable />
              </div>
              <div onClick={() => router.push('/admin/activities')}>
                <StatCard title="总活动数" value={stats.totalActivities} color="#ff9800" clickable />
              </div>
              <StatCard title="进行中活动" value={stats.liveActivities} color="#f44336" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
              <StatCard title="总提交数" value={stats.totalSubmissions} color="#9c27b0" />
              <StatCard title="24h活动" value={stats.recentSubmissions} color="#00bcd4" />
              <StatCard title="活动类型" value={stats.activityTypes?.length || 0} color="#607d8b" />
              <StatCard title="学校数" value={stats.schoolDistribution?.length || 0} color="#795548" />
            </div>

            {/* 学校分布 */}
            <div style={{ background: 'white', padding: '24px', borderRadius: '12px', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>学校分布</h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {stats.schoolDistribution?.map(school => (
                  <div key={school.school} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px',
                    background: '#f9f9f9',
                    borderRadius: '8px'
                  }}>
                    <span style={{ fontWeight: '500' }}>{school.school}</span>
                    <span style={{ color: '#666' }}>{school.count} 人</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 活动类型分布 */}
            <div style={{ background: 'white', padding: '24px', borderRadius: '12px' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>活动类型分布</h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {stats.activityTypes?.map(type => (
                  <div key={type.type} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px',
                    background: '#f9f9f9',
                    borderRadius: '8px'
                  }}>
                    <span style={{ fontWeight: '500' }}>{type.type}</span>
                    <span style={{ color: '#666' }}>{type.count} 个</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 用户管理 */}
        {activeTab === 'users' && (
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: '600' }}>用户列表</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e0e0e0' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#666' }}>用户名</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#666' }}>角色</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#666' }}>状态</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#666' }}>创建时间</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '14px', fontWeight: '600', color: '#666' }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '12px' }}>{user.username}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        padding: '4px 12px',
                        background: user.role === 'admin' ? '#e3f2fd' : '#f3e5f5',
                        color: user.role === 'admin' ? '#1976d2' : '#7b1fa2',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}>
                        {user.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        padding: '4px 12px',
                        background: user.status === 'active' ? '#e8f5e9' : '#ffebee',
                        color: user.status === 'active' ? '#388e3c' : '#d32f2f',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}>
                        {user.status === 'active' ? '正常' : '已封禁'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '14px', color: '#666' }}>
                      {new Date(user.created_at).toLocaleString('zh-CN')}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => handleUserStatusChange(
                            user.id,
                            user.status === 'active' ? 'banned' : 'active'
                          )}
                          style={{
                            padding: '6px 14px',
                            background: user.status === 'active' ? '#f44336' : '#4caf50',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '13px'
                          }}
                        >
                          {user.status === 'active' ? '封禁' : '激活'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 系统设置 */}
        {activeTab === 'settings' && (
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: '600' }}>系统设置</h3>
            
            {/* 当前设置列表 */}
            <div style={{ marginBottom: '30px' }}>
              {Object.entries(settings).map(([key, value]) => (
                <div key={key} style={{
                  padding: '16px',
                  background: '#f9f9f9',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '4px' }}>{key}</div>
                    <div style={{ fontSize: '14px', color: '#666', fontFamily: 'monospace' }}>
                      {key === 'github_token' && value ? '••••••••••••' : value || '(未设置)'}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setEditingKey(key);
                      setEditingValue(value || '');
                    }}
                    style={{
                      padding: '6px 14px',
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    编辑
                  </button>
                </div>
              ))}
            </div>

            {/* 编辑设置表单 */}
            <div style={{
              padding: '20px',
              background: '#f0f4ff',
              borderRadius: '8px',
              border: '1px solid #d0d8ff'
            }}>
              <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600' }}>
                {editingKey ? '编辑设置' : '添加新设置'}
              </h4>
              <div style={{ display: 'grid', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>
                    配置项名称
                  </label>
                  <input
                    type="text"
                    value={editingKey}
                    onChange={(e) => setEditingKey(e.target.value)}
                    placeholder="例如: github_token"
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>
                    配置值
                  </label>
                  <input
                    type="text"
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    placeholder="请输入配置值"
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={handleUpdateSetting}
                    disabled={!editingKey}
                    style={{
                      padding: '10px 20px',
                      background: editingKey ? '#4caf50' : '#ccc',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: editingKey ? 'pointer' : 'not-allowed',
                      fontSize: '14px',
                      fontWeight: '500'
                    }}
                  >
                    保存设置
                  </button>
                  <button
                    onClick={() => {
                      setEditingKey('');
                      setEditingValue('');
                    }}
                    style={{
                      padding: '10px 20px',
                      background: 'white',
                      color: '#666',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 统计卡片组件
function StatCard({ title, value, color, clickable }) {
  return (
    <div style={{
      background: 'white',
      padding: '24px',
      borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      borderLeft: `4px solid ${color}`,
      transition: 'transform 0.2s, box-shadow 0.2s',
      ...(clickable && { cursor: 'pointer' })
    }}
    onMouseEnter={(e) => clickable && (e.currentTarget.style.transform = 'translateY(-2px)', e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)')}
    onMouseLeave={(e) => clickable && (e.currentTarget.style.transform = 'translateY(0)', e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)')}
    >
      <div style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>{title}</div>
      <div style={{ fontSize: '32px', fontWeight: 'bold', color: color }}>{value}</div>
      {clickable && <div style={{ fontSize: '12px', color: '#3b82f6', marginTop: '8px' }}>点击查看详情 →</div>}
    </div>
  );
}
