import { useCallback, useState } from 'react'
import { useAdminData } from '../data/useAdminData.js'

export default function useAdminAction() {
  const { mutate } = useAdminData()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = useCallback(async (path, options, successMessage) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await mutate(path, options)
      setMessage(successMessage)
      return true
    } catch (requestError) {
      setError(requestError.message)
      return false
    } finally {
      setBusy(false)
    }
  }, [mutate])

  const clearFeedback = useCallback(() => {
    setMessage('')
    setError('')
  }, [])

  return { run, message, error, busy, setError, clearFeedback }
}
