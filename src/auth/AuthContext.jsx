import React, { createContext, useContext, useState, useEffect } from "react"

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    // Initialize from localStorage on first render
    return localStorage.getItem("token") || null
  })
  const [loading, setLoading] = useState(true)

  // Check token on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("token")
    if (storedToken) {
      setToken(storedToken)
    }
    setLoading(false)
  }, [])

  const login = (jwt) => {
    if (!jwt) {
      console.error("Token is empty")
      return false
    }
    localStorage.setItem("token", jwt)
    setToken(jwt)
    return true
  }

  const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("userEmail")
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
