const icons = {
  Sunny: { icon: 'fa-solid fa-sun', color: '#F2A93B' },
  'Partly Cloudy': { icon: 'fa-solid fa-cloud-sun', color: '#F2A93B' },
  Cloudy: { icon: 'fa-solid fa-cloud', color: '#A4AEB8' },
  Rainy: { icon: 'fa-solid fa-cloud-showers-heavy', color: '#7C93AD' },
}

export function getWeatherIcon(condition) {
  return icons[condition] || icons.Cloudy
}

export function formatDay(date) {
  return new Date(date).toLocaleDateString('en-US', { weekday: 'short' })
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}