import React, { useState } from 'react'
import styles from './PlacesList.module.css'

function PlaceImage({ image }) {
  const [imageError, setImageError] = useState(false)

  if (!image || imageError) {
    return (
      <div className={styles.noImage}>
        <i className="fa-solid fa-location-dot"></i>
      </div>
    )
  }

  return (
    <img
      className={styles.image}
      src={image}
      alt=""
      onError={() => setImageError(true)}
    />
  )
}

export default function PlacesList({ places, selectedPlace, onSelect, checkedIds, onCheck, onClear }) {
  const [added, setAdded] = useState(false)

  function handleAdd() {
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className={styles.list}>
      <div className={styles.header}>
        <h2>{checkedIds.length} places selected</h2>
        <button className={styles.clear} onClick={onClear}>Clear</button>
      </div>

      {places.length === 0 && (
        <p className={styles.empty}>No places for this trip yet.</p>
      )}

      <div className={styles.items}>
        {places.map((place) => (
          <div
            key={place.id}
            className={`${styles.item} ${selectedPlace?.id === place.id ? styles.active : ''}`}
            onClick={() => onSelect(place)}
          >
            <PlaceImage image={place.image} />

            <div className={styles.info}>
              <h3>{place.name}</h3>
              <p>{place.placeName} · Day {place.day}</p>
            </div>

            <input
              type="checkbox"
              className={styles.checkbox}
              checked={checkedIds.includes(place.id)}
              onClick={(event) => event.stopPropagation()}
              onChange={() => onCheck(place.id)}
            />
          </div>
        ))}
      </div>

      <button
        className={styles.addButton}
        disabled={checkedIds.length === 0}
        onClick={handleAdd}
      >
        {added ? 'Added to itinerary ✓' : 'Add to itinerary'}
      </button>
    </div>
  )
}