export function formatDate(dateString, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!dateString) return '—'
  return new Date(`${dateString}T00:00:00`).toLocaleDateString('en-IN', options)
}

export function getAge(dateOfBirth) {
  if (!dateOfBirth) return ''
  const birth = new Date(`${dateOfBirth}T00:00:00`)
  const today = new Date()
  let years = today.getFullYear() - birth.getFullYear()
  let months = today.getMonth() - birth.getMonth()
  if (today.getDate() < birth.getDate()) months -= 1
  if (months < 0) {
    years -= 1
    months += 12
  }
  if (years < 2) return `${years * 12 + months} months`
  return `${years} years${months ? `, ${months} months` : ''}`
}

export function formatTime(time) {
  if (!time) return ''
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

export function getBookingDateTime(booking) {
  return new Date(`${booking.date}T${booking.startTime || '23:59'}:00`)
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('')
}
