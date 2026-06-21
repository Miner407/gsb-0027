import { useState } from 'react'
import { LogIn, LogOut, XCircle, Clock, CheckCircle2, XCircle as XCircleGray, AlertTriangle } from 'lucide-react'
import type { Reservation } from '@/store/useStore'

interface ReservationCardProps {
  reservation: Reservation
  onAction: (action: string, id: number) => void
}

const statusMap: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  pending: {
    label: '待签到',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-l-amber-400',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  active: {
    label: '使用中',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-l-blue-400',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  completed: {
    label: '已完成',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-l-emerald-400',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  cancelled: {
    label: '已取消',
    color: 'text-gray-500',
    bg: 'bg-gray-50',
    border: 'border-l-gray-400',
    icon: <XCircleGray className="w-3.5 h-3.5" />,
  },
  expired: {
    label: '已失效',
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-l-red-400',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
  },
}

export default function ReservationCard({ reservation, onAction }: ReservationCardProps) {
  const [loading, setLoading] = useState(false)
  const config = statusMap[reservation.status] || statusMap.pending

  const handleAction = async (action: string) => {
    setLoading(true)
    await onAction(action, reservation.id)
    setLoading(false)
  }

  const formatTime = (t: string | null) => {
    if (!t) return '-'
    return new Date(t).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div
      className={`bg-white rounded-xl shadow-sm hover:shadow-md transition-all border-l-4 ${config.border} p-5 animate-fade-in`}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg font-bold text-gray-800">{reservation.seat_label}</span>
            <span className="text-sm text-gray-400">·</span>
            <span className="text-sm text-gray-500">{reservation.area_name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{reservation.date}</span>
            <span className="text-gray-300">|</span>
            <span>{reservation.time_slot_label}</span>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.color}`}
        >
          {config.icon}
          {config.label}
        </span>
      </div>

      <div className="space-y-1.5 mb-3">
        <div className="flex flex-wrap gap-4 text-xs text-gray-400">
          <span>预约: {formatTime(reservation.created_at)}</span>
          {reservation.checkin_at && <span>签到: {formatTime(reservation.checkin_at)}</span>}
          {reservation.checkout_at && <span>签退: {formatTime(reservation.checkout_at)}</span>}
          {reservation.cancelled_at && <span>取消: {formatTime(reservation.cancelled_at)}</span>}
        </div>
        {reservation.status === 'expired' && reservation.expire_reason && (
          <div className="flex items-center gap-1.5 text-xs text-red-500 bg-red-50 px-2 py-1 rounded inline-block">
            <AlertTriangle className="w-3 h-3" />
            失效原因: {reservation.expire_reason}
          </div>
        )}
      </div>

      {(reservation.status === 'pending' || reservation.status === 'active') && (
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          {reservation.status === 'pending' && (
            <>
              <button
                onClick={() => handleAction('checkin')}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                签到
              </button>
              <button
                onClick={() => handleAction('cancel')}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gray-50 text-gray-600 text-sm font-medium hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                取消
              </button>
            </>
          )}
          {reservation.status === 'active' && (
            <button
              onClick={() => handleAction('checkout')}
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-sm font-medium hover:bg-amber-100 transition-colors disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              签退
            </button>
          )}
        </div>
      )}
    </div>
  )
}
