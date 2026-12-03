import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, Compass } from 'lucide-react';
import { ROUTES } from '../../routes/routePaths';
import styles from './RecentTrips.module.css';

const formatShortDate = (dateStr) => {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export default function RecentTrips({ trips = [] }) {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2 className={styles.title}>Recent Trips</h2>
        <Link to={ROUTES.TRIPS} className={styles.viewAll}>
          View All
        </Link>
      </div>

      {trips.length > 0 ? (
        <div className={styles.list}>
          {trips.map((trip) => {
            const statusKey = (trip.status || 'Upcoming').toLowerCase();
            return (
              <Link
                key={trip.id}
                to={`/trips/${trip.id}`}
                className={styles.tripItem}
              >
                <div className={styles.left}>
                  {trip.image ? (
                    <img
                      src={trip.image}
                      alt={trip.name}
                      className={styles.thumb}
                    />
                  ) : (
                    <div className={styles.thumbFallback}>
                      <Compass size={20} />
                    </div>
                  )}

                  <div className={styles.info}>
                    <span className={styles.tripName}>{trip.name}</span>
                    <div className={styles.meta}>
                      <span className={styles.metaItem}>
                        <MapPin size={12} />
                        {trip.destinationName}
                      </span>
                      <span className={styles.metaItem}>
                        <Calendar size={12} />
                        {formatShortDate(trip.startDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.right}>
                  <span
                    className={`${styles.statusBadge} ${
                      styles[statusKey] || styles.upcoming
                    }`}
                  >
                    {trip.status}
                  </span>
                  <span className={styles.budgetText}>
                    ${Number(trip.spent || 0).toLocaleString()} / $
                    {Number(trip.budget || 0).toLocaleString()}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className={styles.empty}>No trips available yet.</div>
      )}
    </div>
  );
}