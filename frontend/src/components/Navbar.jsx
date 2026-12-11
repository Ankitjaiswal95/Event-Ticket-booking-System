import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const linkClass = ({ isActive }) => `text-sm font-semibold ${isActive ? 'text-rose-600' : 'text-slate-700 hover:text-rose-600'}`
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-xl font-black text-slate-950"><span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-600 text-white">ET</span>Evently</Link>
        <div className="hidden items-center gap-7 md:flex">
          <NavLink to="/" className={linkClass}>Events</NavLink>
          {user && <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
        </div>
        {user ? (
          <div className="flex items-center gap-3"><span className="hidden text-sm text-slate-600 sm:block">Hi, {user.name}</span><button onClick={() => { logout(); navigate('/login') }} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">Logout</button></div>
        ) : (
          <div className="flex gap-2"><Link to="/login" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700">Log in</Link><Link to="/register" className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-rose-200">Sign up</Link></div>
        )}
      </nav>
    </header>
  )
}
