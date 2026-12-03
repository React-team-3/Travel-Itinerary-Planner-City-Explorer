import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import styles from './DestinationDetails.module.css'
import { getAll } from '../../services/destinationService'
import { getFavorites, saveFavorites } from '../../services/favoriteService'
import { getCompareList, saveCompareList } from '../../services/compareService'
import DestinationDetailsCard from '../../components/DestinationDetailsCard/DestinationDetailsCard'

export default function DestinationDetails() {
  const params = useParams()
  const id = params.id || params.destinationId
  const navigate = useNavigate()

  const [destination, setDestination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [favoriteIds, setFavoriteIds] = useState([])
  const [compareIds, setCompareIds] = useState(() => getCompareList())
  const [compareNotice, setCompareNotice] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadDetails() {
      try {
        setError('')
        const [allDestinations, savedFavorites] = await Promise.all([
          getAll(),
          getFavorites(),
        ])

        if (isMounted) {
          const found = (allDestinations || []).find(
            (item) => String(item.id) === String(id)
          )
          setDestination(found || null)
          setFavoriteIds(savedFavorites || [])
        }
      } catch (err) {
        console.error('Failed to load destination details:', err)
        if (isMounted) {
          setError('Something went wrong while loading destination details. Please try again.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDetails()
    return () => {
      isMounted = false
    }
  }, [id])

  const handleToggleFavorite = async (destId) => {
    const updated = favoriteIds.includes(destId)
      ? favoriteIds.filter((favId) => favId !== destId)
      : [...favoriteIds, destId]

    setFavoriteIds(updated)
    try {
      await saveFavorites(updated)
    } catch (err) {
      console.error('Failed to save favorites:', err)
    }
  }

  const handleToggleCompare = (destId) => {
    setCompareNotice('')

    if (compareIds.includes(destId)) {
      const updated = compareIds.filter((itemId) => itemId !== destId)
      setCompareIds(updated)
      saveCompareList(updated)
      return
    }

    if (compareIds.length >= 3) {
      setCompareNotice('You can compare up to 3 destinations at the same time.')
      return
    }

    const updated = [...compareIds, destId]
    setCompareIds(updated)
    saveCompareList(updated)
  }

  return (
    <section className={styles.page}>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => navigate('/destinations')}
          >
            ← Back to Destinations
          </button>

          <div className={styles.quickLinks}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => navigate('/favorites')}
            >
              Favorites ({favoriteIds.length})
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => navigate('/compare')}
            >
              Compare ({compareIds.length})
            </button>
          </div>
        </div>

        {compareNotice && <p className={styles.notice}>{compareNotice}</p>}

        {loading ? (
          <div className={styles.stateBox}>Loading destination details...</div>
        ) : error ? (
          <div className={styles.stateBox}>
            <h2 className={styles.notFoundTitle}>Unable to load destination</h2>
            <p className={styles.notFoundText}>{error}</p>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : !destination ? (
          <div className={styles.stateBox}>
            <h2 className={styles.notFoundTitle}>Destination not found</h2>
            <p className={styles.notFoundText}>
              The destination you are looking for does not exist.
            </p>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => navigate('/destinations')}
            >
              Explore All Destinations
            </button>
          </div>
        ) : (
          <DestinationDetailsCard
            destination={destination}
            isFavorite={favoriteIds.includes(destination.id)}
            onToggleFavorite={handleToggleFavorite}
            isCompared={compareIds.includes(destination.id)}
            onToggleCompare={handleToggleCompare}
          />
        )}
      </div>
    </section>
  )
}