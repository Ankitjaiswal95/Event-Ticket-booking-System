import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

const empty = { eventCode: '', name: '', venue: '', category: '', date: '', ticketPrice: '', availableSeats: '', description: '', imageUrl: '' }

export default function EventForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (id) api.get(`/events/${id}`).then((res) => setForm({ ...res.data, date: new Date(res.data.date).toISOString().slice(0, 16) })).catch((err) => setError(err.response?.data?.message || 'Could not load event'))
  }, [id])

  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('')
    try {
      if (id) await api.put(`/events/${id}`, form)
      else await api.post('/events', form)
      navigate('/admin')
    } catch (err) { setError(err.response?.data?.message || 'Could not save event') }
    finally { setLoading(false) }
  }
  const fields = [
    ['eventCode', 'Event code'], ['name', 'Event name'], ['venue', 'Venue'], ['category', 'Category'],
    ['date', 'Date and time'], ['ticketPrice', 'Ticket price'], ['availableSeats', 'Available seats'], ['imageUrl', 'Image URL'],
  ]
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
      <h1 className="text-4xl font-black">{id ? 'Edit event' : 'Add event'}</h1>
      {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      <form onSubmit={submit} className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
        <div className="grid gap-5 md:grid-cols-2">
          {fields.map(([field, label]) => (
            <label key={field} className="text-sm font-bold">{label}
              <input required={field !== 'imageUrl'} type={field === 'date' ? 'datetime-local' : ['ticketPrice', 'availableSeats'].includes(field) ? 'number' : 'text'} min={field === 'availableSeats' ? 0 : undefined} value={form[field] ?? ''} onChange={(e) => setForm({ ...form, [field]: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-rose-500" />
            </label>
          ))}
        </div>
        <label className="mt-5 block text-sm font-bold">Description<textarea required rows="5" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-rose-500" /></label>
        <button disabled={loading} className="mt-6 rounded-xl bg-rose-600 px-6 py-3 font-bold text-white disabled:opacity-60">{loading ? 'Saving...' : 'Save event'}</button>
      </form>
    </main>
  )
}
