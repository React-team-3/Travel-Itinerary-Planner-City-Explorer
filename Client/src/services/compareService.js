const COMPARE_KEY = 'tripcraft_compare'

export function getCompareList() {
  try {
    const raw = localStorage.getItem(COMPARE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error('Failed to read compare list from localStorage:', error)
    return []
  }
}

export function saveCompareList(ids) {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(ids))
  } catch (error) {
    console.error('Failed to save compare list to localStorage:', error)
  }
}

export function clearCompareList() {
  try {
    localStorage.removeItem(COMPARE_KEY)
  } catch (error) {
    console.error('Failed to clear compare list from localStorage:', error)
  }
}