import React from 'react';
import styles from './StatsCard.module.css';

export default function StatsCard({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  variant = 'sage',
}) {
  return (
    <div className={styles.card}>
      <div className={styles.topRow}>
        {Icon && (
          <div className={`${styles.iconBox} ${styles[variant] || styles.sage}`}>
            <Icon size={21} strokeWidth={2} />
          </div>
        )}
        {badge && <span className={styles.badge}>{badge}</span>}
      </div>

      <div className={styles.bottomRow}>
        <span className={styles.title}>{title}</span>
        <h3 className={styles.value}>{value}</h3>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </div>
    </div>
  );
}