import { useContext } from 'react'
import { ProviderContext } from './ProviderContext.js'

export function useProvider() {
  const value = useContext(ProviderContext)
  if (!value) throw new Error('useProvider must be used within ProviderProvider')
  return value
}
