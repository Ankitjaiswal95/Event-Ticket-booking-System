import { Link } from 'react-router-dom'
export default function EventCard({ event }) {
  const date = new Date(event.date)
  const fallback = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80'
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/events/${event._id}`}>
        <div className="relative h-52 overflow-hidden"><img src={event.imageUrl || fallback} alt={event.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute left-4 top-4 rounded-lg bg-white/95 px-3 py-1 text-xs font-black uppercase text-rose-600">{event.category}</span></div>
        <div className="p-5">
          <p className="mb-2 text-xs font-bold uppercase text-rose-600">{date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
          <h3 className="text-lg font-extrabold text-slate-950">{event.name}</h3><p className="mt-1 text-sm text-slate-500">{event.venue}</p>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><div><span className="text-xs text-slate-400">From</span><p className="font-black text-slate-950">${Number(event.ticketPrice).toFixed(2)}</p></div><span className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-bold text-white">View event</span></div>
        </div>
      </Link>
    </article>
  )
}
