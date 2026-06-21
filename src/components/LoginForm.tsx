import { useState } from 'react'
import { User, LogIn, BookOpen } from 'lucide-react'
import useStore from '@/store/useStore'

export default function LoginForm() {
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const setUser = useStore((s) => s.setUser)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) {
      setError('请输入用户名')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() }),
      })
      const json = await res.json()
      if (json.success) {
        setUser(json.data)
      } else {
        setError(json.error || '登录失败，请重试')
      }
    } catch {
      setError('网络错误，请检查连接')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-60px)] flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 p-4">
      <div className="w-full max-w-md animate-slide-up">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
              <BookOpen className="w-8 h-8 text-accent" />
            </div>
          </div>

          <h1 className="text-2xl font-serif font-bold text-center text-primary mb-2">
            欢迎使用图书馆座位预约系统
          </h1>
          <p className="text-center text-gray-500 mb-8 text-sm">
            请输入您的用户名开始使用
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  setError('')
                }}
                placeholder="请输入用户名"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all text-gray-700 placeholder-gray-400"
                autoFocus
              />
            </div>

            {error && (
              <div className="text-red-500 text-sm text-center animate-fade-in">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-accent hover:bg-accent-600 text-white font-medium shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn className="w-5 h-5" />
              {submitting ? '登录中...' : '登录'}
            </button>
          </form>
        </div>

        <p className="text-center text-gray-400 text-xs mt-6">
          图书馆座位预约系统 · 智慧学习空间
        </p>
      </div>
    </div>
  )
}
