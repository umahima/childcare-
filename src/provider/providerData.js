import { centers } from '../data/centers.js'

export function providerDateOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const sampleCenter = centers.find((center) => center.id === 'sunshine-house')

export const initialProvider = {
  ownerName: 'Ananya Rao',
  email: 'ananya.rao@example.com',
  mobile: '+91 98765 43210',
  centerName: 'Sunshine House',
  address: sampleCenter.address,
  verification: 'pending',
  feedback: 'Your sample documents are in the review queue. This status is illustrative and does not represent a real verification.',
  documents: ['business-registration.pdf', 'identity-proof.pdf'],
}

export const initialCenter = {
  name: sampleCenter.name,
  description: sampleCenter.description,
  address: sampleCenter.address,
  photos: sampleCenter.images,
  facilities: [...sampleCenter.amenities],
  ageGroups: [...sampleCenter.ages],
  openTime: '00:00',
  closeTime: '23:59',
  open247: true,
  capacity: 28,
}

export const ageGroupOptions = ['6 months–2 years', '2–4 years', '4–8 years']

export const initialCaregivers = [
  { id: 'caregiver-ananya', name: 'Ananya Rao', role: 'Centre Lead', qualification: 'Diploma in Early Childhood Care', experience: 9, verification: 'approved', enabled: true },
  { id: 'caregiver-meera', name: 'Meera Nair', role: 'Early Years Educator', qualification: 'B.Ed. · Early Years', experience: 6, verification: 'approved', enabled: true },
  { id: 'caregiver-isha', name: 'Isha Menon', role: 'Assistant Educator', qualification: 'Montessori Foundation Course', experience: 3, verification: 'pending', enabled: true },
]

export const initialAvailability = {
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  openTime: '00:00',
  closeTime: '23:59',
  open247: true,
  slots: [
    { id: 'slot-morning', label: 'Morning playgroup', start: '08:30', end: '12:30', capacity: 10 },
    { id: 'slot-afternoon', label: 'Afternoon care', start: '13:00', end: '17:00', capacity: 8 },
    { id: 'slot-evening', label: 'Evening & night care', start: '17:30', end: '22:00', capacity: 6 },
  ],
  holidays: [{ id: 'holiday-sample', date: providerDateOffset(12), label: 'Staff training day' }],
}

export const initialPricing = { hourly: 180, daily: 1100, monthly: 14500, currency: 'INR' }

export const initialProviderBookings = [
  { id: 'request-001', parent: 'Priya S.', child: 'Aarav', date: providerDateOffset(1), start: '09:00', end: '13:00', service: 'Day care', plan: 'Hourly', amount: 720, status: 'pending' },
  { id: 'request-002', parent: 'Rohan K.', child: 'Mira', date: providerDateOffset(2), start: '08:30', end: '17:00', service: 'Day care', plan: 'Daily', amount: 1100, status: 'pending' },
  { id: 'booking-003', parent: 'Neha P.', child: 'Kabir', date: providerDateOffset(3), start: '10:00', end: '16:00', service: 'Day care', plan: 'Daily', amount: 1100, status: 'confirmed' },
  { id: 'booking-004', parent: 'Amit D.', child: 'Tara', date: providerDateOffset(4), start: '19:00', end: '22:00', service: 'Evening care', plan: 'Hourly', amount: 540, status: 'confirmed' },
  { id: 'request-005', parent: 'Sonia M.', child: 'Dev', date: providerDateOffset(5), start: '08:00', end: '12:00', service: 'Day care', plan: 'Hourly', amount: 720, status: 'rejected' },
  { id: 'booking-006', parent: 'Mira J.', child: 'Rhea', date: providerDateOffset(-2), start: '09:00', end: '17:00', service: 'Day care', plan: 'Daily', amount: 1100, status: 'completed' },
]

export const initialEarnings = [
  { id: 'earning-001', date: providerDateOffset(-1), description: 'Day care · sample booking', bookingId: 'booking-previous-01', amount: 1100, status: 'estimated' },
  { id: 'earning-002', date: providerDateOffset(-3), description: 'Evening care · sample booking', bookingId: 'booking-previous-02', amount: 540, status: 'estimated' },
  { id: 'earning-003', date: providerDateOffset(-6), description: 'Day care · sample booking', bookingId: 'booking-previous-03', amount: 1100, status: 'estimated' },
  { id: 'earning-004', date: providerDateOffset(-9), description: 'Hourly care · sample booking', bookingId: 'booking-previous-04', amount: 720, status: 'estimated' },
]
