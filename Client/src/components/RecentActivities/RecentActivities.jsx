import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock } from 'lucide-react';
import { ROUTES } from '../../routes/routePaths';
import styles from './RecentActivities.module.css';

export default function RecentActivities({ activities = [] }) {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2 className={styles.title}>Recent Activities</h2>
        <Link to={ROUTES.ITINERARY} className={styles.viewAll}>
          Itinerary
        </Link>
      </div>

      {activities.length > 0 ? (
        <div className={styles.list}>
          {activities.map((activity) => (
            <div key={activity.id} className={styles.item}>
              <div className={styles.left}>
                <div className={styles.dayBadge}>
                  <span className={styles.dayLabel}>Day</span>
                  <span className={styles.dayNumber}>{activity.day || 1}</span>
                </div>

                <div className={styles.info}>
                  <span className={styles.activityName}>{activity.name}</span>
                  <div className={styles.meta}>
                    {activity.place && (
                      <span className={styles.metaItem}>
                        <MapPin size={12} />
                        {activity.place}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.right}>
                {activity.startTime && (
                  <span className={styles.timeBadge}>
                    <Clock size={11} />
                    {activity.startTime}
                    {activity.endTime ? ` - ${activity.endTime}` : ''}
                  </span>
                )}
                {activity.destinationName && (
                  <span className={styles.tripTag}>
                    {activity.destinationName}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.empty}>No activities scheduled yet.</div>
      )}
    </div>
  );
}