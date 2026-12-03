import { mockDashboard } from '../data/mockDashboard';
import * as tripService from './tripService';
import * as expenseService from './expenseService';
import * as activityService from './activityService';

const CATEGORIES = [
  'Transportation',
  'Accommodation',
  'Food',
  'Activities',
  'Shopping',
  'Other',
];

// Mock service. Later we only change the inside of these functions to call the real API.
export const getAll = async () => {
  return mockDashboard;
};

export const getDashboardSummary = async () => {
  const [tripsData, expensesData, activitiesData] = await Promise.all([
    tripService.getAll(),
    expenseService.getAll(),
    activityService.getAll(),
  ]);

  const trips = Array.isArray(tripsData) ? tripsData : [];
  const expenses = Array.isArray(expensesData) ? expensesData : [];
  const activities = Array.isArray(activitiesData) ? activitiesData : [];

  const totalTrips = trips.length;
  const upcomingTrips = trips.filter((t) => t.status === 'Upcoming').length;
  const ongoingTrips = trips.filter((t) => t.status === 'Ongoing').length;
  const completedTrips = trips.filter((t) => t.status === 'Completed').length;

  const totalBudget = trips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const remainingBudget = totalBudget - totalExpenses;

  const tripsWithSpent = trips.map((trip) => {
    const tripSpent = expenses
      .filter((e) => String(e.tripId) === String(trip.id))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    return {
      ...trip,
      spent: tripSpent,
      remaining: (Number(trip.budget) || 0) - tripSpent,
    };
  });

  const recentTrips = [...tripsWithSpent]
    .sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
    .slice(0, 4);

  const recentActivities = [...activities]
    .slice(-5)
    .reverse()
    .map((activity) => {
      const parentTrip = trips.find((t) => String(t.id) === String(activity.tripId));
      return {
        ...activity,
        tripName: parentTrip ? parentTrip.name : 'Trip',
        destinationName: parentTrip ? parentTrip.destinationName : '',
      };
    });

  const tripChartData = tripsWithSpent.map((trip) => ({
    name: trip.destinationName || trip.name,
    budget: Number(trip.budget) || 0,
    spent: trip.spent,
  }));

  const categoryChartData = CATEGORIES.map((category) => {
    const amount = expenses
      .filter((e) => e.category === category)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    return {
      name: category,
      value: amount,
      percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
    };
  }).filter((item) => item.value > 0);

  return {
    stats: {
      totalTrips,
      upcomingTrips,
      ongoingTrips,
      completedTrips,
      totalBudget,
      totalExpenses,
      remainingBudget,
    },
    recentTrips,
    recentActivities,
    tripChartData,
    categoryChartData,
    monthlyOverview: mockDashboard.monthlyOverview || [],
    savingsGoal: mockDashboard.savingsGoal || null,
  };
};