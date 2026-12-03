import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Wallet, PiggyBank, ChevronDown } from 'lucide-react';
import { ROUTES } from '../../routes/routePaths';
import * as tripService from '../../services/tripService';
import * as expenseService from '../../services/expenseService';
import BudgetCard from '../../components/BudgetCard/BudgetCard';
import ExpenseCategoryChart from '../../components/ExpenseCategoryChart/ExpenseCategoryChart';
import ExpenseCard from '../../components/ExpenseCard/ExpenseCard';
import AddExpense from '../../components/AddExpense/AddExpense';
import styles from './BudgetOverview.module.css';

export default function BudgetOverview() {
  const [trips, setTrips] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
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
        console.error('Error loading budget overview:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedTrip =
    selectedTripId === 'all'
      ? null
      : trips.find((t) => String(t.id) === String(selectedTripId));

  const filteredExpenses =
    selectedTripId === 'all'
      ? expenses
      : expenses.filter((e) => String(e.tripId) === String(selectedTripId));

  const totalBudget =
    selectedTripId === 'all'
      ? trips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0)
      : Number(selectedTrip?.budget) || 0;

  const totalSpent = filteredExpenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );

  const remaining = totalBudget - totalSpent;

  const rawPercentage =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const barWidth = Math.min(rawPercentage, 100);
  const isOverBudget = totalSpent > totalBudget && totalBudget > 0;

  const recentExpenses = [...filteredExpenses]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 4);

  const handleSaveExpense = async (newExpenseData) => {
    await expenseService.create(newExpenseData);
    const updatedExpenses = await expenseService.getAll();
    setExpenses(updatedExpenses);
    setIsModalOpen(false);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingBox}>Loading budget overview...</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.titleGroup}>
          <h1 className={styles.pageTitle}>Budget Overview</h1>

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

        <Link to={ROUTES.TRIPS} className={styles.viewTripsBtn}>
          View All Trips
        </Link>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <BudgetCard
            title="Total Budget"
            amount={totalBudget}
            subtitle={`$${totalBudget.toLocaleString()} total`}
            icon={Landmark}
            variant="budget"
          />
        </div>

        <div className="col-12 col-md-4">
          <BudgetCard
            title="Total Spent"
            amount={totalSpent}
            subtitle={`$${totalSpent.toLocaleString()} total`}
            icon={Wallet}
            variant="spent"
          />
        </div>

        <div className="col-12 col-md-4">
          <BudgetCard
            title="Remaining"
            amount={remaining}
            subtitle={`$${totalBudget.toLocaleString()} total`}
            icon={PiggyBank}
            variant="remaining"
          />
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-5">
          <div className={styles.panelCard}>
            <h2 className={styles.panelTitle}>Budget Progress</h2>

            <div className={styles.progressPercent}>{rawPercentage}%</div>

            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressFill} ${
                  isOverBudget ? styles.progressFillOver : ''
                }`}
                style={{ width: `${barWidth}%` }}
              />
            </div>

            <p className={styles.progressCaption}>
              ${totalSpent.toLocaleString()} spent of $
              {totalBudget.toLocaleString()} total budget
            </p>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Category Breakdown</h2>
            </div>

            <ExpenseCategoryChart expenses={filteredExpenses} />
          </div>
        </div>
      </div>

      <div className={styles.panelCard}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Recent Expenses</h2>
          <Link to={ROUTES.EXPENSES} className={styles.viewAllLink}>
            View All
          </Link>
        </div>

        {recentExpenses.length > 0 ? (
          <div className={styles.recentList}>
            {recentExpenses.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
        ) : (
          <div className={styles.emptyRecent}>
            No expenses recorded for this trip yet.
          </div>
        )}

        <button
          type="button"
          className={styles.addExpenseBtn}
          onClick={() => setIsModalOpen(true)}
        >
          Add Expense
        </button>
      </div>

      <AddExpense
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveExpense}
        trips={trips}
        defaultTripId={selectedTripId}
      />
    </div>
  );
}