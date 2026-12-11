import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('')
    try {
      const res = await api.post('/auth/login', form)
      login(res.data)
      navigate(res.data.user.role === 'admin' ? '/admin' : '/')
    } catch (err) { setError(err.response?.data?.message || 'Login failed') }
    finally { setLoading(false) }
  }
  return (
    <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl items-center px-4 py-10 lg:grid-cols-2">
      <div className="hidden h-[520px] rounded-3xl bg-[url('https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80')] bg-cover lg:block"></div>
      <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/60">
        <p className="text-sm font-bold uppercase tracking-wider text-rose-600">Welcome back</p><h1 className="mt-2 text-4xl font-black">Log in</h1>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <label className="mt-6 block text-sm font-bold">Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-rose-500" /></label>
        <label className="mt-4 block text-sm font-bold">Password<input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-rose-500" /></label>
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-rose-600 py-3 font-bold text-white disabled:opacity-60">{loading ? 'Logging in...' : 'Log in'}</button>
        <p className="mt-5 text-center text-sm text-slate-500">New here? <Link to="/register" className="font-bold text-rose-600">Create an account</Link></p>
      </form>
    </main>
  )
}
