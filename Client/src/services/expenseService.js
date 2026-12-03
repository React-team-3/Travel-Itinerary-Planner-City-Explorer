import { mockExpenses } from '../data/mockExpenses';

const STORAGE_KEY = 'wanderly_expenses';

const loadExpenses = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    console.error('Failed to read expenses from storage:', error);
  }
  return [...mockExpenses];
};

let expensesStore = loadExpenses();

const saveExpenses = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expensesStore));
  } catch (error) {
    console.error('Failed to save expenses to storage:', error);
  }
};

// Mock service. Later we only change the inside of these functions to call the real API.
export const getAll = async () => {
  return [...expensesStore];
};

export const getById = async (id) => {
  return expensesStore.find((item) => String(item.id) === String(id));
};

export const getByTripId = async (tripId) => {
  return expensesStore.filter((item) => String(item.tripId) === String(tripId));
};

export const create = async (expenseData) => {
  const nextId =
    expensesStore.length > 0
      ? Math.max(...expensesStore.map((item) => Number(item.id) || 0)) + 1
      : 1;

  const newExpense = {
    id: nextId,
    tripId: Number(expenseData.tripId) || 1,
    name: expenseData.name.trim(),
    amount: Number(expenseData.amount),
    category: expenseData.category || 'Other',
    date: expenseData.date,
    notes: expenseData.notes ? expenseData.notes.trim() : '',
  };

  expensesStore = [newExpense, ...expensesStore];
  saveExpenses();
  return newExpense;
};

export const update = async (id, updatedData) => {
  let updatedItem = null;

  expensesStore = expensesStore.map((item) => {
    if (String(item.id) === String(id)) {
      updatedItem = {
        ...item,
        ...updatedData,
        id: item.id,
        tripId:
          updatedData.tripId !== undefined
            ? Number(updatedData.tripId)
            : item.tripId,
        amount:
          updatedData.amount !== undefined
            ? Number(updatedData.amount)
            : item.amount,
      };
      return updatedItem;
    }
    return item;
  });

  saveExpenses();
  return updatedItem;
};

export const remove = async (id) => {
  expensesStore = expensesStore.filter((item) => String(item.id) !== String(id));
  saveExpenses();
  return true;
};