import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import ExpenseForm from '../ExpenseForm/ExpenseForm';
import styles from './AddExpense.module.css';

export default function AddExpense({
  isOpen,
  onClose,
  onSave,
  initialData = null,
  trips = [],
  defaultTripId = 1,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            {initialData ? 'Edit Expense' : 'Add Expense'}
          </h3>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <ExpenseForm
          initialData={initialData}
          trips={trips}
          defaultTripId={defaultTripId}
          onSubmit={onSave}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}