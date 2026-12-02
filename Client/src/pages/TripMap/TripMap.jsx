import React from 'react'
import styles from './TripMap.module.css'
import MapView from '../../components/MapView/MapView'

export default function TripMap() {
  return (
    <div className={styles.TripMap}>
      <h1 className={styles.title}>Explore Your Trip</h1>
      <p className={styles.subtitle}>See every place of your trip on the map.</p>

      <MapView />
    </div>
  )
}