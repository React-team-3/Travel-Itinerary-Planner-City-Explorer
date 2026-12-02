import React, { useEffect, useState } from 'react'
import styles from './AlternativeActivityCard.module.css'

export default function AlternativeActivityCard({ activity }) {
  const [image, setImage] = useState('')
  const [added, setAdded] = useState(false)

  useEffect(() => {
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${activity.wiki}`)
      .then((response) => response.json())
      .then((data) => setImage(data.thumbnail?.source || ''))
      .catch(() => {})
  }, [activity.wiki])

  return (
    <div className={styles.card}>
      {image ? (
        <img className={styles.image} src={image} alt={activity.name} />
      ) : (
        <div className={styles.noImage}>
          <i className="fa-solid fa-building-columns"></i>
        </div>
      )}

      <div className={styles.body}>
        <h3>{activity.name}</h3>
        <p className={styles.duration}>{activity.duration}</p>
        <p className={styles.info}>
          <i className="fa-solid fa-wheelchair"></i> {activity.access}
        </p>
        <p className={styles.info}>{activity.note}</p>

        <button
          className={`${styles.button} ${added ? styles.added : ''}`}
          onClick={() => setAdded(!added)}
        >
          {added ? 'Added ✓' : 'Add to Itinerary'}
        </button>
      </div>
    </div>
  )
}