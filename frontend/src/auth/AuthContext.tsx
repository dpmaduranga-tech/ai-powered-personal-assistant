import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { setAuthToken } from '../lib/api'

type AuthContextValue = {
  token: string | null
  isLoading: boolean
  login: (jwt: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('pa_jwt')
    if (stored) {
      setToken(stored)
      setAuthToken(stored)
    }
    setIsLoading(false)
  }, [])

  const value = useMemo(
    () => ({
      token,
      isLoading,
      login: (jwt: string) => {
        localStorage.setItem('pa_jwt', jwt)
        setToken(jwt)
        setAuthToken(jwt)
      },
      logout: () => {
        localStorage.removeItem('pa_jwt')
        setToken(null)
        setAuthToken(null)
      },
    }),
    [token, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}


