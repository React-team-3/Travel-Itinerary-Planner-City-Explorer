import React, { useEffect, useRef } from 'react'
import { Marker, Tooltip } from 'react-leaflet'
import L from 'leaflet'
import styles from './MapMarker.module.css'
import LocationPopup from '../LocationPopup/LocationPopup'

export default function MapMarker({ place, isSelected, onSelect }) {
  const markerRef = useRef(null)

  const icon = L.divIcon({
    className: styles.wrapper,
    html: `<div class="${styles.pin} ${isSelected ? styles.selected : ''}"><span></span></div>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -40],
    tooltipAnchor: [14, -24],
  })

  useEffect(() => {
    if (isSelected) {
      setTimeout(() => markerRef.current?.openPopup(), 1200)
    }
  }, [isSelected])

  return (
    <Marker
      ref={markerRef}
      position={place.position}
      icon={icon}
      eventHandlers={{ click: () => onSelect(place) }}
    >
      <Tooltip direction="right" permanent>
        {place.name}
      </Tooltip>

      <LocationPopup place={place} />
    </Marker>
  )
}