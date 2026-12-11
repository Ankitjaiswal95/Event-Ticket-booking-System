import { useEffect, useState } from 'react'
import api from '../api'

export default function MyBookings() {
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = () => api.get('/bookings/me').then((res) => setBookings(res.data)).catch((err) => setError(err.response?.data?.message || 'Could not load bookings')).finally(() => setLoading(false))
  useEffect(() => { load() }, [])
  const cancel = async (id) => {
    setError('')
    try { await api.post(`/bookings/${id}/cancel`); load() } catch (err) { setError(err.response?.data?.message || 'Cancellation failed') }
  }
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
      <h1 className="text-4xl font-black">My bookings</h1>
      {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {loading && <p className="mt-8 text-slate-500">Loading bookings...</p>}
      {!loading && bookings.length === 0 && <p className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-500">You have no bookings yet.</p>}
      <div className="mt-8 grid gap-4">
        {bookings.map((booking) => (
          <article key={booking._id} className="flex flex-col justify-between gap-5 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div><p className="text-xs font-bold uppercase text-rose-600">{booking.status}</p><h2 className="mt-1 text-xl font-black">{booking.event?.name || 'Event unavailable'}</h2><p className="mt-1 text-sm text-slate-500">{booking.quantity} tickets · ${booking.totalPrice.toFixed(2)}</p></div>
            {booking.status === 'confirmed' && <button onClick={() => cancel(booking._id)} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Cancel booking</button>}
          </article>
        ))}
      </div>
    </main>
  )
}
