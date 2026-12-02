import React from 'react'
import styles from './ForecastCard.module.css'
import { getWeatherIcon, formatDay, formatDate } from '../../utils/weatherUtils'

export default function ForecastCard({ day }) {
  const weatherIcon = getWeatherIcon(day.condition)
  const isRainy = day.condition === 'Rainy'

  return (
    <div className={`${styles.card} ${isRainy ? styles.rainy : ''}`}>
      <p className={styles.day}>{formatDay(day.date)}</p>
      <p className={styles.date}>{formatDate(day.date)}</p>
      <i className={`${weatherIcon.icon} ${styles.icon}`} style={{ color: weatherIcon.color }}></i>
      <p className={styles.temp}>{day.tempC}°C</p>
      <p className={styles.min}>Low {day.minC}°C</p>
    </div>
  )
}