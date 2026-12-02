import React, { useEffect, useState } from 'react'
import styles from './Weather.module.css'
import WeatherCard from '../../components/WeatherCard/WeatherCard'
import ForecastCard from '../../components/ForecastCard/ForecastCard'
import AlternativeActivityCard from '../../components/AlternativeActivityCard/AlternativeActivityCard'
import { getAll as getWeather } from '../../services/weatherService'
import { getAll as getTrips } from '../../services/tripService'
import { formatDate } from '../../utils/weatherUtils'

function Dropdown({ icon, text, items, selected, onSelect }) {
  const [open, setOpen] = useState(false)

  function handleSelect(item) {
    onSelect(item)
    setOpen(false)
  }

  return (
    <div className={styles.dropdown}>
      <button className={styles.dropdownButton} onClick={() => setOpen(!open)}>
        <i className={icon}></i>
        <span>{text}</span>
        <i className={`fa-solid ${open ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
      </button>

      {open && (
        <div className={styles.dropdownList}>
          {items.map((item) => (
            <button
              key={item}
              className={`${styles.dropdownItem} ${item === selected ? styles.dropdownActive : ''}`}
              onClick={() => handleSelect(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Weather() {
  const [weatherList, setWeatherList] = useState([])
  const [trips, setTrips] = useState([])
  const [selectedCity, setSelectedCity] = useState('')
  const [selectedTrip, setSelectedTrip] = useState('')

  useEffect(() => {
    async function loadData() {
      const weatherData = await getWeather()
      const tripsData = await getTrips()

      setWeatherList(weatherData)
      setTrips(tripsData)

      if (weatherData.length > 0) {
        setSelectedCity(weatherData[0].city)
      }
    }

    loadData()
  }, [])

  function handleTripSelect(tripName) {
    const trip = trips.find((item) => item.name === tripName)
    setSelectedTrip(tripName)
    setSelectedCity(trip.destinationName)
  }

  function handleCitySelect(city) {
    setSelectedCity(city)
    setSelectedTrip('')
  }

  const weather = weatherList.find((item) => item.city === selectedCity)

  if (!weather) {
    return <div className={styles.page}>Loading weather...</div>
  }

  const hasRain = weather.forecast.some((day) => day.condition === 'Rainy')
  const firstDay = weather.forecast[0].date
  const lastDay = weather.forecast[weather.forecast.length - 1].date

  return (
    <div className={styles.page}>
      <div className={styles.filters}>
        <Dropdown
          icon="fa-regular fa-calendar"
          text={selectedTrip || 'Choose a trip'}
          items={trips.map((trip) => trip.name)}
          selected={selectedTrip}
          onSelect={handleTripSelect}
        />

        <Dropdown
          icon="fa-solid fa-location-dot"
          text={selectedCity}
          items={weatherList.map((item) => item.city)}
          selected={selectedCity}
          onSelect={handleCitySelect}
        />
      </div>

      <h1 className={styles.title}>Weather &amp; Alternatives</h1>
      <p className={styles.subtitle}>Be prepared. Explore more options.</p>

      <WeatherCard weather={weather} />

      <div className={styles.box}>
        <h2 className={styles.boxTitle}>
          {formatDate(firstDay)} – {formatDate(lastDay)}
        </h2>

        <div className={styles.forecast}>
          {weather.forecast.map((day) => (
            <ForecastCard key={day.date} day={day} />
          ))}
        </div>
      </div>

      {hasRain && weather.alternatives.length > 0 ? (
        <div className={styles.box}>
          <h2 className={styles.boxTitle}>Rainy day alternatives</h2>
          <p className={styles.boxSubtitle}>Enjoy these indoor activities in {weather.city}.</p>

          <div className={styles.alternatives}>
            {weather.alternatives.map((activity) => (
              <AlternativeActivityCard key={activity.id} activity={activity} />
            ))}
          </div>
        </div>
      ) : (
        <div className={`${styles.box} ${styles.goodWeather}`}>
          <i className="fa-solid fa-sun"></i>
          <div>
            <h2 className={styles.boxTitle}>Great weather ahead!</h2>
            <p className={styles.boxSubtitle}>No rain expected in {weather.city}. Enjoy your outdoor plans.</p>
          </div>
        </div>
      )}
    </div>
  )
}