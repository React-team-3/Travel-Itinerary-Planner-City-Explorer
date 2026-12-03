import React from 'react';
import {
  BedDouble,
  Utensils,
  Bus,
  Ticket,
  ShoppingBag,
  Receipt,
  MoreHorizontal,
} from 'lucide-react';
import styles from './ExpenseCard.module.css';

export const CATEGORY_META = {
  Accommodation: {
    icon: BedDouble,
    bg: '#fcece7',
    color: '#df7356',
  },
  Food: {
    icon: Utensils,
    bg: '#fdf3e1',
    color: '#d89d43',
  },
  Transportation: {
    icon: Bus,
    bg: '#e7f0f5',
    color: '#4c7a96',
  },
  Activities: {
    icon: Ticket,
    bg: '#efeaf4',
    color: '#6d597a',
  },
  Shopping: {
    icon: ShoppingBag,
    bg: '#fbe9e7',
    color: '#c95f49',
  },
  Other: {
    icon: Receipt,
    bg: '#eff1ef',
    color: '#6e7570',
  },
};

export const formatExpenseDate = (dateStr) => {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function ExpenseCard({
  expense,
  onEdit,
  onDelete,
  showNotes = false,
}) {
  if (!expense) return null;

  const meta = CATEGORY_META[expense.category] || CATEGORY_META.Other;
  const IconComponent = meta.icon;

  return (
    <div className={styles.row}>
      <div className={styles.itemCell}>
        <div
          className={styles.iconBadge}
          style={{ backgroundColor: meta.bg, color: meta.color }}
        >
          <IconComponent size={18} strokeWidth={2} />
        </div>

        <div className={styles.titleWrap}>
          <span className={styles.name}>{expense.name}</span>
          {showNotes && expense.notes && (
            <span className={styles.notes}>{expense.notes}</span>
          )}
        </div>
      </div>

      <div className={styles.amount}>
        ${Number(expense.amount || 0).toLocaleString()}
      </div>

      <div className={styles.date}>{formatExpenseDate(expense.date)}</div>

      <div className={styles.category}>
        <IconComponent size={15} style={{ color: meta.color }} />
        <span>{expense.category}</span>
      </div>

      <div className={styles.actions}>
        {onEdit || onDelete ? (
          <>
            {onEdit && (
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.editBtn}`}
                onClick={() => onEdit(expense)}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.deleteBtn}`}
                onClick={() => onDelete(expense)}
              >
                Delete
              </button>
            )}
          </>
        ) : (
          <span className={styles.dots}>
            <MoreHorizontal size={18} />
          </span>
        )}
      </div>
    </div>
  );
}