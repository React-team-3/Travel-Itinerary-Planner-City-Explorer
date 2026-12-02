import React, { useState } from 'react'
import { Popup } from 'react-leaflet'
import styles from './LocationPopup.module.css'

export default function LocationPopup({ place }) {
  const [imageError, setImageError] = useState(false)
  const [lat, lng] = place.position

  return (
    <Popup closeButton={false}>
      <div className={styles.popup}>
        <div className={styles.top}>
          {place.image && !imageError ? (
            <img
              className={styles.image}
              src={place.image}
              alt={place.name}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className={styles.noImage}>
              <i className="fa-solid fa-image"></i>
            </div>
          )}

          <div>
            <h3>{place.name}</h3>
            <p className={styles.city}>{place.placeName}, {place.city}</p>
          </div>
        </div>

        <p className={styles.description}>{place.description}</p>

        <a
          className={styles.button}
          href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
        >
          View details
        </a>
      </div>
    </Popup>
  )
}