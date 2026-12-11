import { useEffect, useState } from 'react'
import api from '../api'
import EventCard from '../components/EventCard'

export default function Home() {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState({ name: '', category: '', minPrice: '', maxPrice: '', from: '', to: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async (params = {}) => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get(Object.keys(params).some((key) => params[key]) ? '/events/search' : '/events', { params })
      setEvents(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load events')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const submit = (event) => { event.preventDefault(); load(filters) }
  const categories = [...new Set(events.map((item) => item.category))]

  return (
    <main>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-rose-400">Live events near you</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight md:text-6xl">Discover moments worth being at.</h1>
          <form onSubmit={submit} className="mt-8 grid gap-3 rounded-2xl bg-white p-3 md:grid-cols-[1fr_180px_130px_130px_auto]">
            <input aria-label="Event name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} placeholder="Search events or artists" className="rounded-xl px-4 py-3 text-slate-900 outline-none ring-slate-200 focus:ring-2" />
            <select aria-label="Category" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="rounded-xl px-3 py-3 text-slate-700 outline-none ring-slate-200 focus:ring-2">
              <option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <input aria-label="Minimum price" type="number" min="0" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} placeholder="Min $" className="rounded-xl px-3 py-3 text-slate-900 outline-none ring-slate-200 focus:ring-2" />
            <input aria-label="Maximum price" type="number" min="0" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} placeholder="Max $" className="rounded-xl px-3 py-3 text-slate-900 outline-none ring-slate-200 focus:ring-2" />
            <button className="rounded-xl bg-rose-600 px-6 py-3 font-bold text-white">Search</button>
          </form>
          <div className="mt-3 flex gap-3">
            <input aria-label="From date" type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="rounded-lg bg-white/10 px-3 py-2 text-sm" />
            <input aria-label="To date" type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="rounded-lg bg-white/10 px-3 py-2 text-sm" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="mb-7 flex items-end justify-between"><div><p className="text-sm font-bold text-rose-600">Happening soon</p><h2 className="mt-1 text-3xl font-black">Upcoming events</h2></div></div>
        {loading && <p className="rounded-xl bg-white p-8 text-center text-slate-500">Loading events...</p>}
        {error && <p className="rounded-xl border border-red-100 bg-red-50 p-4 text-red-700">{error}</p>}
        {!loading && !error && events.length === 0 && <p className="rounded-xl bg-white p-10 text-center text-slate-500">No upcoming events match your search.</p>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{events.map((event) => <EventCard key={event._id} event={event} />)}</div>
      </section>
    </main>
  )
}
