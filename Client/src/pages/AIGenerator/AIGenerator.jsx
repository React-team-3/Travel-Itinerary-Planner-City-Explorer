import React, { useState } from 'react'
import styles from './AIGenerator.module.css'

export default function AIGenerator() {
  const [destination, setDestination] = useState('')
  const [budget, setBudget] = useState('Moderate')
  const [days, setDays] = useState(3)
  const [date, setDate] = useState('')
  const [interests, setInterests] = useState([])
  const options = ['Adventure', 'Relaxation', 'Culture', 'Food', 'Shopping', 'Nature']

  function handleInterest(item) {
    if (interests.includes(item)) {
      setInterests(interests.filter((x) => x !== item))
    } else {
      setInterests([...interests, item])
    }
  }
  function handleGenerate(e) {
    e.preventDefault()
    alert('Your trip preferences are ready!')
  }

  return (
    <div className={styles.AIGenerator}>
      <h2 className="fw-bold">AI Trip Planner</h2>
      <p className="text-muted">Plan your next trip with AI.</p>
      <div className="row g-3">
        <div className="col-lg-7">
          <div className={`${styles.card} card p-4`}>
            <h5 className="fw-bold mb-4">Plan Your Trip</h5>
            <form onSubmit={handleGenerate}>
              <label className="form-label">Destination</label>
              <input className="form-control mb-3" placeholder="Where do you want to go?" value={destination} onChange={(e) => setDestination(e.target.value)} required/>
              <label className="form-label">Budget</label>
              <select className="form-select mb-3" value={budget} onChange={(e) => setBudget(e.target.value)}>
                <option>Budget</option>
                <option>Moderate</option>
                <option>Luxury</option>
              </select>
              <label className="form-label">Number of Days</label>
              <div className="d-flex align-items-center gap-3 mb-3">
                <button type="button" className={styles.dayBtn}
                  onClick={() => setDays(Math.max(1, days - 1))}>-</button>
                <strong>{days} Days</strong>
                <button type="button" className={styles.dayBtn}
                  onClick={() => setDays(days + 1)}>+</button>
              </div>

              <label className="form-label">Travel Date</label>
              <input type="date" className="form-control mb-3" value={date} onChange={(e) => setDate(e.target.value)}/>
              <label className="form-label">Travel Interests</label>
              <div className="d-flex flex-wrap gap-2 mb-4">
                {options.map((item) => (
                  <button key={item} type="button" className={`${styles.interestBtn} ${interests.includes(item) ? styles.active : ''}`}onClick={() => handleInterest(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <button className={styles.generateBtn} type="submit">
                <i className="fa-solid fa-wand-magic-sparkles me-2"></i>
                Generate My Trip
              </button>
            </form>
          </div>
        </div>
        <div className="col-lg-5">
          <div className={`${styles.card} card p-4 h-100`}>
            <h5 className="fw-bold mb-4">Your Trip Preferences</h5>
            <h6 className="text-muted">Destination</h6>
            <h5 className="fw-bold mb-4">{destination || 'Not selected'}</h5>
            <p>Budget: <strong>{budget}</strong></p>
            <p>Duration: <strong>{days} Days</strong></p>
            <p>Travel Date: <strong>{date || 'Not selected'}</strong></p>
            <hr/>
            <p className="text-muted">Interests</p>
            {interests.length ? interests.join(', ') : 'No interests selected'}
          </div>
        </div>
      </div>
    </div>
  )
}


