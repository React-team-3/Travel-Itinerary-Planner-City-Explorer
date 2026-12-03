import React, { useState, useEffect } from 'react';
import styles from './ExpenseForm.module.css';

const CATEGORIES = [
  'Transportation',
  'Accommodation',
  'Food',
  'Activities',
  'Shopping',
  'Other',
];

const getTodayISO = () => new Date().toISOString().split('T')[0];

export default function ExpenseForm({
  initialData = null,
  trips = [],
  defaultTripId = 1,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Accommodation');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [tripId, setTripId] = useState(
    defaultTripId && defaultTripId !== 'all' ? Number(defaultTripId) : 1
  );
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setAmount(initialData.amount !== undefined ? String(initialData.amount) : '');
      setCategory(initialData.category || 'Accommodation');
      setDate(initialData.date || getTodayISO());
      setNotes(initialData.notes || '');
      setTripId(Number(initialData.tripId) || 1);
    } else {
      setName('');
      setAmount('');
      setCategory('Accommodation');
      setDate(getTodayISO());
      setNotes('');
      setTripId(
        defaultTripId && defaultTripId !== 'all'
          ? Number(defaultTripId)
          : trips[0]?.id || 1
      );
    }
    setErrors({});
  }, [initialData, defaultTripId, trips]);

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Expense name is required';
    }
    if (!amount || Number(amount) <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0';
    }
    if (!date) {
      nextErrors.date = 'Date is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      name: name.trim(),
      amount: Number(amount),
      category,
      date,
      notes: notes.trim(),
      tripId: Number(tripId) || 1,
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {trips.length > 0 && defaultTripId === 'all' && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="expense-trip">
            Trip
          </label>
          <select
            id="expense-trip"
            className={styles.select}
            value={tripId}
            onChange={(e) => setTripId(Number(e.target.value))}
          >
            {trips.map((trip) => (
              <option key={trip.id} value={trip.id}>
                {trip.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={styles.rowTwo}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="expense-name">
            Expense Name
          </label>
          <input
            id="expense-name"
            type="text"
            className={styles.input}
            placeholder="e.g. Hotel booking"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <span className={styles.error}>{errors.name}</span>}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="expense-amount">
            Amount
          </label>
          <input
            id="expense-amount"
            type="number"
            min="1"
            step="any"
            className={styles.input}
            placeholder="600"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {errors.amount && <span className={styles.error}>{errors.amount}</span>}
        </div>
      </div>

      <div className={styles.rowTwo}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="expense-category">
            Category
          </label>
          <select
            id="expense-category"
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="expense-date">
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            className={styles.input}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {errors.date && <span className={styles.error}>{errors.date}</span>}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="expense-notes">
          Notes
        </label>
        <textarea
          id="expense-notes"
          className={styles.textarea}
          placeholder="4 nights stay"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className={styles.footer}>
        {onCancel && (
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button type="submit" className={styles.saveBtn}>
          {initialData ? 'Update Expense' : 'Save Expense'}
        </button>
      </div>
    </form>
  );
}