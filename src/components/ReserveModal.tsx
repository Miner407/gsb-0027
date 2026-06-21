import { useState } from 'react'
import { CalendarClock, CheckCircle, AlertCircle } from 'lucide-react'
import useStore from '@/store/useStore'

export default function ReserveModal() {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const user = useStore((s) => s.user)
  const reserveModalSeat = useStore((s) => s.reserveModalSeat)
  const setReserveModalSeat = useStore((s) => s.setReserveModalSeat)
  const selectedDate = useStore((s) => s.selectedDate)
  const selectedTimeSlotId = useStore((s) => s.selectedTimeSlotId)
  const timeSlots = useStore((s) => s.timeSlots)
  const setSeats = useStore((s) => s.setSeats)
  const floors = useStore((s) => s.floors)
  const selectedFloorId = useStore((s) => s.selectedFloorId)
  const selectedAreaId = useStore((s) => s.selectedAreaId)

  if (!reserveModalSeat || !user) return null

  const timeSlot = timeSlots.find((t) => t.id === selectedTimeSlotId)
  const currentFloor = floors.find((f) => f.id === selectedFloorId)
  const currentArea = currentFloor?.areas.find((a) => a.id === selectedAreaId)

  const handleClose = () => {
    if (!submitting) {
      setMessage(null)
      setReserveModalSeat(null)
    }
  }

  const handleConfirm = async () => {
    if (!selectedTimeSlotId) {
      setMessage({ type: 'error', text: '请先选择时间段' })
      return
    }
    setSubmitting(true)
    setMessage(null)
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          seatId: reserveModalSeat.id,
          timeSlotId: selectedTimeSlotId,
          date: selectedDate,
        }),
      })
      const json = await res.json()
      if (json.success) {
        setMessage({ type: 'success', text: '预约成功！' })
        setTimeout(async () => {
          const seatsRes = await fetch(
            `/api/seats?areaId=${selectedAreaId}&date=${selectedDate}&timeSlotId=${selectedTimeSlotId}`
          )
          const seatsJson = await seatsRes.json()
          if (seatsJson.success) setSeats(seatsJson.data)
          setReserveModalSeat(null)
          setMessage(null)
        }, 800)
      } else {
        let errorText = json.error || '预约失败，请重试'
        if (json.code === 'BLACKLISTED') {
          errorText = json.error
        }
        setMessage({ type: 'error', text: errorText })
      }
    } catch {
      setMessage({ type: 'error', text: '网络错误，请检查连接' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <CalendarClock className="w-5 h-5 text-accent" />
          </div>
          <h2 className="text-xl font-serif font-bold text-primary">确认预约</h2>
        </div>

        <div className="space-y-3 mb-6 bg-gray-50 rounded-xl p-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">座位</span>
            <span className="font-medium text-gray-800">{reserveModalSeat.label}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">区域</span>
            <span className="font-medium text-gray-800">{currentArea?.name || '-'}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">日期</span>
            <span className="font-medium text-gray-800">{selectedDate}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">时间段</span>
            <span className="font-medium text-gray-800">{timeSlot?.label || '-'}</span>
          </div>
        </div>

        {message && (
          <div
            className={`flex items-center gap-2 p-3 rounded-lg mb-4 text-sm animate-fade-in ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {message.text}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleClose}
            disabled={submitting}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={submitting || !!message?.type}
            className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-600 text-white font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? '预约中...' : '确认预约'}
          </button>
        </div>
      </div>
    </div>
  )
}
