function daysFromNow(offset) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

const demo = (record) => ({ ...record, demo: true })

export const initialAdminDemoState = {
  _id: 'current',
  revision: 0,
  parents: [
    demo({ id: 'parent-001', name: 'Priya Sharma', email: 'priya.sharma@example.com', city: 'Bengaluru', joinedAt: daysFromNow(-95), status: 'active', bookings: 8 }),
    demo({ id: 'parent-002', name: 'Rohan Kapoor', email: 'rohan.kapoor@example.com', city: 'Pune', joinedAt: daysFromNow(-72), status: 'active', bookings: 5 }),
    demo({ id: 'parent-003', name: 'Neha Patil', email: 'neha.patil@example.com', city: 'Mumbai', joinedAt: daysFromNow(-59), status: 'suspended', bookings: 2 }),
    demo({ id: 'parent-004', name: 'Amit Desai', email: 'amit.desai@example.com', city: 'Bengaluru', joinedAt: daysFromNow(-42), status: 'active', bookings: 4 }),
    demo({ id: 'parent-005', name: 'Sonia Mehta', email: 'sonia.mehta@example.com', city: 'Delhi', joinedAt: daysFromNow(-33), status: 'active', bookings: 3 }),
    demo({ id: 'parent-006', name: 'Mira Joshi', email: 'mira.joshi@example.com', city: 'Pune', joinedAt: daysFromNow(-18), status: 'active', bookings: 1 }),
    demo({ id: 'parent-007', name: 'Kabir Nair', email: 'kabir.nair@example.com', city: 'Chennai', joinedAt: daysFromNow(-9), status: 'active', bookings: 1 }),
  ],
  providers: [
    demo({ id: 'provider-001', owner: 'Ananya Rao', email: 'ananya.rao@example.com', centerName: 'Sunshine House', city: 'Bengaluru', submittedAt: daysFromNow(-2), status: 'pending', documents: ['business-registration.pdf', 'identity-proof.pdf'] }),
    demo({ id: 'provider-002', owner: 'Isha Kulkarni', email: 'isha.kulkarni@example.com', centerName: 'The Little Fern', city: 'Pune', submittedAt: daysFromNow(-7), status: 'pending', documents: ['business-registration.pdf', 'owner-id.pdf'] }),
    demo({ id: 'provider-003', owner: 'Tara Fernandes', email: 'tara.fernandes@example.com', centerName: 'Cloud Nine Crèche', city: 'Mumbai', submittedAt: daysFromNow(-16), status: 'approved', documents: ['registration.pdf', 'safety-plan.pdf'] }),
    demo({ id: 'provider-004', owner: 'Radhika Shah', email: 'radhika.shah@example.com', centerName: 'Mango Tree Daycare', city: 'Pune', submittedAt: daysFromNow(-21), status: 'rejected', feedback: 'Please provide a current business registration document.', documents: ['business-registration-old.pdf'] }),
  ],
  centers: [
    demo({ id: 'center-001', providerId: 'provider-001', name: 'Sunshine House', city: 'Bengaluru', address: '18, 12th Main Road, Indiranagar, Bengaluru 560038', submittedAt: daysFromNow(-2), status: 'pending', capacity: 32, hours: '24 hours, every day', safetyChecklist: [{ id: 'staff-training', label: 'Caregiver training records reviewed', checked: false }, { id: 'emergency-plan', label: 'Emergency and evacuation plan reviewed', checked: false }, { id: 'safe-premises', label: 'Premises safety checklist reviewed', checked: false }] }),
    demo({ id: 'center-002', providerId: 'provider-002', name: 'The Little Fern', city: 'Pune', address: '5, Park View Lane, Baner, Pune 411045', submittedAt: daysFromNow(-7), status: 'pending', capacity: 28, hours: '6:30 am–10:00 pm', safetyChecklist: [{ id: 'staff-training', label: 'Caregiver training records reviewed', checked: false }, { id: 'emergency-plan', label: 'Emergency and evacuation plan reviewed', checked: false }, { id: 'safe-premises', label: 'Premises safety checklist reviewed', checked: false }] }),
    demo({ id: 'center-003', providerId: 'provider-003', name: 'Cloud Nine Crèche', city: 'Mumbai', address: '22, Green Avenue, Andheri West, Mumbai 400053', submittedAt: daysFromNow(-15), status: 'approved', capacity: 24, hours: '24 hours, every day', safetyChecklist: [{ id: 'staff-training', label: 'Caregiver training records reviewed', checked: true }, { id: 'emergency-plan', label: 'Emergency and evacuation plan reviewed', checked: true }, { id: 'safe-premises', label: 'Premises safety checklist reviewed', checked: true }] }),
    demo({ id: 'center-004', providerId: 'provider-004', name: 'Mango Tree Daycare', city: 'Pune', address: '9, Lane 6, Koregaon Park, Pune 411001', submittedAt: daysFromNow(-21), status: 'rejected', capacity: 20, hours: '7:00 am–8:00 pm', safetyChecklist: [{ id: 'staff-training', label: 'Caregiver training records reviewed', checked: false }, { id: 'emergency-plan', label: 'Emergency and evacuation plan reviewed', checked: false }, { id: 'safe-premises', label: 'Premises safety checklist reviewed', checked: false }] }),
  ],
  caregivers: [
    demo({ id: 'caregiver-001', providerId: 'provider-001', centerName: 'Sunshine House', name: 'Meera Nair', role: 'Early Years Educator', qualification: 'B.Ed. · Early Years', experience: 6, backgroundCheck: 'pending', status: 'pending', identityVerified: false, qualificationVerified: false }),
    demo({ id: 'caregiver-002', providerId: 'provider-001', centerName: 'Sunshine House', name: 'Isha Menon', role: 'Assistant Educator', qualification: 'Montessori Foundation Course', experience: 3, backgroundCheck: 'clear', status: 'pending', identityVerified: false, qualificationVerified: false }),
    demo({ id: 'caregiver-003', providerId: 'provider-002', centerName: 'The Little Fern', name: 'Sana Patel', role: 'Early Years Educator', qualification: 'Diploma in Child Care', experience: 5, backgroundCheck: 'clear', status: 'approved', identityVerified: true, qualificationVerified: true }),
    demo({ id: 'caregiver-004', providerId: 'provider-003', centerName: 'Cloud Nine Crèche', name: 'Ayesha Khan', role: 'Night Care Lead', qualification: 'Certificate in First Aid', experience: 7, backgroundCheck: 'clear', status: 'approved', identityVerified: true, qualificationVerified: true }),
    demo({ id: 'caregiver-005', providerId: 'provider-004', centerName: 'Mango Tree Daycare', name: 'Kavya Menon', role: 'Early Years Educator', qualification: 'ECE Certificate', experience: 4, backgroundCheck: 'review', status: 'rejected', identityVerified: false, qualificationVerified: false }),
  ],
  documents: [
    demo({ id: 'document-001', ownerType: 'Provider', ownerName: 'Ananya Rao', entityId: 'provider-001', name: 'business-registration.pdf', kind: 'Business registration', receivedAt: daysFromNow(-2), status: 'pending', fileAvailable: false }),
    demo({ id: 'document-002', ownerType: 'Provider', ownerName: 'Ananya Rao', entityId: 'provider-001', name: 'identity-proof.pdf', kind: 'Identity proof', receivedAt: daysFromNow(-2), status: 'pending', fileAvailable: false }),
    demo({ id: 'document-003', ownerType: 'Provider', ownerName: 'Isha Kulkarni', entityId: 'provider-002', name: 'business-registration.pdf', kind: 'Business registration', receivedAt: daysFromNow(-7), status: 'pending', fileAvailable: false }),
    demo({ id: 'document-004', ownerType: 'Caregiver', ownerName: 'Meera Nair', entityId: 'caregiver-001', name: 'identity-proof.pdf', kind: 'Identity proof', receivedAt: daysFromNow(-2), status: 'pending', fileAvailable: false }),
    demo({ id: 'document-005', ownerType: 'Caregiver', ownerName: 'Meera Nair', entityId: 'caregiver-001', name: 'qualification-certificate.pdf', kind: 'Qualification', receivedAt: daysFromNow(-2), status: 'pending', fileAvailable: false }),
    demo({ id: 'document-006', ownerType: 'Center', ownerName: 'Sunshine House', entityId: 'center-001', name: 'safety-plan.pdf', kind: 'Safety plan', receivedAt: daysFromNow(-2), status: 'pending', fileAvailable: false }),
  ],
  bookings: [
    demo({ id: 'booking-001', parent: 'Priya Sharma', provider: 'Ananya Rao', providerId: 'provider-001', center: 'Sunshine House', city: 'Bengaluru', careDate: daysFromNow(2), service: 'Day care', status: 'pending', amount: 720 }),
    demo({ id: 'booking-002', parent: 'Rohan Kapoor', provider: 'Isha Kulkarni', providerId: 'provider-002', center: 'The Little Fern', city: 'Pune', careDate: daysFromNow(4), service: 'Day care', status: 'confirmed', amount: 1100 }),
    demo({ id: 'booking-003', parent: 'Neha Patil', provider: 'Tara Fernandes', providerId: 'provider-003', center: 'Cloud Nine Crèche', city: 'Mumbai', careDate: daysFromNow(6), service: 'Night care', status: 'confirmed', amount: 1400 }),
    demo({ id: 'booking-004', parent: 'Amit Desai', provider: 'Ananya Rao', providerId: 'provider-001', center: 'Sunshine House', city: 'Bengaluru', careDate: daysFromNow(-5), service: 'Hourly care', status: 'completed', amount: 540 }),
    demo({ id: 'booking-005', parent: 'Sonia Mehta', provider: 'Radhika Shah', providerId: 'provider-004', center: 'Mango Tree Daycare', city: 'Pune', careDate: daysFromNow(1), service: 'Emergency care', status: 'cancelled', amount: 850 }),
    demo({ id: 'booking-006', parent: 'Mira Joshi', provider: 'Isha Kulkarni', providerId: 'provider-002', center: 'The Little Fern', city: 'Pune', careDate: daysFromNow(-1), service: 'Day care', status: 'completed', amount: 950 }),
    demo({ id: 'booking-007', parent: 'Kabir Nair', provider: 'Radhika Shah', providerId: 'provider-004', center: 'Mango Tree Daycare', city: 'Pune', careDate: daysFromNow(3), service: 'Day care', status: 'rejected', amount: 680 }),
  ],
  disputes: [
    demo({ id: 'dispute-001', parent: 'Priya Sharma', provider: 'Ananya Rao', bookingId: 'booking-001', subject: 'Schedule clarification', details: 'Family asked for help clarifying the sample booking hours.', createdAt: daysFromNow(-1), status: 'open', resolution: '' }),
    demo({ id: 'dispute-002', parent: 'Neha Patil', provider: 'Tara Fernandes', bookingId: 'booking-003', subject: 'Care plan question', details: 'A sample complaint about care plan details needs review.', createdAt: daysFromNow(-4), status: 'investigating', resolution: '' }),
    demo({ id: 'dispute-003', parent: 'Mira Joshi', provider: 'Isha Kulkarni', bookingId: 'booking-006', subject: 'Demo case closed', details: 'Illustrative case already marked as resolved.', createdAt: daysFromNow(-12), status: 'resolved', resolution: 'Sample resolution recorded.' }),
  ],
  categories: [
    demo({ id: 'category-daycare', name: 'Daycare', description: 'Flexible daytime care for little ones.', active: true }),
    demo({ id: 'category-creche', name: 'Crèche', description: 'Early-years care and routines.', active: true }),
    demo({ id: 'category-night', name: 'Night Care', description: 'Extended and overnight sample care.', active: true }),
    demo({ id: 'category-babysitting', name: 'Babysitting', description: 'Short-term sample caregiver support.', active: true }),
  ],
  ageGroups: [
    demo({ id: 'age-infant', name: 'Infant', range: '0–18 months', description: 'Care for babies and young infants.', active: true }),
    demo({ id: 'age-toddler', name: 'Toddler', range: '18 months–3 years', description: 'Care for curious little explorers.', active: true }),
    demo({ id: 'age-preschool', name: 'Preschool', range: '3–6 years', description: 'Early learning and school readiness.', active: true }),
  ],
  content: {
    policies: [
      demo({ id: 'policy-safety', title: 'Child safety and supervision', body: 'Centres should document supervision routines, visitor procedures, and child hand-off policies.', published: true, updatedAt: daysFromNow(-14) }),
      demo({ id: 'policy-emergency', title: 'Emergency preparedness', body: 'Keep emergency contacts, evacuation plans, and first-aid procedures current and accessible.', published: true, updatedAt: daysFromNow(-14) }),
      demo({ id: 'policy-privacy', title: 'Family privacy', body: 'Collect only necessary family information and restrict access to authorized team members.', published: false, updatedAt: daysFromNow(-8) }),
    ],
    pages: [
      demo({ id: 'page-about', title: 'About Little Steps', body: 'A sample description for the childcare discovery platform.', published: true, updatedAt: daysFromNow(-20) }),
      demo({ id: 'page-help', title: 'Family help center', body: 'Sample help content for families exploring care options.', published: true, updatedAt: daysFromNow(-11) }),
    ],
  },
  audit: [],
}
