import { useEffect, useCallback } from 'react'
import { Building2, MapPin, Calendar, Clock, Filter } from 'lucide-react'
import useStore from '@/store/useStore'
import LoginForm from '@/components/LoginForm'
import SeatMatrix from '@/components/SeatMatrix'
import ReserveModal from '@/components/ReserveModal'
import Navbar from '@/components/Navbar'

export default function Home() {
  const user = useStore((s) => s.user)
  const floors = useStore((s) => s.floors)
  const seats = useStore((s) => s.seats)
  const timeSlots = useStore((s) => s.timeSlots)
  const selectedFloorId = useStore((s) => s.selectedFloorId)
  const selectedAreaId = useStore((s) => s.selectedAreaId)
  const selectedDate = useStore((s) => s.selectedDate)
  const selectedTimeSlotId = useStore((s) => s.selectedTimeSlotId)
  const statusFilter = useStore((s) => s.statusFilter)
  const loading = useStore((s) => s.loading)
  const reserveModalSeat = useStore((s) => s.reserveModalSeat)

  const setFloors = useStore((s) => s.setFloors)
  const setSeats = useStore((s) => s.setSeats)
  const setTimeSlots = useStore((s) => s.setTimeSlots)
  const setSelectedFloorId = useStore((s) => s.setSelectedFloorId)
  const setSelectedAreaId = useStore((s) => s.setSelectedAreaId)
  const setSelectedDate = useStore((s) => s.setSelectedDate)
  const setSelectedTimeSlotId = useStore((s) => s.setSelectedTimeSlotId)
  const setStatusFilter = useStore((s) => s.setStatusFilter)
  const setLoading = useStore((s) => s.setLoading)
  const setReserveModalSeat = useStore((s) => s.setReserveModalSeat)

  const currentFloor = floors.find((f) => f.id === selectedFloorId)
  const currentArea = currentFloor?.areas.find((a) => a.id === selectedAreaId)

  const fetchSeats = useCallback(async () => {
    if (!selectedAreaId || !selectedDate || !selectedTimeSlotId) return
    setLoading(true)
    try {
      const res = await fetch(
        `/api/seats?areaId=${selectedAreaId}&date=${selectedDate}&timeSlotId=${selectedTimeSlotId}`
      )
      const json = await res.json()
      if (json.success) setSeats(json.data)
    } catch {
      setSeats([])
    } finally {
      setLoading(false)
    }
  }, [selectedAreaId, selectedDate, selectedTimeSlotId, setSeats, setLoading])

  useEffect(() => {
    if (!user) return
    const init = async () => {
      try {
        const [floorsRes, timeSlotsRes] = await Promise.all([
          fetch('/api/floors'),
          fetch('/api/time-slots'),
        ])
        const floorsJson = await floorsRes.json()
        const timeSlotsJson = await timeSlotsRes.json()

        if (floorsJson.success) {
          setFloors(floorsJson.data)
          if (floorsJson.data.length > 0) {
            const firstFloor = floorsJson.data[0]
            setSelectedFloorId(firstFloor.id)
            if (firstFloor.areas.length > 0) {
              setSelectedAreaId(firstFloor.areas[0].id)
            }
          }
        }
        if (timeSlotsJson.success) {
          setTimeSlots(timeSlotsJson.data)
          if (timeSlotsJson.data.length > 0) {
            setSelectedTimeSlotId(timeSlotsJson.data[0].id)
          }
        }
      } catch {
        setFloors([])
        setTimeSlots([])
      }
    }
    init()
  }, [user, setFloors, setTimeSlots, setSelectedFloorId, setSelectedAreaId, setSelectedTimeSlotId])

  useEffect(() => {
    fetchSeats()
  }, [fetchSeats])

  const handleFloorChange = (id: string) => {
    const floorId = Number(id)
    setSelectedFloorId(floorId)
    const floor = floors.find((f) => f.id === floorId)
    if (floor && floor.areas.length > 0) {
      setSelectedAreaId(floor.areas[0].id)
    } else {
      setSelectedAreaId(null)
    }
  }

  const filterButtons = [
    { key: 'all', label: '全部' },
    { key: 'available', label: '空闲' },
    { key: 'pending', label: '已预约' },
    { key: 'active', label: '使用中' },
    { key: 'expired', label: '已失效' },
    { key: 'cancelled', label: '已取消' },
  ]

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

      <div className="sticky top-[60px] z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="container max-w-6xl mx-auto px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
              <Building2 className="w-4 h-4 text-primary/60" />
              <select
                value={selectedFloorId ?? ''}
                onChange={(e) => handleFloorChange(e.target.value)}
                className="bg-transparent text-sm text-gray-700 outline-none cursor-pointer"
              >
                {floors.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
              <MapPin className="w-4 h-4 text-primary/60" />
              <select
                value={selectedAreaId ?? ''}
                onChange={(e) => setSelectedAreaId(Number(e.target.value))}
                className="bg-transparent text-sm text-gray-700 outline-none cursor-pointer"
              >
                {currentFloor?.areas.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
              <Calendar className="w-4 h-4 text-primary/60" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-sm text-gray-700 outline-none cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
              <Clock className="w-4 h-4 text-primary/60" />
              <select
                value={selectedTimeSlotId ?? ''}
                onChange={(e) => setSelectedTimeSlotId(Number(e.target.value))}
                className="bg-transparent text-sm text-gray-700 outline-none cursor-pointer"
              >
                {timeSlots.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 ml-auto">
              <Filter className="w-4 h-4 text-gray-400 mr-1" />
              {filterButtons.map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => setStatusFilter(btn.key)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    statusFilter === btn.key
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-serif font-bold text-primary">
                {currentArea?.name || '座位分布'}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {currentFloor?.name} · {currentArea?.name} · {selectedDate}
              </p>
            </div>
            <div className="text-sm text-gray-400">
              共 {seats.length} 个座位 · 空闲 {seats.filter((s) => s.status === 'available').length}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-3 border-primary/20 border-t-accent rounded-full animate-spin" />
            </div>
          ) : seats.length > 0 ? (
            <SeatMatrix
              seats={seats}
              rowCount={currentArea?.row_count || 0}
              colCount={currentArea?.col_count || 0}
              statusFilter={statusFilter}
              onSeatClick={setReserveModalSeat}
            />
          ) : (
            <div className="text-center py-20 text-gray-400">
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暂无座位数据</p>
            </div>
          )}
        </div>
      </div>

      {reserveModalSeat && <ReserveModal />}
    </div>
  )
}
