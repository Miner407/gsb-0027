import { useEffect, useCallback, useRef } from 'react'
import { CalendarCheck, ArrowLeft, Inbox } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '@/store/useStore'
import LoginForm from '@/components/LoginForm'
import ReservationCard from '@/components/ReservationCard'
import Navbar from '@/components/Navbar'

const tabFilters = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待签到' },
  { key: 'active', label: '使用中' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
  { key: 'expired', label: '已失效' },
]

export default function MyReservations() {
  const user = useStore((s) => s.user)
  const reservations = useStore((s) => s.reservations)
  const statusFilter = useStore((s) => s.statusFilter)
  const setReservations = useStore((s) => s.setReservations)
  const setStatusFilter = useStore((s) => s.setStatusFilter)
  const setSeats = useStore((s) => s.setSeats)
  const selectedAreaId = useStore((s) => s.selectedAreaId)
  const selectedDate = useStore((s) => s.selectedDate)
  const selectedTimeSlotId = useStore((s) => s.selectedTimeSlotId)
  const navigate = useNavigate()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchReservations = useCallback(async () => {
    if (!user) return
    try {
      await fetch('/api/reservations/expire-expired', { method: 'POST' })
      const res = await fetch(`/api/reservations?userId=${user.id}`)
      const json = await res.json()
      if (json.success) setReservations(json.data)
    } catch {
      setReservations([])
    }
  }, [user, setReservations])

  useEffect(() => {
    if (!user) return
    fetchReservations()
    intervalRef.current = setInterval(fetchReservations, 30000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [user, fetchReservations])

  const handleAction = async (action: string, id: number) => {
    try {
      const res = await fetch(`/api/reservations/${id}/${action}`, { method: 'PUT' })
      const json = await res.json()
      if (json.success) {
        await fetchReservations()
        if (action === 'cancel' && selectedAreaId && selectedDate && selectedTimeSlotId) {
          try {
            const seatsRes = await fetch(
              `/api/seats?areaId=${selectedAreaId}&date=${selectedDate}&timeSlotId=${selectedTimeSlotId}`
            )
            const seatsJson = await seatsRes.json()
            if (seatsJson.success) setSeats(seatsJson.data)
          } catch {
            // 忽略座位刷新错误
          }
        }
      } else {
        alert(json.error || '操作失败')
      }
    } catch {
      alert('网络错误')
    }
  }

  const filteredReservations = statusFilter === 'all'
    ? reservations
    : reservations.filter((r) => r.status === statusFilter)

  if (!user) {
    return (
      <div>
        <Navbar />
        <LoginForm />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <Navbar />

      <div className="container max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-xl font-serif font-bold text-primary">我的预约</h1>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {tabFilters.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === tab.key
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredReservations.length > 0 ? (
          <div className="space-y-3">
            {filteredReservations.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onAction={handleAction}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <Inbox className="w-16 h-16 mx-auto mb-4 text-gray-200" />
            <p className="text-gray-400 text-lg">暂无预约记录</p>
            <p className="text-gray-300 text-sm mt-1">去座位大厅选择一个座位吧</p>
          </div>
        )}
      </div>

      <button
        onClick={() => navigate('/')}
        className="fixed bottom-8 right-8 flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white shadow-lg hover:shadow-xl hover:bg-primary-700 transition-all"
      >
        <ArrowLeft className="w-4 h-4" />
        返回座位大厅
      </button>
    </div>
  )
}
