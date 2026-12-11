import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function EventDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/events/${id}`).then((res) => setEvent(res.data)).catch((err) => setError(err.response?.data?.message || 'Event not found')).finally(() => setLoading(false))
  }, [id])

  const book = async () => {
    if (!user) return navigate('/login')
    setError(''); setSuccess('')
    try { await api.post(`/events/${id}/book`, { quantity }); setSuccess('Booking confirmed!') }
    catch (err) { setError(err.response?.data?.message || 'Booking failed') }
  }
  if (loading) return <p className="p-10 text-center">Loading event...</p>
  if (!event) return <p className="mx-auto max-w-xl p-10 text-center text-red-600">{error}</p>
  const date = new Date(event.date)
  const fallback = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80'
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      {error && <p className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {success && <p className="mb-4 rounded-xl bg-emerald-50 p-4 font-bold text-emerald-700">{success}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <img src={event.imageUrl || fallback} alt={event.name} className="h-96 w-full rounded-3xl object-cover" />
          <p className="mt-8 text-sm font-bold uppercase tracking-wider text-rose-600">{event.category}</p><h1 className="mt-2 text-4xl font-black">{event.name}</h1>
          <p className="mt-4 leading-7 text-slate-600">{event.description}</p>
        </div>
        <aside className="h-fit rounded-3xl border border-slate-100 bg-white p-6 shadow-xl">
          <p className="text-sm font-bold text-slate-500">{date.toLocaleDateString(undefined, { dateStyle: 'full' })}</p>
          <p className="mt-2 font-bold">{event.venue}</p>
          <p className="mt-1 text-sm text-slate-500">{event.availableSeats} seats available</p>
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
            <label className="text-sm font-bold">Tickets
              <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="ml-3 rounded-lg border border-slate-200 px-3 py-2">{[1,2,3,4,5,6].filter((n) => n <= event.availableSeats).map((n) => <option key={n} value={n}>{n}</option>)}</select>
            </label>
            <p className="text-xl font-black">${(event.ticketPrice * quantity).toFixed(2)}</p>
          </div>
          <button onClick={book} disabled={!event.availableSeats} className="mt-5 w-full rounded-xl bg-rose-600 py-3 font-bold text-white disabled:bg-slate-300">Book tickets</button>
        </aside>
      </div>
    </main>
  )
}
