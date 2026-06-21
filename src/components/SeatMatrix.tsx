import { Monitor } from 'lucide-react'
import type { SeatWithStatus } from '@/store/useStore'

interface SeatMatrixProps {
  seats: SeatWithStatus[]
  rowCount: number
  colCount: number
  statusFilter: string
  onSeatClick: (seat: SeatWithStatus) => void
}

const statusConfig: Record<string, { bg: string; border: string; text: string; label: string }> = {
  available: {
    bg: 'bg-emerald-100',
    border: 'border-emerald-400',
    text: 'text-emerald-700',
    label: '空闲',
  },
  pending: {
    bg: 'bg-blue-100',
    border: 'border-blue-400',
    text: 'text-blue-700',
    label: '已预约',
  },
  active: {
    bg: 'bg-amber-100',
    border: 'border-amber-400',
    text: 'text-amber-700',
    label: '使用中',
  },
  expired: {
    bg: 'bg-red-100',
    border: 'border-red-400',
    text: 'text-red-700',
    label: '已失效',
  },
  cancelled: {
    bg: 'bg-gray-100',
    border: 'border-gray-400',
    text: 'text-gray-700',
    label: '已取消',
  },
}

export default function SeatMatrix({ seats, rowCount, colCount, statusFilter, onSeatClick }: SeatMatrixProps) {
  const seatMap = new Map<string, SeatWithStatus>()
  for (const seat of seats) {
    seatMap.set(`${seat.row_num}-${seat.col_num}`, seat)
  }

  const filteredSeats = (seat: SeatWithStatus | undefined) => {
    if (!seat) return false
    if (statusFilter === 'all') return true
    if (statusFilter === 'available') return seat.status === 'available'
    if (statusFilter === 'pending') return seat.status === 'pending'
    if (statusFilter === 'active') return seat.status === 'active'
    if (statusFilter === 'expired') return seat.status === 'expired'
    if (statusFilter === 'cancelled') return seat.status === 'cancelled'
    return true
  }

  const getVisibleSeats = () => {
    const result: (SeatWithStatus | null)[][] = []
    for (let r = 1; r <= rowCount; r++) {
      const row: (SeatWithStatus | null)[] = []
      for (let c = 1; c <= colCount; c++) {
        const seat = seatMap.get(`${r}-${c}`)
        if (seat && filteredSeats(seat)) {
          row.push(seat)
        } else {
          row.push(null)
        }
      }
      result.push(row)
    }
    return result
  }

  const matrix = getVisibleSeats()

  return (
    <div className="animate-fade-in">
      <div className="flex justify-center mb-4">
        <div className="flex items-center gap-2 px-6 py-2 bg-primary/5 rounded-full border border-primary/10">
          <Monitor className="w-4 h-4 text-primary/60" />
          <span className="text-sm text-primary/60 font-medium">讲台 / 前方</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="inline-block min-w-full">
          <div className="flex justify-center mb-2">
            <div className="flex" style={{ paddingLeft: '40px' }}>
              {Array.from({ length: colCount }, (_, i) => (
                <div
                  key={`col-${i + 1}`}
                  className="w-12 text-center text-xs text-gray-400 font-medium"
                >
                  {i + 1}列
                </div>
              ))}
            </div>
          </div>

          {matrix.map((row, ri) => (
            <div key={`row-${ri + 1}`} className="flex items-center mb-2">
              <div className="w-10 text-right pr-2 text-xs text-gray-400 font-medium shrink-0">
                {ri + 1}排
              </div>
              <div className="flex gap-2">
                {row.map((seat, ci) => {
                  if (!seat) {
                    return (
                      <div
                        key={`empty-${ri}-${ci}`}
                        className="w-12 h-12 rounded-lg border-2 border-dashed border-gray-200 bg-gray-50/50"
                      />
                    )
                  }

                  const config = statusConfig[seat.status]
                  const isAvailable = seat.status === 'available'

                  return (
                    <button
                      key={seat.id}
                      onClick={() => isAvailable && onSeatClick(seat)}
                      disabled={!isAvailable}
                      className={`seat-cell w-12 h-12 rounded-lg border-2 flex flex-col items-center justify-center text-xs font-medium ${
                        config.bg
                      } ${config.border} ${config.text} ${
                        isAvailable
                          ? 'cursor-pointer hover:shadow-md'
                          : 'cursor-not-allowed opacity-75'
                      }`}
                      title={`${seat.label} - ${config.label}`}
                    >
                      <span className="font-bold leading-none">{seat.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-6 mt-6 pt-4 border-t border-gray-100">
        {Object.entries(statusConfig).map(([key, config]) => (
          <div key={key} className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded border-2 ${config.bg} ${config.border}`} />
            <span className="text-sm text-gray-600">{config.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
