import { HttpError } from './httpError.js'

export const LIVE_STREAMING_NOTICE = 'Coming Soon – Live CCTV Monitoring'
export const PRIVACY_NOTICE = 'To protect children’s privacy, cameras are limited to shared care, play, and entry zones. Restrooms and changing areas are strictly excluded, and live streaming is disabled in Phase 1.'

export const RECOMMENDED_COVERAGE_AREAS = [
  'Main Entrance',
  'Reception & Drop-off',
  'Indoor Play Area',
  'Learning Classrooms',
  'Nap & Rest Room',
  'Dining & Meal Area',
  'Outdoor Garden & Play',
  'Hallways & Corridors',
]

const FORBIDDEN_PRIVACY_KEYWORDS = [
  'restroom',
  'bathroom',
  'toilet',
  'washroom',
  'lavatory',
  'wc',
  'changing',
  'diaper',
  'nappy',
  'locker',
  'shower',
  'bath',
]

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function validateDateString(value, field) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value !== 'string' || !DATE_PATTERN.test(value.trim())) {
    throw new HttpError(400, `${field} must be a valid YYYY-MM-DD date.`)
  }
  const clean = value.trim()
  const [year, month, day] = clean.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new HttpError(400, `${field} must be a valid YYYY-MM-DD date.`)
  }
  const today = new Date().toISOString().slice(0, 10)
  if (clean > today) {
    throw new HttpError(400, `${field} cannot be in the future.`)
  }
  return clean
}

function assertPrivacySafeArea(area) {
  const lower = area.toLowerCase()
  const matched = FORBIDDEN_PRIVACY_KEYWORDS.find((keyword) => {
    const pattern = new RegExp(`\\b${keyword}\\b`, 'i')
    return pattern.test(lower)
  })
  if (matched) {
    throw new HttpError(
      400,
      `Coverage area "${area}" is not permitted. Restrooms, washrooms, and changing areas must never have CCTV cameras to protect children’s privacy.`,
    )
  }
}

export function validateCctvInput(body) {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'CCTV details payload is required.')
  }
  if (typeof body.cctvInstalled !== 'boolean') {
    throw new HttpError(400, 'Specify whether CCTV is installed (Yes or No).')
  }

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (description.length > 1500) {
    throw new HttpError(400, 'Description must be 1500 characters or fewer.')
  }

  const lastInspectionDate = validateDateString(body.lastInspectionDate, 'Last inspection date')

  if (!body.cctvInstalled) {
    return {
      cctvInstalled: false,
      availabilityStatus: 'not_installed',
      workingStatus: 'not_applicable',
      cameraCount: 0,
      coverageAreas: [],
      lastInspectionDate,
      description,
    }
  }

  const availabilityStatus = body.availabilityStatus
  if (!['available', 'partial', 'unavailable'].includes(availabilityStatus)) {
    throw new HttpError(400, 'Select a valid CCTV availability status (available, partial, or unavailable).')
  }

  const workingStatus = body.workingStatus
  if (!['working', 'maintenance', 'not_working'].includes(workingStatus)) {
    throw new HttpError(400, 'Select a valid CCTV working status (working, maintenance, or not_working).')
  }

  const cameraCount = Number(body.cameraCount)
  if (!Number.isInteger(cameraCount) || cameraCount < 1 || cameraCount > 200) {
    throw new HttpError(400, 'Camera count must be a whole number between 1 and 200 when CCTV is installed.')
  }

  if (!Array.isArray(body.coverageAreas)) {
    throw new HttpError(400, 'Coverage areas must be a list of shared daycare zones.')
  }

  const coverageAreas = [...new Set(
    body.coverageAreas
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean),
  )]

  if (!coverageAreas.length || coverageAreas.length > 20) {
    throw new HttpError(400, 'Select between 1 and 20 valid coverage areas.')
  }

  coverageAreas.forEach((area) => {
    if (area.length > 80) throw new HttpError(400, 'Each coverage area must be 80 characters or fewer.')
    assertPrivacySafeArea(area)
  })

  if (!lastInspectionDate) {
    throw new HttpError(400, 'Last inspection date is required when CCTV is installed.')
  }

  if (!description || description.length < 10) {
    throw new HttpError(400, 'Add a short safety and CCTV monitoring description (at least 10 characters).')
  }

  return {
    cctvInstalled: true,
    availabilityStatus,
    workingStatus,
    cameraCount,
    coverageAreas,
    lastInspectionDate,
    description,
  }
}

