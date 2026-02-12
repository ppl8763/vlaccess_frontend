import React, { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "../auth/AuthContext"

export default function Login() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await fetch("http://192.168.0.97:8000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })

      if (!res.ok) {
        setError("Invalid credentials")
        setLoading(false)
        return
      }

      const data = await res.json()
      console.log("Login response:", data)

      // Validate token exists in response
      if (!data.access_token) {
        setError("No token received from server")
        setLoading(false)
        return
      }

      // Store token and email
      const loginSuccess = login(data.access_token)
      if (!loginSuccess) {
        setError("Failed to store token")
        setLoading(false)
        return
      }

      localStorage.setItem("userEmail", username)
      console.log("Token stored:", data.access_token)
      console.log("Token in localStorage:", localStorage.getItem("token"))

      // Navigate to dashboard
      navigate("/")
    } catch (err) {
      console.error("Login error:", err)
      setError("Network error: " + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-96 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">Login</h1>
          <p className="text-slate-500">Enter your credentials to access the dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Username / Email</label>
            <Input
              placeholder="Enter your username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <Input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <Button className="w-full" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </Button>
        </form>

        <p className="text-sm text-center text-slate-600">
          No account? <Link to="/signup" className="text-blue-600 hover:text-blue-700 font-medium">Signup</Link>
        </p>
      </div>
    </div>
  )
}
