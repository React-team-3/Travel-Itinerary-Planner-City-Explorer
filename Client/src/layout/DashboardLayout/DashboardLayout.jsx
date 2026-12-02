import React from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../Navbar/Navbar'
import Sidebar from '../Sidebar/Sidebar'
import Footer from '../Footer/Footer'
import { useState } from 'react'

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  return (
<div className='d-flex min-vh-100'>
      <Sidebar open={open} />
      <div className='d-flex flex-column flex-grow-1 min-vw-0'>
        <Navbar onToggle={() => setOpen(!open)} />
        <main className='flex-grow-1 p-3'>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  )
}
