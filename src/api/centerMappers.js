const ageLabels = {
  Infant: { filter: 'under2', label: 'Infant' },
  Toddler: { filter: '2to4', label: 'Toddler' },
  Preschool: { filter: '4to8', label: 'Preschool' },
}

export function mapCenter(center) {
  const activeDay = center.availability?.find((day) => day.active)
  const hours = center.hours247
    ? '24 hours, every day'
    : activeDay ? `${activeDay.startTime}–${activeDay.endTime}` : 'No current opening hours'
  const ages = (center.ageGroups || []).map((age) => ageLabels[age]?.label || age)
  const ageGroups = (center.ageGroups || []).map((age) => ageLabels[age]?.filter || age)

  return {
    id: center.id,
    name: center.name,
    description: center.description || '',
    address: center.address,
    area: center.city,
    city: center.city,
    pinCode: center.pinCode,
    serviceTypes: center.serviceTypes || [],
    rating: center.reviewSummary?.averageRating ?? null,
    reviews: center.reviewSummary?.count || 0,
    price: center.pricing.hourly,
    image: '',
    images: [],
    ages,
    ageGroups,
    hours,
    open247: center.hours247,
    ratingLabel: 'Provider information',
    amenities: [],
    capacity: `${center.capacity} children`,
    caregivers: [],
    plans: [
      { name: 'Hourly care', price: center.pricing.hourly },
      { name: 'Full day', price: center.pricing.daily },
      { name: 'Monthly', price: center.pricing.monthly },
    ],
    reviewsList: center.reviews || [],
    verification: center.status === 'approved' ? 'Provider and center approved' : 'Verification pending',
    availability: center.availability || [],
    cctv: center.cctv || {
      verified: false,
      verificationStatus: 'unverified',
      cctvInstalled: false,
      availabilityStatus: 'unverified',
      workingStatus: 'unverified',
      cameraCount: null,
      coverageAreas: [],
      lastInspectionDate: '',
      description: '',
      verifiedAt: null,
      liveMonitoringStatus: 'Coming Soon – Live CCTV Monitoring',
      privacyNotice: 'To protect children’s privacy, cameras are limited to shared care, play, and entry zones. Restrooms and changing areas are strictly excluded, and live streaming is disabled in Phase 1.',
    },
  }
}

export function mapParentBooking(booking) {
  return {
    id: booking.id,
    centerId: booking.centerId,
    centerName: booking.center,
    childId: booking.childId,
    childName: booking.child,
    date: booking.startDate,
    endDate: booking.endDate,
    startTime: booking.startTime || '',
    endTime: booking.endTime || '',
    plan: booking.plan[0].toUpperCase() + booking.plan.slice(1),
    service: booking.service,
    amount: booking.amount,
    estimatedPrice: booking.amount,
    status: booking.status,
    paymentStatus: booking.paymentStatus || 'unpaid',
    paymentId: booking.paymentId || null,
    demo: false,
  }
}

export function mapProviderBooking(booking) {
  return {
    id: booking.id,
    centerId: booking.centerId,
    parent: booking.parent || 'Parent',
    child: booking.child,
    date: booking.startDate,
    endDate: booking.endDate,
    start: booking.startTime || '',
    end: booking.endTime || '',
    service: booking.service,
    plan: booking.plan[0].toUpperCase() + booking.plan.slice(1),
    amount: booking.amount,
    status: booking.status,
    demo: false,
  }
}
