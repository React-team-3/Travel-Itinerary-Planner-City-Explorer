import { mockWeather } from '../data/mockWeather'

export const getAll = async () => {
  return mockWeather
}

export const getById = async (id) => {
  return mockWeather.find((item) => String(item.id) === String(id))
}