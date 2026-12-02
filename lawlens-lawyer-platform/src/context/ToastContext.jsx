import React, { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-[calc(100%-2.5rem)] max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-3 shadow-glow border backdrop-blur-md animate-[fadein_0.2s_ease-out] text-sm font-medium flex items-start gap-2 ${
              t.type === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-100'
                : t.type === 'info'
                ? 'bg-navy-800/95 border-skyline-400/40 text-skyline-100'
                : 'bg-navy-800/95 border-emerald-400/30 text-emerald-100'
            }`}
          >
            <span className="mt-0.5">
              {t.type === 'error' ? '⚠' : t.type === 'info' ? 'ℹ' : '✓'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
