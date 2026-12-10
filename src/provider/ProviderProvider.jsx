import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, apiErrorMessage } from '../api/http.js'
import { mapProviderBooking } from '../api/centerMappers.js'
import { useAuth } from '../auth/useAuth.js'
import { useNotice } from '../context/NoticeContext.jsx'
import { ProviderContext } from './ProviderContext.js'

const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const emptyCenter = {
  name: '',
  description: '',
  address: '',
  city: '',
  pinCode: '',
  serviceTypes: [],
  ageGroups: [],
  hours247: false,
  capacity: 1,
  hourlyPrice: 0,
  dailyPrice: 0,
  monthlyPrice: 0,
  availability: weekDays.map((_, dayOfWeek) => ({ dayOfWeek, active: false, startTime: '09:00', endTime: '17:00' })),
  holidays: [],
}

function providerView(profile) {
  return {
    ownerName: profile.name,
    email: profile.email,
    mobile: profile.phone,
    centerName: profile.centerName || '',
    verification: profile.status || 'pending',
    feedback: profile.feedback || '',
    documents: (profile.documents || []).map((document) => document.originalName),
    documentRecords: profile.documents || [],
  }
}

function rawCenter(center) {
  if (!center) return emptyCenter
  return {
    name: center.name,
    description: center.description,
    address: center.address,
    city: center.city,
    pinCode: center.pinCode,
    serviceTypes: [...center.serviceTypes],
    ageGroups: [...center.ageGroups],
    hours247: center.hours247,
    capacity: center.capacity,
    hourlyPrice: center.pricing.hourly,
    dailyPrice: center.pricing.daily,
    monthlyPrice: center.pricing.monthly,
    availability: center.availability,
    holidays: center.holidays || [],
  }
}

function centerView(center) {
  if (!center) return null
  const firstActive = center.availability.find((day) => day.active)
  return {
    ...center,
    photos: [],
    facilities: [],
    ageGroups: center.ageGroups,
    openTime: firstActive?.startTime || '09:00',
    closeTime: firstActive?.endTime === '24:00' ? '23:45' : firstActive?.endTime || '17:00',
    open247: center.hours247,
    photoFileNames: [],
  }
}

function availabilityView(center) {
  const record = center || emptyCenter
  const active = record.availability.filter((day) => day.active)
  const firstActive = active[0]
  return {
    workingDays: active.map((day) => weekDays[day.dayOfWeek]),
    openTime: firstActive?.startTime || '09:00',
    closeTime: firstActive?.endTime === '24:00' ? '23:45' : firstActive?.endTime || '17:00',
    open247: record.hours247,
    slots: [],
    holidays: record.holidays.map((date) => ({ id: date, date, label: 'Center closure' })),
  }
}

function centerPayload(center) {
  return {
    name: center.name,
    description: center.description || '',
    address: center.address,
    city: center.city,
    pinCode: center.pinCode,
    serviceTypes: center.serviceTypes,
    ageGroups: center.ageGroups,
    hours247: center.hours247,
    capacity: Number(center.capacity),
    hourlyPrice: Number(center.hourlyPrice),
    dailyPrice: Number(center.dailyPrice),
    monthlyPrice: Number(center.monthlyPrice),
    availability: center.availability,
    holidays: center.holidays || [],
  }
}

