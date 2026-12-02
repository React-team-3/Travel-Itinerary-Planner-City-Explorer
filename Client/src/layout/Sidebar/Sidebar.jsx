import React from 'react'
import { NavLink } from 'react-router-dom'
import { ROUTES } from '../../routes/routePaths'
import './Sidebar.css'
import logo from '../../assets/images/logo.png'

const links = [
  { name: 'Dashboard', path: ROUTES.DASHBOARD, icon: 'fa-house' },
  { name: 'My Trips', path: ROUTES.TRIPS, icon: 'fa-suitcase' },
  { name: 'AI Trip Planner', path: ROUTES.AI_GENERATOR, icon: 'fa-wand-magic-sparkles' },
  { name: 'Discover', path: ROUTES.DESTINATIONS, icon: 'fa-compass' },
  { name: 'Itinerary', path: ROUTES.ITINERARY, icon: 'fa-calendar-days' },
  { name: 'Map & Weather', path: ROUTES.MAP, icon: 'fa-map' },
  { name: 'Budget', path: ROUTES.BUDGET, icon: 'fa-wallet' },
  { name: 'Favorites', path: ROUTES.FAVORITES, icon: 'fa-heart' },
]

export default function Sidebar({ open }) {
  return (
    <aside className={open ? 'sid' : 'sid close'}>
      <div className='brand'>
        <div className='bran'>
          <img src={logo} alt="Wanderly" className="img" />
          <h2 className='logo'>Wanderly</h2>
        </div>
      </div>
      <nav className='menu'>
        {links.map((item) => (
          <NavLink key={item.path} to={item.path} className="link">
            <i className={`fa-solid fa-fw ${item.icon}`}></i>
            {item.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
