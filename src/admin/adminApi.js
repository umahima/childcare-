export class AdminApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function adminRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const request = {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers,
  }
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    request.body = JSON.stringify(options.body)
  }

  const response = await fetch(`/api/admin${path}`, request)
  if (response.status === 204) return null
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new AdminApiError('The admin service returned an invalid response.', response.status)
  }
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('admin:unauthorized'))
    }
    throw new AdminApiError(payload.error || 'The admin request failed.', response.status)
  }
  return payload
}
