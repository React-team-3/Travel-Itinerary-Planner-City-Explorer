import React from 'react'
import styles from './WeatherCard.module.css'
import { getWeatherIcon } from '../../utils/weatherUtils'

export default function WeatherCard({ weather }) {
  const { city, current } = weather
  const weatherIcon = getWeatherIcon(current.condition)

  const stats = [
    { icon: 'fa-solid fa-droplet', value: `${current.rainChance}%`, label: 'Rain' },
    { icon: 'fa-solid fa-wind', value: `${current.windKph} km/h`, label: 'Wind' },
    { icon: 'fa-solid fa-water', value: `${current.humidity}%`, label: 'Humidity' },
    { icon: 'fa-solid fa-temperature-half', value: `${current.feelsLikeC}°C`, label: 'Feels like' },
    { icon: 'fa-solid fa-sun', value: `UV ${current.uv}`, label: 'UV Index' },
  ]

  return (
    <div className={styles.card}>
      <div className={styles.now}>
        <div>
          <h2 className={styles.city}>{city}</h2>
          <p className={styles.temp}>{current.tempC}°C</p>
          <p className={styles.condition}>{current.condition}</p>
          <p className={styles.feels}>
            Feels like <b>{current.feelsLikeC}°C</b>
          </p>
        </div>
        <i className={`${weatherIcon.icon} ${styles.bigIcon}`} style={{ color: weatherIcon.color }}></i>
      </div>

      <div className={styles.details}>
        <p className={styles.summary}>{current.summary}</p>

        <div className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <i className={stat.icon}></i>
              <b>{stat.value}</b>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}