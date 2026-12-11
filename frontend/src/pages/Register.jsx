import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('')
    try { const res = await api.post('/auth/register', form); login(res.data); navigate('/') }
    catch (err) { setError(err.response?.data?.message || 'Registration failed') }
    finally { setLoading(false) }
  }
  return (
    <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl items-center px-4 py-10 lg:grid-cols-2">
      <form onSubmit={submit} className="order-2 mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/60 lg:order-1">
        <p className="text-sm font-bold uppercase tracking-wider text-rose-600">Join Evently</p><h1 className="mt-2 text-4xl font-black">Create account</h1>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {['name', 'email', 'password'].map((field) => (
          <label key={field} className="mt-4 block text-sm font-bold capitalize">{field === 'name' ? 'Full name' : field}
            <input type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'} required minLength={field === 'password' ? 6 : undefined} value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-rose-500" />
          </label>
        ))}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-rose-600 py-3 font-bold text-white disabled:opacity-60">{loading ? 'Creating...' : 'Create account'}</button>
        <p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-bold text-rose-600">Log in</Link></p>
      </form>
      <div className="hidden h-[520px] rounded-3xl bg-[url('https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=80')] bg-cover lg:block"></div>
    </main>
  )
}
