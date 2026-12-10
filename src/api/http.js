import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

export function apiErrorMessage(error, fallback = 'The request could not be completed.') {
  return error?.response?.data?.error || error?.response?.data?.message || error?.message || fallback
}
