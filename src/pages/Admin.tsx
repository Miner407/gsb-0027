import { useEffect, useState, useCallback } from 'react'
import {
  Settings,
  Calendar,
  Building2,
  MapPin,
  Filter,
  User,
  Search,
  AlertTriangle,
  Ban,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  BarChart3
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore, { type Reservation, type Floor } from '@/store/useStore'
import Navbar from '@/components/Navbar'
import LoginForm from '@/components/LoginForm'

interface AdminStats {
  total: number
  byStatus: { status: string; count: number }[]
  blacklistedUsers: { id: number; username: string; expired_count: number }[]
}

const statusOptions = [
  { key: 'all', label: '全部状态' },
  { key: 'pending', label: '待签到' },
  { key: 'active', label: '使用中' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
  { key: 'expired', label: '已失效' },
]

const statusColorMap: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: 'bg-amber-50', text: 'text-amber-700', label: '待签到' },
  active: { bg: 'bg-blue-50', text: 'text-blue-700', label: '使用中' },
  completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: '已完成' },
  cancelled: { bg: 'bg-gray-50', text: 'text-gray-600', label: '已取消' },
  expired: { bg: 'bg-red-50', text: 'text-red-700', label: '已失效' },
}

export default function Admin() {
  const user = useStore((s) => s.user)
  const navigate = useNavigate()

  const [reservations, setReservations] = useState<Reservation[]>([])
  const [floors, setFloors] = useState<Floor[]>([])
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    floorId: '',
    areaId: '',
    status: 'all',
    username: '',
  })

  const isAdmin = user?.username === 'admin'

  const fetchReservations = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.date) params.append('date', filters.date)
      if (filters.floorId) params.append('floorId', filters.floorId)
      if (filters.areaId) params.append('areaId', filters.areaId)
      if (filters.status && filters.status !== 'all') params.append('status', filters.status)
      if (filters.username) params.append('username', filters.username)

      const res = await fetch(`/api/admin/reservations?${params.toString()}`, {
        headers: { 'x-admin-username': 'admin' }
      })
      const json = await res.json()
      if (json.success) {
        setReservations(json.data)
      }
    } catch {
      setReservations([])
    } finally {
      setLoading(false)
    }
  }, [filters, isAdmin])

  const fetchFloors = useCallback(async () => {
    if (!isAdmin) return
    try {
      const res = await fetch('/api/admin/floors', {
        headers: { 'x-admin-username': 'admin' }
      })
      const json = await res.json()
      if (json.success) {
        setFloors(json.data)
      }
    } catch {
      setFloors([])
    }
  }, [isAdmin])

  const fetchStats = useCallback(async () => {
    if (!isAdmin) return
    try {
      const res = await fetch(`/api/admin/stats?date=${filters.date}`, {
        headers: { 'x-admin-username': 'admin' }
      })
      const json = await res.json()
      if (json.success) {
        setStats(json.data)
      }
    } catch {
      setStats(null)
    }
  }, [filters.date, isAdmin])

  useEffect(() => {
    if (!isAdmin) {
      if (user) navigate('/')
      return
    }
    fetchFloors()
  }, [isAdmin, user, navigate, fetchFloors])

  useEffect(() => {
    if (isAdmin) {
      fetchReservations()
      fetchStats()
    }
  }, [filters, isAdmin, fetchReservations, fetchStats])

  const handleExpire = async (id: number) => {
    if (!confirm('确定要将此预约标记为过期吗？')) return
    setActionLoading(id)
    try {
      const res = await fetch(`/api/admin/reservations/${id}/expire`, {
        method: 'PUT',
        headers: { 'x-admin-username': 'admin' }
      })
      const json = await res.json()
      if (json.success) {
        await fetchReservations()
        await fetchStats()
      } else {
        alert(json.error || '操作失败')
      }
    } catch {
      alert('网络错误')
    } finally {
      setActionLoading(null)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleFloorChange = (floorId: string) => {
    setFilters(prev => ({ ...prev, floorId, areaId: '' }))
  }

  const selectedFloor = floors.find(f => f.id === Number(filters.floorId))

  const formatTime = (t: string | null) => {
    if (!t) return '-'
    return new Date(t).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-3.5 h-3.5" />
      case 'active': return <CheckCircle2 className="w-3.5 h-3.5" />
      case 'completed': return <CheckCircle2 className="w-3.5 h-3.5" />
      case 'cancelled': return <XCircle className="w-3.5 h-3.5" />
      case 'expired': return <AlertTriangle className="w-3.5 h-3.5" />
      default: return null
    }
  }

  if (!user) {
    return (
      <div>
        <Navbar />
        <LoginForm />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#f5f7fa]">
        <Navbar />
        <div className="container max-w-3xl mx-auto px-4 py-16">
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <Ban className="w-16 h-16 mx-auto mb-4 text-red-300" />
            <h2 className="text-xl font-bold text-gray-800 mb-2">无访问权限</h2>
            <p className="text-gray-500 mb-6">您需要使用管理员账号登录才能访问此页面</p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <Navbar />

      <div className="container max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Settings className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-serif font-bold text-primary">预约管理中心</h1>
            <p className="text-sm text-gray-500">管理和查看所有预约记录</p>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                <BarChart3 className="w-4 h-4" />
                今日预约
              </div>
              <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-amber-600 text-sm mb-1">
                <Clock className="w-4 h-4" />
                待签到
              </div>
              <div className="text-2xl font-bold text-amber-600">
                {stats.byStatus.find(s => s.status === 'pending')?.count || 0}
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-blue-600 text-sm mb-1">
                <CheckCircle2 className="w-4 h-4" />
                使用中
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {stats.byStatus.find(s => s.status === 'active')?.count || 0}
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-red-600 text-sm mb-1">
                <AlertCircle className="w-4 h-4" />
                已失效
              </div>
              <div className="text-2xl font-bold text-red-600">
                {stats.byStatus.find(s => s.status === 'expired')?.count || 0}
              </div>
            </div>
          </div>
        )}

        {stats?.blacklistedUsers && stats.blacklistedUsers.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2 text-red-700 font-medium mb-2">
              <Ban className="w-5 h-5" />
              今日黑名单用户（累计2次超时失效）
            </div>
            <div className="flex flex-wrap gap-2">
              {stats.blacklistedUsers.map(u => (
                <span key={u.id} className="px-3 py-1 bg-white rounded-full text-sm text-red-600 border border-red-200">
                  {u.username} ({u.expired_count}次)
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">筛选条件</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">日期</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => handleFilterChange('date', e.target.value)}
                  className="bg-transparent text-sm text-gray-700 outline-none flex-1"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">楼层</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Building2 className="w-4 h-4 text-gray-400" />
                <select
                  value={filters.floorId}
                  onChange={(e) => handleFloorChange(e.target.value)}
                  className="bg-transparent text-sm text-gray-700 outline-none flex-1 cursor-pointer"
                >
                  <option value="">全部楼层</option>
                  {floors.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">区域</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                <select
                  value={filters.areaId}
                  onChange={(e) => handleFilterChange('areaId', e.target.value)}
                  className="bg-transparent text-sm text-gray-700 outline-none flex-1 cursor-pointer"
                  disabled={!filters.floorId}
                >
                  <option value="">全部区域</option>
                  {selectedFloor?.areas.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">状态</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="bg-transparent text-sm text-gray-700 outline-none flex-1 cursor-pointer"
                >
                  {statusOptions.map(opt => (
                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">用户名</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Search className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.username}
                  onChange={(e) => handleFilterChange('username', e.target.value)}
                  placeholder="搜索用户名"
                  className="bg-transparent text-sm text-gray-700 outline-none flex-1"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800">预约记录</h2>
            <button
              onClick={() => { fetchReservations(); fetchStats() }}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-3 border-primary/20 border-t-accent rounded-full animate-spin" />
            </div>
          ) : reservations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">用户</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">座位</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">区域</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">日期</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">时间段</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">状态</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">时间记录</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-gray-500">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => {
                    const statusConfig = statusColorMap[r.status] || statusColorMap.pending
                    return (
                      <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                              {r.username?.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-800">{r.username}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-700 font-medium">{r.seat_label}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          <div>{r.floor_name}</div>
                          <div className="text-xs text-gray-400">{r.area_name}</div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">{r.date}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">{r.time_slot_label}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
                            {getStatusIcon(r.status)}
                            {statusConfig.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-500">
                          <div>预约: {formatTime(r.created_at)}</div>
                          {r.checkin_at && <div>签到: {formatTime(r.checkin_at)}</div>}
                          {r.checkout_at && <div>签退: {formatTime(r.checkout_at)}</div>}
                          {r.cancelled_at && <div>取消: {formatTime(r.cancelled_at)}</div>}
                          {r.status === 'expired' && r.expire_reason && (
                            <div className="text-red-500">原因: {r.expire_reason}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {r.status === 'pending' && (
                            <button
                              onClick={() => handleExpire(r.id)}
                              disabled={actionLoading === r.id}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {actionLoading === r.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Ban className="w-3.5 h-3.5" />
                              )}
                              标记过期
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-20 text-gray-400">
              <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暂无符合条件的预约记录</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
