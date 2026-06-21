import { BookOpen, LogOut } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import useStore from '@/store/useStore'

export default function Navbar() {
  const user = useStore((s) => s.user)
  const setUser = useStore((s) => s.setUser)
  const navigate = useNavigate()

  const handleLogout = () => {
    setUser(null)
    navigate('/')
  }

  return (
    <nav className="bg-[#1e3a5f] text-white shadow-lg h-[60px] flex items-center px-6 sticky top-0 z-50">
      <div className="flex items-center gap-2 mr-8">
        <BookOpen className="w-6 h-6 text-accent" />
        <span className="font-serif font-bold text-lg tracking-wide">图书馆座位预约系统</span>
      </div>

      <div className="flex items-center gap-1">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `px-4 py-[18px] text-sm font-medium transition-colors border-b-2 ${
              isActive
                ? 'border-accent text-accent'
                : 'border-transparent text-white/80 hover:text-white hover:border-white/30'
            }`
          }
        >
          座位大厅
        </NavLink>
        <NavLink
          to="/my-reservations"
          className={({ isActive }) =>
            `px-4 py-[18px] text-sm font-medium transition-colors border-b-2 ${
              isActive
                ? 'border-accent text-accent'
                : 'border-transparent text-white/80 hover:text-white hover:border-white/30'
            }`
          }
        >
          我的预约
        </NavLink>
        {user?.username === 'admin' && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `px-4 py-[18px] text-sm font-medium transition-colors border-b-2 ${
                isActive
                  ? 'border-accent text-accent'
                  : 'border-transparent text-white/80 hover:text-white hover:border-white/30'
              }`
            }
          >
            管理中心
          </NavLink>
        )}
      </div>

      <div className="ml-auto flex items-center gap-3">
        {user && (
          <>
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-accent text-sm font-bold">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-white/90">{user.username}</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              退出
            </button>
          </>
        )}
      </div>
    </nav>
  )
}
