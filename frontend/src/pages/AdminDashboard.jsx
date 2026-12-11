import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

export default function AdminDashboard() {
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const load = () => api.get('/events').then((res) => setEvents(res.data)).catch((err) => setError(err.response?.data?.message || 'Could not load events'))
  useEffect(() => { load() }, [])
  const remove = async (id) => {
    if (!window.confirm('Delete this event?')) return
    try { await api.delete(`/events/${id}`); load() } catch (err) { setError(err.response?.data?.message || 'Delete failed') }
  }
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="flex items-center justify-between"><div><p className="text-sm font-bold text-rose-600">Management</p><h1 className="mt-1 text-4xl font-black">Admin dashboard</h1></div><Link to="/admin/events/new" className="rounded-xl bg-rose-600 px-5 py-3 font-bold text-white">Add event</Link></div>
      {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 border-b border-slate-100 px-5 py-3 text-xs font-bold uppercase text-slate-400"><span>Event</span><span>Seats</span><span>Price</span><span>Actions</span></div>
        {events.map((event) => (
          <div key={event._id} className="grid grid-cols-[2fr_1fr_1fr_auto] items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
            <div><p className="font-black">{event.name}</p><p className="text-xs text-slate-500">{event.eventCode}</p></div><p>{event.availableSeats}</p><p>${Number(event.ticketPrice).toFixed(2)}</p>
            <div className="flex gap-2"><Link to={`/admin/events/${event._id}/edit`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">Edit</Link><button onClick={() => remove(event._id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600">Delete</button></div>
          </div>
        ))}
      </div>
    </main>
  )
}
