import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Home from "@/pages/Home"
import MyReservations from "@/pages/MyReservations"
import Admin from "@/pages/Admin"

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/my-reservations" element={<MyReservations />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </Router>
  )
}
