export function dateOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function monthOffset(months) {
  const date = new Date()
  date.setMonth(date.getMonth() + months)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export const initialProfile = {
  name: 'Aanya Shah',
  email: 'aanya.shah@example.com',
  mobile: '+91 98765 43210',
  address: '24, Green Park Road, Pune, Maharashtra 411045',
}

export const initialChildren = [
  { id: 'child-mila', name: 'Mila Shah', dateOfBirth: '2022-04-13', notes: 'Loves picture books and outdoor play.' },
  { id: 'child-isha', name: 'Isha Shah', dateOfBirth: '2024-08-02', notes: 'Please ask about meal and nap routines.' },
]

export const initialBookings = [
  { id: 'booking-demo-1', centerId: 'sunshine-house', centerName: 'Sunshine House', childId: 'child-mila', childName: 'Mila Shah', date: dateOffset(3), startTime: '09:00', endTime: '13:00', plan: 'Hourly', status: 'pending', demo: true },
  { id: 'booking-demo-2', centerId: 'little-fern', centerName: 'The Little Fern', childId: 'child-mila', childName: 'Mila Shah', date: dateOffset(7), startTime: '08:30', endTime: '17:00', plan: 'Daily', status: 'confirmed', demo: true },
  { id: 'booking-demo-3', centerId: 'cloud-nine', centerName: 'Cloud Nine Crèche', childId: 'child-isha', childName: 'Isha Shah', date: dateOffset(5), startTime: '20:00', endTime: '23:00', plan: 'Hourly', status: 'rejected', demo: true },
  { id: 'booking-demo-4', centerId: 'mango-tree', centerName: 'Mango Tree Daycare', childId: 'child-mila', childName: 'Mila Shah', date: dateOffset(9), startTime: '09:00', endTime: '17:00', plan: 'Daily', status: 'cancelled', demo: true },
  { id: 'booking-demo-5', centerId: 'sunshine-house', centerName: 'Sunshine House', childId: 'child-mila', childName: 'Mila Shah', date: dateOffset(-33), startTime: '10:00', endTime: '14:00', plan: 'Hourly', status: 'completed', demo: true },
  { id: 'booking-demo-6', centerId: 'little-fern', centerName: 'The Little Fern', childId: 'child-isha', childName: 'Isha Shah', date: dateOffset(-47), startTime: '09:00', endTime: '17:00', plan: 'Daily', status: 'completed', demo: true },
]

export const initialSubscriptions = [
  { id: 'subscription-demo-1', centerName: 'The Little Fern', plan: 'Monthly Day Care', startDate: dateOffset(-19), endDate: dateOffset(11), status: 'active', demo: true },
  { id: 'subscription-demo-2', centerName: 'Sunshine House', plan: 'Monthly Flex Care', startDate: dateOffset(-65), endDate: dateOffset(-35), status: 'expired', demo: true },
]

export const initialNotifications = [
  { id: 'notification-demo-1', title: 'Sample booking update', message: 'A sample request for Sunshine House is waiting for a response.', date: dateOffset(-1), time: '10:24 am', kind: 'booking', read: false },
  { id: 'notification-demo-2', title: 'Sample confirmation', message: 'A demo booking at The Little Fern is marked as confirmed.', date: dateOffset(-2), time: 'Yesterday', kind: 'confirmed', read: false },
  { id: 'notification-demo-3', title: 'Subscription reminder', message: 'The sample monthly plan at The Little Fern ends soon.', date: dateOffset(-3), time: 'Monday', kind: 'subscription', read: true },
  { id: 'notification-demo-4', title: 'Sample request update', message: 'A demo request at Cloud Nine Crèche was declined.', date: dateOffset(-5), time: 'Last week', kind: 'rejected', read: true },
]

export const initialReviews = [
  { id: 'review-demo-1', bookingId: 'booking-demo-5', centerId: 'sunshine-house', centerName: 'Sunshine House', childName: 'Mila Shah', rating: 5, text: 'A lovely sample review about a warm and welcoming visit.', date: dateOffset(-29), demo: true },
]
