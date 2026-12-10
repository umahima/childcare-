import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, apiErrorMessage } from '../api/http.js'
import { mapCenter, mapParentBooking } from '../api/centerMappers.js'
import { useAuth } from '../auth/useAuth.js'
import { useNotice } from '../context/NoticeContext.jsx'

const DashboardContext = createContext(null)

function mapProfile(profile) {
  return { ...profile, mobile: profile.phone, address: profile.address || '' }
}

export function DashboardProvider({ children: appChildren }) {
  const { user, updateUser } = useAuth()
  const showNotice = useNotice()
  const [profile, setProfile] = useState(() => mapProfile(user))
  const [childrenList, setChildrenList] = useState([])
  const [bookings, setBookings] = useState([])
  const [payments, setPayments] = useState([])
  const [paymentsSummary, setPaymentsSummary] = useState({ totalPaid: 0, count: 0, completedCount: 0 })
  const [notifications, setNotifications] = useState([])
  const [reviews, setReviews] = useState([])
  const [centers, setCenters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [centersLoading, setCentersLoading] = useState(false)
  const [centersError, setCentersError] = useState('')
  const centerSearchSequence = useRef(0)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [profileResponse, childrenResponse, bookingsResponse, paymentsResponse, notificationsResponse, reviewsResponse] = await Promise.all([
        api.get('/parent/profile'),
        api.get('/parent/children'),
        api.get('/parent/bookings'),
        api.get('/parent/payments').catch(() => ({ data: { payments: [], summary: { totalPaid: 0, count: 0, completedCount: 0 } } })),
        api.get('/parent/notifications'),
        api.get('/parent/reviews'),
      ])
      setProfile(mapProfile(profileResponse.data.profile))
      setChildrenList(childrenResponse.data.children)
      setBookings(bookingsResponse.data.bookings.map(mapParentBooking))
      setNotifications(notificationsResponse.data.notifications || [])
      setReviews(reviewsResponse.data.reviews || [])
      if (paymentsResponse?.data) {
        setPayments(paymentsResponse.data.payments || [])
        setPaymentsSummary(paymentsResponse.data.summary || { totalPaid: 0, count: 0, completedCount: 0 })
      }
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not load your parent workspace.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh, user.id])

  const updateProfile = useCallback(async (nextProfile) => {
    const { data } = await api.patch('/parent/profile', {
      name: nextProfile.name,
      email: nextProfile.email,
      phone: nextProfile.mobile,
      address: nextProfile.address,
    })
    setProfile(mapProfile(data.profile))
    updateUser(data.profile)
    showNotice('Profile saved to your Little Steps account.')
  }, [updateUser, showNotice])

  const saveChild = useCallback(async (child) => {
    const payload = { name: child.name, dateOfBirth: child.dateOfBirth, notes: child.notes || '' }
    const { data } = child.id
      ? await api.patch(`/parent/children/${child.id}`, payload)
      : await api.post('/parent/children', payload)
    setChildrenList((current) => child.id
      ? current.map((item) => item.id === child.id ? data.child : item)
      : [...current, data.child])
    showNotice(child.id ? 'Child profile updated.' : 'Child profile saved.')
  }, [showNotice])

  const deleteChild = useCallback(async (childId) => {
    await api.delete(`/parent/children/${childId}`)
    setChildrenList((current) => current.filter((child) => child.id !== childId))
    showNotice('Child profile removed.')
  }, [showNotice])

  const searchCenters = useCallback(async (filters = {}) => {
    const requestId = centerSearchSequence.current + 1
    centerSearchSequence.current = requestId
    setCentersLoading(true)
    setCentersError('')
    const params = {}
    if (filters.city) params.city = filters.city
    else if (filters.location) params.location = filters.location
    if (filters.pinCode) params.pinCode = filters.pinCode
    if (filters.open247) params.hours247 = 'true'
    if (Number.isFinite(filters.maxPrice)) params.maxPrice = filters.maxPrice
    const ageGroups = { under2: 'Infant', '2to4': 'Toddler', '4to8': 'Preschool' }
    if (filters.ageGroup) params.ageGroup = ageGroups[filters.ageGroup] || filters.ageGroup
    if (filters.service) params.service = filters.service
    try {
      const { data } = await api.get('/centers', { params })
      const mapped = data.centers.map(mapCenter)
      if (centerSearchSequence.current === requestId) setCenters(mapped)
      return mapped
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Could not load available childcare centers.')
      if (centerSearchSequence.current === requestId) setCentersError(message)
      throw requestError
    } finally {
      if (centerSearchSequence.current === requestId) setCentersLoading(false)
    }
  }, [])

  const loadCenter = useCallback(async (centerId) => {
    const { data } = await api.get(`/centers/${centerId}`)
    return mapCenter(data.center)
  }, [])

  const createBooking = useCallback(async (details) => {
    const plan = details.plan.toLowerCase()
    const { data } = await api.post('/parent/bookings', {
      childId: details.childId,
      centerId: details.centerId,
      plan,
      startDate: details.date,
      endDate: details.endDate || details.date,
      startTime: details.startTime,
      endTime: details.endTime,
      service: details.service,
    })
    const booking = mapParentBooking({
      ...data.booking,
      centerId: details.centerId,
      childId: details.childId,
      center: data.booking.center || details.centerName,
      child: data.booking.child || details.childName,
      service: details.service,
      amount: data.booking.amount,
    })
    setBookings((current) => [booking, ...current])
    showNotice('Booking request sent. It is pending provider response.')
    return booking
  }, [showNotice])

  const cancelBooking = useCallback(async (bookingId) => {
    const { data } = await api.post(`/parent/bookings/${bookingId}/cancel`)
    setBookings((current) => current.map((item) => item.id === bookingId ? { ...item, status: data.status } : item))
    showNotice('Booking request cancelled.')
    return { success: true, message: 'Booking request cancelled.' }
  }, [showNotice])

  const makePayment = useCallback(async (paymentData) => {
    const { data } = await api.post('/parent/payments', paymentData)
    if (data.payment) {
      setPayments((curr) => [data.payment, ...curr])
      setPaymentsSummary((curr) => ({
        ...curr,
        totalPaid: curr.totalPaid + (data.payment.amount || 0),
        count: curr.count + 1,
        completedCount: curr.completedCount + 1,
      }))
    }
    if (paymentData.bookingId) {
      setBookings((curr) => curr.map((b) => b.id === paymentData.bookingId ? { ...b, paymentStatus: 'paid' } : b))
    }
    showNotice(data.message || 'Payment completed successfully.')
    return data
  }, [showNotice])

  const payBooking = useCallback(async (bookingId, paymentMethod = 'upi', details = {}) => {
    const { data } = await api.post(`/parent/bookings/${bookingId}/pay`, { paymentMethod, ...details })
    setBookings((curr) => curr.map((b) => b.id === bookingId ? { ...b, paymentStatus: 'paid' } : b))
    if (data.payment) {
      setPayments((curr) => [data.payment, ...curr])
      setPaymentsSummary((curr) => ({
        ...curr,
        totalPaid: curr.totalPaid + (data.payment.amount || 0),
        count: curr.count + 1,
        completedCount: curr.completedCount + 1,
      }))
    }
    showNotice('Payment processed! Booking marked as paid.')
    return data
  }, [showNotice])

  const fetchPayments = useCallback(async () => {
    try {
      const { data } = await api.get('/parent/payments')
      setPayments(data.payments || [])
      setPaymentsSummary(data.summary || { totalPaid: 0, count: 0, completedCount: 0 })
      return data
    } catch {
      return { payments: [], summary: { totalPaid: 0, count: 0, completedCount: 0 } }
    }
  }, [])

  const addReview = useCallback(async (details) => {
    const { data } = await api.post('/parent/reviews', details)
    setReviews((current) => [data.review, ...current])
    showNotice('Review submitted.')
  }, [showNotice])
  const markNotificationRead = useCallback(async (id) => {
    await api.patch(`/parent/notifications/${id}/read`)
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item))
  }, [])

  const value = useMemo(() => ({
    profile,
    children: childrenList,
    bookings,
    payments,
    paymentsSummary,
    subscriptions: [],
    notifications,
    reviews,
    centers,
    loading,
    error,
    centersLoading,
    centersError,
    refresh,
    updateProfile,
    saveChild,
    deleteChild,
    searchCenters,
    loadCenter,
    createBooking,
    cancelBooking,
    makePayment,
    payBooking,
    fetchPayments,
    addReview,
    markNotificationRead,
    markAllNotificationsRead: () => {},
    removeNotification: () => {},
  }), [
    profile, childrenList, bookings, payments, paymentsSummary, notifications, reviews, centers, loading, error, centersLoading, centersError,
    refresh, updateProfile, saveChild, deleteChild, searchCenters, loadCenter, createBooking,
    cancelBooking, makePayment, payBooking, fetchPayments, addReview, markNotificationRead,
  ])

  return <DashboardContext.Provider value={value}>{appChildren}</DashboardContext.Provider>
}

export function useDashboard() {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('useDashboard must be used within DashboardProvider')
  return value
}
