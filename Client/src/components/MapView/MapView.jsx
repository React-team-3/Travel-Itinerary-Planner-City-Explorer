import React, { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Polyline, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './MapView.module.css'

import MapMarker from '../MapMarker/MapMarker'
import PlacesList from '../PlacesList/PlacesList'

import { getAll as getTrips } from '../../services/tripService'
import { getAll as getDestinations } from '../../services/destinationService'
import { getAll as getActivities } from '../../services/activityService'
import { mockPlaceDetails } from '../../data/mockPlaceDetails'

function FlyToPlace({ place }) {
  const map = useMap()

  useEffect(() => {
    if (place) {
      map.flyTo(place.position, 15, { duration: 1 })
    }
  }, [place, map])

  return null
}

export default function MapView() {
  const [trips, setTrips] = useState([])
  const [destinations, setDestinations] = useState([])
  const [activities, setActivities] = useState([])
  const [selectedTrip, setSelectedTrip] = useState('')
  const [selectedPlace, setSelectedPlace] = useState(null)
  const [checkedIds, setCheckedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [images, setImages] = useState({})
  const [open, setOpen] = useState(false)

  useEffect(() => {
    async function loadData() {
      const tripsData = await getTrips()
      const destinationsData = await getDestinations()
      const activitiesData = await getActivities()

      setTrips(tripsData)
      setDestinations(destinationsData)
      setActivities(activitiesData)

      if (tripsData.length > 0) {
        setSelectedTrip(String(tripsData[0].id))
      }

      setLoading(false)
    }

    loadData()
  }, [])

  useEffect(() => {
    Object.entries(mockPlaceDetails).forEach(([id, details]) => {
      fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${details.wiki}`)
        .then((response) => response.json())
        .then((data) => {
          setImages((oldImages) => ({ ...oldImages, [id]: data.thumbnail?.source }))
        })
        .catch(() => {})
    })
  }, [])

  const currentTrip = trips.find((trip) => String(trip.id) === selectedTrip)

  const currentDestination = destinations.find(
    (destination) => destination.id === currentTrip?.destinationId
  )

  const places = activities
    .filter((activity) => String(activity.tripId) === selectedTrip)
    .filter((activity) => activity.lat && activity.lng)
    .map((activity) => ({
      id: activity.id,
      name: activity.name,
      placeName: activity.place,
      city: currentTrip?.destinationName,
      day: activity.day,
      time: `${activity.startTime} - ${activity.endTime}`,
      position: [activity.lat, activity.lng],
      description: mockPlaceDetails[activity.id]?.description || '',
      image: images[activity.id] || currentDestination?.image || '',
    }))

  function handleTripChange(tripId) {
    setSelectedTrip(String(tripId))
    setSelectedPlace(null)
    setCheckedIds([])
    setOpen(false)
  }

  function handleCheck(placeId) {
    if (checkedIds.includes(placeId)) {
      setCheckedIds(checkedIds.filter((id) => id !== placeId))
    } else {
      setCheckedIds([...checkedIds, placeId])
    }
  }

  if (loading) {
    return <div className={styles.message}>Loading your trip map...</div>
  }

  return (
    <div>
      <div className={styles.dropdown}>
        <button className={styles.dropdownButton} onClick={() => setOpen(!open)}>
          <i className="fa-regular fa-calendar"></i>
          <span>{currentTrip?.name}</span>
          <i className={`fa-solid ${open ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
        </button>

        {open && (
          <div className={styles.dropdownList}>
            {trips.map((trip) => (
              <button
                key={trip.id}
                className={`${styles.dropdownItem} ${String(trip.id) === selectedTrip ? styles.dropdownActive : ''}`}
                onClick={() => handleTripChange(trip.id)}
              >
                {trip.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {currentDestination ? (
        <div className={styles.layout}>
          <div className={styles.mapBox}>
            <MapContainer
              key={currentTrip.id}
              center={[currentDestination.lat, currentDestination.lng]}
              zoom={13}
              className={styles.map}
            >
              <TileLayer
                attribution="Tiles &copy; Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
              />

              <Polyline
                positions={places.map((place) => place.position)}
                pathOptions={{ color: '#2F4A3D', weight: 4, opacity: 0.8 }}
              />

              <FlyToPlace place={selectedPlace} />

              {places.map((place) => (
                <MapMarker
                  key={place.id}
                  place={place}
                  isSelected={selectedPlace?.id === place.id}
                  onSelect={setSelectedPlace}
                />
              ))}
            </MapContainer>
          </div>

          <PlacesList
            places={places}
            selectedPlace={selectedPlace}
            onSelect={setSelectedPlace}
            checkedIds={checkedIds}
            onCheck={handleCheck}
            onClear={() => setCheckedIds([])}
          />
        </div>
      ) : (
        <div className={styles.message}>Please select a trip to explore its map.</div>
      )}
    </div>
  )
}