export function toProviderCctv(record, center = null) {
  if (!record) {
    return {
      id: null,
      centerId: center ? String(center._id || center.id) : null,
      centerName: center?.name || '',
      cctvInstalled: false,
      availabilityStatus: 'not_installed',
      workingStatus: 'not_applicable',
      cameraCount: 0,
      coverageAreas: [],
      lastInspectionDate: '',
      description: '',
      verificationStatus: 'unsubmitted',
      verificationRemarks: '',
      verifiedAt: null,
      verificationHistory: [],
      liveMonitoringStatus: LIVE_STREAMING_NOTICE,
      privacyNotice: PRIVACY_NOTICE,
      updatedAt: null,
    }
  }
  const item = record.toObject ? record.toObject() : record
  return {
    id: String(item._id),
    centerId: String(item.centerId?._id || item.centerId),
    centerName: item.centerId?.name || center?.name || '',
    cctvInstalled: Boolean(item.cctvInstalled),
    availabilityStatus: item.availabilityStatus,
    workingStatus: item.workingStatus,
    cameraCount: item.cameraCount,
    coverageAreas: item.coverageAreas || [],
    lastInspectionDate: item.lastInspectionDate || '',
    description: item.description || '',
    verificationStatus: item.verificationStatus,
    verificationRemarks: item.verificationRemarks || '',
    verifiedAt: item.verifiedAt || null,
    verificationHistory: [...(item.verificationHistory || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    updatedAt: item.updatedAt || null,
  }
}

export function toParentVerifiedCctv(record) {
  if (!record || record.verificationStatus !== 'approved') {
    return {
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
      liveMonitoringStatus: LIVE_STREAMING_NOTICE,
      privacyNotice: PRIVACY_NOTICE,
    }
  }
  const item = record.toObject ? record.toObject() : record
  return {
    verified: true,
    verificationStatus: 'approved',
    cctvInstalled: Boolean(item.cctvInstalled),
    availabilityStatus: item.availabilityStatus,
    workingStatus: item.workingStatus,
    cameraCount: item.cctvInstalled ? item.cameraCount : 0,
    coverageAreas: item.cctvInstalled ? (item.coverageAreas || []) : [],
    lastInspectionDate: item.lastInspectionDate || '',
    description: item.description || '',
    verifiedAt: item.verifiedAt || null,
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
  }
}

export function toAdminCctv(record, center, providerUser = null) {
  const centerId = String(center?._id || record?.centerId?._id || record?.centerId)
  const item = record?.toObject ? record.toObject() : record
  const centerObj = center || (item?.centerId && typeof item.centerId === 'object' ? item.centerId : null)
  const providerObj = providerUser || (centerObj?.providerId && typeof centerObj.providerId === 'object' ? centerObj.providerId : null)

  return {
    id: item ? String(item._id) : `unsubmitted-${centerId}`,
    centerId,
    centerName: centerObj?.name || 'Unnamed Centre',
    city: centerObj?.city || '',
    address: centerObj?.address || '',
    centerStatus: centerObj?.status || 'pending',
    provider: providerObj
      ? {
          id: String(providerObj._id || providerObj.id),
          name: providerObj.name || 'Provider',
          email: providerObj.email || '',
          phone: providerObj.phone || '',
        }
      : null,
    submitted: Boolean(item),
    cctvInstalled: item ? Boolean(item.cctvInstalled) : false,
    availabilityStatus: item ? item.availabilityStatus : 'not_installed',
    workingStatus: item ? item.workingStatus : 'not_applicable',
    cameraCount: item ? item.cameraCount : 0,
    coverageAreas: item ? (item.coverageAreas || []) : [],
    lastInspectionDate: item?.lastInspectionDate || '',
    description: item?.description || '',
    verificationStatus: item ? item.verificationStatus : 'unsubmitted',
    verificationRemarks: item?.verificationRemarks || '',
    verifiedAt: item?.verifiedAt || null,
    verifiedBy: item?.verifiedBy || '',
    verificationHistory: item
      ? [...(item.verificationHistory || [])].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
      : [],
    liveMonitoringStatus: LIVE_STREAMING_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
    updatedAt: item?.updatedAt || centerObj?.updatedAt || null,
  }
}
