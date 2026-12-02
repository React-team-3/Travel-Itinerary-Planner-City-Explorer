import React from 'react'
import { Link } from 'react-router-dom'
import styles from './Welcome.module.css'
import logo from '../../assets/images/logo.png'

export default function Welcome() {
  return (
    <div className={styles.Welcome}>
      <nav className={`${styles.navbar} container`}>
        <div className={styles.brand}>
          <img src={logo} alt="" />
          <h3>Wanderly</h3>
        </div>
      </nav>
      <section className={styles.hero}>
        <span>YOUR JOURNEY STARTS HERE</span>
        <h1>Explore More Travel Better</h1>
        <p>
          Discover new destinations plan your trips
          and make every journey memorable.
        </p>
        <div className="d-flex justify-content-center gap-3">
          <Link to="/login" className={styles.signIn}>
            Sign In
          </Link>
          <Link to="/register" className={styles.getStarted}>
            Get Started
          </Link>
        </div>
      </section>

      <section className={`${styles.features} container`}>
        <div>
          <i className={`fa-solid fa-map-location-dot ${styles.featureIcon}`}></i>
          <h5>Discover Destinations</h5>
          <p>Find new places to explore.</p>
        </div>
        <div>
          <i className={`fa-solid fa-route ${styles.featureIcon}`}></i>
          <h5>Plan Your Trips</h5>
          <p>Organize your travel plans easily.</p>
        </div>
        <div>
          <i className={`fa-solid fa-wallet ${styles.featureIcon}`}></i>
          <h5>Track Your Budget</h5>
          <p>Keep your travel expenses organized.</p>
        </div>
      </section>
    </div>
  )
}
