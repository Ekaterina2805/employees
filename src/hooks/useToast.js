import { useState, useCallback } from 'react'

let _id = 0

export function useToast() {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((p) => p.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    (type, title, msg = '') => {
      const id = ++_id
      setToasts((p) => [...p, { id, type, title, msg }])
      setTimeout(() => removeToast(id), 4000)
    },
    [removeToast],
  )

  return { toasts, addToast, removeToast }
}
