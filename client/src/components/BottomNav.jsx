import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Calendar, Users2, Bookmark, User } from 'lucide-react'

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/matches', label: 'Schedule', icon: Calendar },
  { to: '/teams', label: 'Teams', icon: Users2 },
  { to: '/favorites', label: 'Watchlist', icon: Bookmark },
  { to: '/profile', label: 'Profile', icon: User },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-paper border-t-2 border-rule-2 px-3 py-1.5"
    >
      <div className="max-w-md mx-auto flex items-center justify-between gap-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `
              flex flex-col items-center justify-center py-1.5 px-3 rounded-card text-xs
              ${isActive
                ? 'bg-accent text-accent-ink font-semibold'
                : 'text-muted hover:text-ink hover:bg-paper-2 font-medium'}
            `}
          >
            <Icon className="w-4 h-4 mb-0.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
