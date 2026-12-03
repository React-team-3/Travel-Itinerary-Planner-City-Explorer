import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ChevronDown, Receipt } from 'lucide-react';
import { ROUTES } from '../../routes/routePaths';
import * as tripService from '../../services/tripService';
import * as expenseService from '../../services/expenseService';
import ExpenseCard from '../../components/ExpenseCard/ExpenseCard';
import AddExpense from '../../components/AddExpense/AddExpense';
import styles from './Expenses.module.css';

const CATEGORIES = [
  'All Categories',
  'Transportation',
  'Accommodation',
  'Food',
  'Activities',
  'Shopping',
  'Other',
];

export default function Expenses() {
  const [trips, setTrips] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [sortBy, setSortBy] = useState('newest');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        const [tripsData, expensesData] = await Promise.all([
          tripService.getAll(),
          expenseService.getAll(),
        ]);

        if (!isMounted) return;

        const safeTrips = Array.isArray(tripsData) ? tripsData : [];
        const safeExpenses = Array.isArray(expensesData) ? expensesData : [];

        setTrips(safeTrips);
        setExpenses(safeExpenses);

        if (safeTrips.length > 0) {
          setSelectedTripId(String(safeTrips[0].id));
        } else {
          setSelectedTripId('all');
        }
      } catch (error) {
        console.error('Error loading expenses:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = expenses.filter((item) => {
      const matchesTrip =
        selectedTripId === 'all' ||
        String(item.tripId) === String(selectedTripId);

      const matchesCategory =
        selectedCategory === 'All Categories' ||
        item.category === selectedCategory;

      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.notes?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query);

      return matchesTrip && matchesCategory && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.date) - new Date(a.date);
      }
      if (sortBy === 'oldest') {
        return new Date(a.date) - new Date(b.date);
      }
      if (sortBy === 'highest') {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      }
      if (sortBy === 'lowest') {
        return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      }
      return 0;
    });
  }, [expenses, selectedTripId, selectedCategory, searchQuery, sortBy]);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (expense) => {
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
  };

  const handleSaveExpense = async (formData) => {
    if (editingExpense) {
      await expenseService.update(editingExpense.id, formData);
    } else {
      await expenseService.create(formData);
    }

    const updatedList = await expenseService.getAll();
    setExpenses(updatedList);
    handleCloseModal();
  };

  const handleDeleteExpense = async (expense) => {
    const confirmed = window.confirm(
      `Delete "${expense.name}" ($${Number(expense.amount).toLocaleString()})?`
    );
    if (!confirmed) return;

    await expenseService.remove(expense.id);
    const updatedList = await expenseService.getAll();
    setExpenses(updatedList);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingBox}>Loading expenses...</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.titleGroup}>
          <h1 className={styles.pageTitle}>Expenses</h1>

          <div className={styles.tripSelectWrap}>
            <select
              className={styles.tripSelect}
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              aria-label="Select trip"
            >
              {trips.map((trip) => (
                <option key={trip.id} value={String(trip.id)}>
                  {trip.name}
                </option>
              ))}
              <option value="all">All Trips</option>
            </select>
            <ChevronDown size={16} className={styles.selectIcon} />
          </div>
        </div>

        <div className={styles.headerActions}>
          <Link to={ROUTES.TRIPS} className={styles.viewTripsBtn}>
            View All Trips
          </Link>

          <button
            type="button"
            className={styles.addBtn}
            onClick={handleOpenAdd}
          >
            <Plus size={18} />
            <span>Expense</span>
          </button>
        </div>
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Search</span>
          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search expenses"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Category</span>
          <div className={styles.filterSelectWrap}>
            <select
              className={styles.filterSelect}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className={styles.selectIcon} />
          </div>
        </div>

        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Sort by</span>
          <div className={styles.filterSelectWrap}>
            <select
              className={styles.filterSelect}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Amount</option>
              <option value="lowest">Lowest Amount</option>
            </select>
            <ChevronDown size={16} className={styles.selectIcon} />
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <span>Item</span>
          <span>Amount</span>
          <span>Date</span>
          <span>Category</span>
          <span className={styles.actionsCol}>Actions</span>
        </div>

        {visibleExpenses.length > 0 ? (
          visibleExpenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteExpense}
              showNotes
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            <Receipt size={32} />
            <p className={styles.emptyTitle}>No expenses found</p>
            <p className={styles.emptySub}>
              Try changing your filters or click "+ Expense" to add one.
            </p>
          </div>
        )}
      </div>

      <AddExpense
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveExpense}
        initialData={editingExpense}
        trips={trips}
        defaultTripId={selectedTripId}
      />
    </div>
  );
}