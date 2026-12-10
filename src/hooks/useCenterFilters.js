import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, apiErrorMessage } from '../api/http.js'
import { mapCenter } from '../api/centerMappers.js'

const ageQueryMap = {
  under2: 'Infant',
  '2to4': 'Toddler',
  '4to8': 'Preschool',
}

export function useCenterFilters(initial = {}) {
  const [filters, setFilters] = useState({
    location: initial.location || '',
    age: initial.age || '',
    time: initial.time || '',
    maxPrice: initial.maxPrice || '',
    open247: Boolean(initial.open247 || initial.time === 'anytime'),
    sort: 'recommended',
  })
  const [centers, setCenters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestSeq = useRef(0)

  const fetchCenters = useCallback(async (activeFilters) => {
    const seq = requestSeq.current + 1
    requestSeq.current = seq
    setLoading(true)
    setError('')

    const params = {}
    const trimmedLocation = activeFilters.location.trim()
    if (trimmedLocation) params.location = trimmedLocation
    if (activeFilters.open247 || activeFilters.time === 'anytime') params.hours247 = 'true'
    else if (activeFilters.time === 'day') params.hours247 = 'false'
    if (activeFilters.maxPrice) params.maxPrice = activeFilters.maxPrice
    if (activeFilters.age && ageQueryMap[activeFilters.age]) {
      params.ageGroup = ageQueryMap[activeFilters.age]
    }

    try {
      const { data } = await api.get('/centers', { params })
      if (requestSeq.current === seq) {
        setCenters((data.centers || []).map(mapCenter))
      }
    } catch (requestError) {
      if (requestSeq.current === seq) {
        setError(apiErrorMessage(requestError, 'Could not load childcare centres from the server.'))
      }
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchCenters(filters)
    }, 200)
    return () => window.clearTimeout(timer)
  }, [filters.location, filters.age, filters.time, filters.maxPrice, filters.open247, fetchCenters])

  const filteredCenters = useMemo(() => {
    const matches = [...centers]
    if (filters.sort === 'price-low') matches.sort((a, b) => a.price - b.price)
    if (filters.sort === 'price-high') matches.sort((a, b) => b.price - a.price)
    if (filters.sort === 'rating') matches.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    return matches
  }, [centers, filters.sort])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clearFilters = () => setFilters({ location: '', age: '', time: '', maxPrice: '', open247: false, sort: 'recommended' })
  const reload = () => fetchCenters(filters)

  return { filters, updateFilter, clearFilters, filteredCenters, loading, error, reload }
}
