import { create } from 'zustand'

interface User {
  id: number
  username: string
}

interface Floor {
  id: number
  name: string
  order_num: number
  areas: Area[]
}

interface Area {
  id: number
  name: string
  row_count: number
  col_count: number
}

interface SeatWithStatus {
  id: number
  area_id: number
  row_num: number
  col_num: number
  label: string
  status: 'available' | 'pending' | 'active' | 'expired' | 'cancelled'
}

interface TimeSlot {
  id: number
  start_time: string
  end_time: string
  label: string
}

interface Reservation {
  id: number
  user_id: number
  seat_id: number
  time_slot_id: number
  date: string
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'expired'
  created_at: string
  checkin_at: string | null
  checkout_at: string | null
  cancelled_at: string | null
  expire_reason: string | null
  seat_label: string
  area_name: string
  time_slot_label: string
  start_time: string
  end_time: string
  username?: string
  floor_name?: string
  floor_id?: number
  area_id?: number
}

interface AppState {
  user: User | null
  floors: Floor[]
  seats: SeatWithStatus[]
  timeSlots: TimeSlot[]
  reservations: Reservation[]
  selectedFloorId: number | null
  selectedAreaId: number | null
  selectedDate: string
  selectedTimeSlotId: number | null
  statusFilter: string
  loading: boolean
  reserveModalSeat: SeatWithStatus | null

  setUser: (user: User | null) => void
  setFloors: (floors: Floor[]) => void
  setSeats: (seats: SeatWithStatus[]) => void
  setTimeSlots: (timeSlots: TimeSlot[]) => void
  setReservations: (reservations: Reservation[]) => void
  setSelectedFloorId: (id: number | null) => void
  setSelectedAreaId: (id: number | null) => void
  setSelectedDate: (date: string) => void
  setSelectedTimeSlotId: (id: number | null) => void
  setStatusFilter: (filter: string) => void
  setLoading: (loading: boolean) => void
  setReserveModalSeat: (seat: SeatWithStatus | null) => void
}

const useStore = create<AppState>((set) => ({
  user: null,
  floors: [],
  seats: [],
  timeSlots: [],
  reservations: [],
  selectedFloorId: null,
  selectedAreaId: null,
  selectedDate: new Date().toISOString().split('T')[0],
  selectedTimeSlotId: null,
  statusFilter: 'all',
  loading: false,
  reserveModalSeat: null,

  setUser: (user) => set({ user }),
  setFloors: (floors) => set({ floors }),
  setSeats: (seats) => set({ seats }),
  setTimeSlots: (timeSlots) => set({ timeSlots }),
  setReservations: (reservations) => set({ reservations }),
  setSelectedFloorId: (id) => set({ selectedFloorId: id }),
  setSelectedAreaId: (id) => set({ selectedAreaId: id }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setSelectedTimeSlotId: (id) => set({ selectedTimeSlotId: id }),
  setStatusFilter: (filter) => set({ statusFilter: filter }),
  setLoading: (loading) => set({ loading }),
  setReserveModalSeat: (seat) => set({ reserveModalSeat: seat }),
}))

export default useStore
export type { User, Floor, Area, SeatWithStatus, TimeSlot, Reservation }