export function ProviderProvider({ children }) {
  const { user, updateUser } = useAuth()
  const showNotice = useNotice()
  const [provider, setProvider] = useState(() => providerView({
    name: user.name, email: user.email, phone: user.phone, provider: {},
  }))
  const [center, setCenter] = useState(null)
  const [centerRecord, setCenterRecord] = useState(null)
  const [caregivers, setCaregivers] = useState([])
  const [availability, setAvailability] = useState(availabilityView(null))
  const [pricing, setPricing] = useState({ hourly: 0, daily: 0, monthly: 0, currency: 'INR' })
  const [bookings, setBookings] = useState([])
  const [cctv, setCctv] = useState(null)
  const [cctvRecords, setCctvRecords] = useState([])
  const [recommendedCoverageAreas, setRecommendedCoverageAreas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [profileResponse, centersResponse, bookingsResponse, caregiversResponse, cctvResponse] = await Promise.all([
        api.get('/provider/profile'),
        api.get('/provider/centers'),
        api.get('/provider/bookings'),
        api.get('/provider/caregivers'),
        api.get('/provider/cctv').catch(() => ({ data: { cctv: null, records: [], recommendedCoverageAreas: [] } })),
      ])
      const nextProvider = providerView(profileResponse.data.provider)
      const firstCenter = centersResponse.data.centers[0] || null
      const nextCenterRecord = rawCenter(firstCenter)
      setProvider(nextProvider)
      setCenterRecord(firstCenter ? nextCenterRecord : null)
      setCenter(centerView(firstCenter))
      setAvailability(availabilityView(firstCenter))
      setPricing(firstCenter ? {
        hourly: firstCenter.pricing.hourly,
        daily: firstCenter.pricing.daily,
        monthly: firstCenter.pricing.monthly,
        currency: 'INR',
      } : { hourly: 0, daily: 0, monthly: 0, currency: 'INR' })
      setBookings(bookingsResponse.data.bookings.map(mapProviderBooking))
      setCaregivers(caregiversResponse.data.caregivers)
      setCctv(cctvResponse?.data?.cctv || null)
      setCctvRecords(cctvResponse?.data?.records || [])
      setRecommendedCoverageAreas(cctvResponse?.data?.recommendedCoverageAreas || [])
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not load your provider workspace.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh, user.id])

  const updateProvider = useCallback(async (updates) => {
    const payload = {
      ...(updates.ownerName !== undefined ? { name: updates.ownerName } : {}),
      ...(updates.email !== undefined ? { email: updates.email } : {}),
      ...(updates.mobile !== undefined ? { phone: updates.mobile } : {}),
      ...(updates.centerName !== undefined ? { centerName: updates.centerName } : {}),
    }
    const { data } = await api.patch('/provider/profile', payload)
    const next = providerView({
      ...data.profile,
      status: data.profile.provider.status,
      feedback: data.profile.provider.feedback,
      centerName: data.profile.provider.centerName,
      documents: provider.documentRecords,
    })
    setProvider(next)
    updateUser({ name: next.ownerName, email: next.email, phone: next.mobile })
    showNotice('Provider account details saved.')
  }, [provider.documentRecords, showNotice, updateUser])

  const updateCenter = useCallback(async (updates) => {
    const payload = centerPayload({ ...(centerRecord || emptyCenter), ...updates })
    const response = centerRecord
      ? await api.patch(`/provider/centers/${center.id}`, payload)
      : await api.post('/provider/centers', payload)
    const saved = response.data.center
    const nextRaw = rawCenter(saved)
    setCenterRecord(nextRaw)
    setCenter(centerView(saved))
    setAvailability(availabilityView(saved))
    setPricing({ hourly: saved.pricing.hourly, daily: saved.pricing.daily, monthly: saved.pricing.monthly, currency: 'INR' })
    setProvider((current) => ({ ...current, centerName: saved.name, verification: current.verification }))
    showNotice(centerRecord ? 'Center changes saved and sent for review.' : 'Center submitted for admin review.')
    return saved
  }, [center, centerRecord, showNotice])

  const saveCaregiver = useCallback(async (details) => {
    const response = details.id
      ? await api.patch(`/provider/caregivers/${details.id}`, details)
      : await api.post('/provider/caregivers', details)
    const saved = response.data.caregiver
    setCaregivers((current) => details.id ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current])
    showNotice(details.id ? 'Caregiver updated and sent for verification.' : 'Caregiver added and sent for verification.')
  }, [showNotice])

  const toggleCaregiver = useCallback(async (id) => {
    const current = caregivers.find((item) => item.id === id)
    if (!current) return
    const { data } = await api.patch(`/provider/caregivers/${id}/enabled`, { enabled: !current.enabled })
    setCaregivers((items) => items.map((item) => item.id === id ? data.caregiver : item))
    showNotice(`Caregiver ${data.caregiver.enabled ? 'enabled' : 'disabled'}.`)
  }, [caregivers, showNotice])

  const updateAvailability = useCallback(async (updates) => {
    if (!centerRecord) {
      showNotice('Create a center profile before setting availability.')
      return
    }
    const working = new Set(updates.workingDays)
    const availabilityRows = weekDays.map((day, dayOfWeek) => ({
      dayOfWeek,
      active: working.has(day),
      startTime: updates.open247 ? '00:00' : updates.openTime,
      endTime: updates.open247 ? '24:00' : updates.closeTime,
    }))
    const holidays = (updates.holidays || availability.holidays).map((holiday) => typeof holiday === 'string' ? holiday : holiday.date)
    await updateCenter({ availability: availabilityRows, hours247: updates.open247, holidays })
  }, [availability.holidays, centerRecord, showNotice, updateCenter])

  const addHoliday = useCallback(async (holiday) => {
    const dates = [...new Set([...(centerRecord?.holidays || []), holiday.date])]
    await updateCenter({ holidays: dates })
  }, [centerRecord, updateCenter])

  const removeHoliday = useCallback(async (holidayId) => {
    const dates = (centerRecord?.holidays || []).filter((date) => date !== holidayId)
    await updateCenter({ holidays: dates })
  }, [centerRecord, updateCenter])

  const updatePricing = useCallback(async (updates) => {
    if (!centerRecord) {
      showNotice('Create a center profile before setting prices.')
      return
    }
    await updateCenter({ hourlyPrice: updates.hourly, dailyPrice: updates.daily, monthlyPrice: updates.monthly })
  }, [centerRecord, showNotice, updateCenter])

  const updateBookingStatus = useCallback(async (bookingId, status) => {
    if (!['confirmed', 'rejected'].includes(status)) return
    const { data } = await api.patch(`/provider/bookings/${bookingId}/status`, { status })
    setBookings((current) => current.map((booking) => booking.id === bookingId ? { ...booking, status: data.status } : booking))
    showNotice(`Booking request ${status === 'confirmed' ? 'accepted' : 'declined'}.`)
  }, [showNotice])

  const uploadDocuments = useCallback(async (files, kind = 'other') => {
    const uploaded = []
    for (const file of files) {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('kind', kind)
      const { data } = await api.post('/provider/documents', formData)
      uploaded.push(data.document)
    }
    await refresh()
    showNotice(`${uploaded.length} document${uploaded.length === 1 ? '' : 's'} uploaded securely for review.`)
    return uploaded
  }, [refresh, showNotice])

  const saveCctv = useCallback(async (payload, centerId) => {
    const targetId = centerId || center?.id
    const { data } = await api.put('/provider/cctv', { ...payload, ...(targetId ? { centerId: targetId } : {}) })
    const saved = data.cctv
    setCctv(saved)
    setCctvRecords((current) => {
      const exists = current.some((item) => item.centerId === saved.centerId)
      return exists ? current.map((item) => item.centerId === saved.centerId ? saved : item) : [saved, ...current]
    })
    showNotice(data.message || 'CCTV details saved and submitted for admin verification.')
    return saved
  }, [center?.id, showNotice])

  const earnings = useMemo(() => bookings
    .filter((booking) => ['confirmed', 'completed'].includes(booking.status))
    .map((booking) => ({
      id: booking.id,
      date: booking.date,
      description: `${booking.plan} care at ${center?.name || 'your centre'}`,
      bookingId: booking.id,
      amount: booking.amount,
      status: 'confirmed',
    }))
    .sort((a, b) => b.date.localeCompare(a.date)), [bookings, center?.name])

  const value = useMemo(() => ({
    provider, center, caregivers, availability, pricing, bookings, earnings,
    cctv, cctvRecords, recommendedCoverageAreas,
    loading, error, refresh,
    updateProvider, updateCenter, saveCaregiver, toggleCaregiver,
    updateAvailability, addHoliday, removeHoliday, updatePricing, updateBookingStatus, uploadDocuments, saveCctv,
  }), [
    provider, center, caregivers, availability, pricing, bookings, earnings, cctv, cctvRecords, recommendedCoverageAreas,
    loading, error, refresh, updateProvider, updateCenter, saveCaregiver, toggleCaregiver, updateAvailability,
    addHoliday, removeHoliday, updatePricing, updateBookingStatus, uploadDocuments, saveCctv,
  ])

  return <ProviderContext.Provider value={value}>{children}</ProviderContext.Provider>
}
