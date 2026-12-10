import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AdminDataContext } from './AdminDataContext.js'
import { adminRequest } from '../adminApi.js'

export default function AdminDataProvider({ children }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const hasLoaded = useRef(false)

  const reload = useCallback(async () => {
    if (hasLoaded.current) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const [overview, users, providers, centers, bookings, caregivers, reviews, complaints, policies, cctvResult, demoResult] = await Promise.all([
        adminRequest('/records/overview'),
        adminRequest('/records/users'),
        adminRequest('/records/providers'),
        adminRequest('/records/centers'),
        adminRequest('/records/bookings'),
        adminRequest('/records/caregivers'),
        adminRequest('/records/reviews'),
        adminRequest('/records/complaints'),
        adminRequest('/records/policies'),
        adminRequest('/cctv').catch(() => ({ records: [], counts: { total: 0, pending: 0, approved: 0, rejected: 0, unsubmitted: 0 } })),
        adminRequest('/bootstrap').catch(() => ({ data: { categories: [], ageGroups: [], content: { policies: [], pages: [] }, disputes: [], audit: [] } })),
      ])
      const parentUsers = users.users.filter((user) => user.role === 'parent')
      const providerProfiles = providers.providers
      const centerRecords = centers.centers
      const bookingRecords = bookings.bookings
      const reviewRecords = reviews.reviews
      const documents = providerProfiles.flatMap((provider) => provider.documents.map((document) => ({
        id: document.id,
        name: document.originalName,
        kind: document.kind,
        ownerName: provider.name,
        ownerType: 'Provider',
        ownerId: provider.id,
        receivedAt: document.uploadedAt,
        status: provider.status,
        fileAvailable: true,
      })))
      const checklistLabels = {
        premisesInspected: 'Premises inspected',
        emergencyPlanReviewed: 'Emergency plan reviewed',
        caregiverChecksReviewed: 'Caregiver checks reviewed',
        capacityConfirmed: 'Capacity confirmed',
      }
      setData({
        ...demoResult.data,
        overview,
        parents: parentUsers.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          city: '',
          joinedAt: user.createdAt,
          bookings: bookingRecords.filter((booking) => booking.parent?.id === user.id).length,
          status: user.status === 'disabled' ? 'suspended' : 'active',
        })),
        providers: providerProfiles.map((provider) => ({
          id: provider.id,
          userId: provider.userId,
          owner: provider.name,
          email: provider.email,
          centerName: provider.centerName,
          city: '',
          submittedAt: provider.createdAt,
          documents: provider.documents,
          status: provider.status,
          feedback: provider.feedback,
        })),
        centers: centerRecords.map((center) => ({
          id: center.id,
          name: center.name,
          providerId: center.provider?.name || center.provider?.id || '',
          address: center.address,
          city: center.city,
          capacity: center.capacity,
          hours: center.hours247 ? '24×7' : 'Provider schedule',
          submittedAt: center.createdAt,
          status: center.status,
          feedback: center.feedback,
          safetyChecklist: Object.entries(checklistLabels).map(([key, label]) => ({
            id: key,
            label,
            checked: Boolean(center.verificationChecklist?.[key]),
          })),
        })),
        bookings: bookingRecords.map((booking) => ({
          id: booking.id,
          parent: booking.parent?.name || 'Unavailable',
          provider: providerProfiles.find((provider) => provider.userId === booking.providerId)?.name || 'Provider',
          center: booking.center || 'Unavailable',
          city: booking.city || '',
          careDate: booking.startDate,
          service: booking.plan,
          amount: booking.amount,
          status: booking.status,
        })),
        reviews: reviewRecords,
        documents,
        caregivers: caregivers.caregivers,
        disputes: complaints.complaints,
        content: {
          ...demoResult.data.content,
          policies: policies.policies,
        },
        audit: demoResult.data.audit || [],
        cctv: cctvResult?.records || [],
        cctvCounts: cctvResult?.counts || { total: 0, pending: 0, approved: 0, rejected: 0, unsubmitted: 0 },
        demo: false,
      })
      hasLoaded.current = true
    } catch (requestError) {
      setError(requestError.message)
      throw requestError
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    reload().catch(() => {})
  }, [reload])

  const mutate = useCallback(async (path, options) => {
    const result = await adminRequest(path, options)
    await reload()
    return result
  }, [reload])

  const value = useMemo(() => ({ data, loading, refreshing, error, reload, mutate }), [data, loading, refreshing, error, reload, mutate])
  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>
}
