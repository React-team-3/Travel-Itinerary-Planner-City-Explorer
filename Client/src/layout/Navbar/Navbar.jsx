import React from 'react'
import { NavLink } from 'react-router-dom'
import { ROUTES } from '../../routes/routePaths'
import './Navbar.css'
export default function Navbar({ onToggle }) {
  return (
    <header className='head1 d-flex align-items-center gap-2 p-2 p-md-3'>
      <button className="burger flex-shrink-0" onClick={onToggle}>
        <i className="fa-solid fa-bars"></i>
      </button>
      <div className='search d-flex align-items-center  '>
        <input placeholder='Search Trips , Destination'></input>
        <i className="fa-solid fa-magnifying-glass"></i>
      </div>
      <div className='icon d-flex align-items-center gap-2 flex-shrink-0'>
        <NavLink to={ROUTES.NOTIFICATIONS} className="icon1">
          <i className="fa-solid fa-bell"></i>
        </NavLink>
        <NavLink to={ROUTES.PROFILE} className="icon1">
          <i className="fa-solid fa-user"></i>
        </NavLink>
      </div>
    </header>
  )
}
