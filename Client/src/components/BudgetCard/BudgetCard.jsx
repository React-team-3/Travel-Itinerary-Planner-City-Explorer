import React from 'react';
import styles from './BudgetCard.module.css';

export default function BudgetCard({
  title,
  amount = 0,
  subtitle,
  icon: Icon,
  variant = 'budget',
  isCurrency = true,
}) {
  const numericAmount = Number(amount) || 0;
  const isNegative = numericAmount < 0;

  const formattedValue = isCurrency
    ? `${isNegative ? '-' : ''}$${Math.abs(numericAmount).toLocaleString()}`
    : numericAmount.toLocaleString();

  return (
    <div className={styles.card}>
      {Icon && (
        <div className={`${styles.iconBox} ${styles[variant] || styles.budget}`}>
          <Icon size={24} strokeWidth={2} />
        </div>
      )}

      <div className={styles.content}>
        <span className={styles.title}>{title}</span>
        <h3 className={`${styles.amount} ${isNegative ? styles.negative : ''}`}>
          {formattedValue}
        </h3>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </div>
    </div>
  );
}