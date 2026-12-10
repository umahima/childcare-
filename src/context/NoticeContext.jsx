import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'

const NoticeContext = createContext(null)

export function NoticeProvider({ children }) {
  const [notice, setNotice] = useState('')
  const timer = useRef(null)

  const showNotice = useCallback((message) => {
    setNotice(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 4500)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <NoticeContext.Provider value={showNotice}>
      {children}
      {notice && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={17} /></button>
        </div>
      )}
    </NoticeContext.Provider>
  )
}

export function useNotice() {
  const context = useContext(NoticeContext)
  if (!context) throw new Error('useNotice must be used within a NoticeProvider')
  return context
}
