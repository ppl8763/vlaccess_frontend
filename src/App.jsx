import React, { useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { 
  LayoutDashboard, Video, Settings, HelpCircle, 
  Menu, LogOut, Eye, EyeOff
} from 'lucide-react'

// UI Components
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

// Asset Imports
import AICORPS_LOGO from "../public/AICORPS_LOGO.png";
import Home from './pages/Home'
import All_videos from './pages/All_videos'
import Analytics from './pages/Analytics'

// --- SHARED COMPONENTS ---

const SidebarItem = ({ icon: Icon, label, to }) => (
  <Link
    to={to}
    className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
  >
    <Icon className="h-5 w-5" />
    <span className="font-medium">{label}</span>
  </Link>
)

const UserMenuButton = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()
  
  const handleLogout = () => {
    logout()
    navigate('/login')
  }
  
  return (
    <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2">
      <LogOut className="h-4 w-4" />
      Logout
    </Button>
  )
}

// --- LOGIN FORM COMPONENT ---

function LoginForm() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const res = await fetch("http://192.168.0.176:8000/login", {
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
      if (!data.access_token) {
        setError("No token received from server")
        setLoading(false)
        return
      }

      const loginSuccess = login(data.access_token)
      if (!loginSuccess) {
        setError("Failed to store token")
        setLoading(false)
        return
      }

      localStorage.setItem("userEmail", username)
      navigate("/")
    } catch (err) {
      console.error("Login error:", err)
      setError("Network error: " + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row">
      {/* Left Side: Login Form */}
      <div className="w-full md:w-1/2 flex flex-col justify-center items-center p-8 md:p-20">
        <div className="max-w-md w-full space-y-10">
          
          {/* Logo & Branding */}
          <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-2">
               <img src={AICORPS_LOGO} alt="AICorps" className="h-10 w-auto" />
               <div className="flex flex-col">
                  <span className="text-2xl font-bold text-[#f39c12] leading-none tracking-tight">AICorps</span>
                  <span className="text-[10px] font-bold text-[#1a237e] uppercase tracking-widest">Smart Surveillance</span>
               </div>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-slate-900">Welcome!</h1>
            <p className="text-slate-400 text-lg">Sign in to your Account</p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <Input 
                type="email" 
                placeholder="email@example.com"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                required
                className="h-14 bg-[#f0f7ff] border-none text-slate-700 placeholder:text-slate-400 rounded-lg"
              />
              
              <div className="relative">
                <Input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                  className="h-14 bg-[#f0f7ff] border-none text-slate-700 placeholder:text-slate-400 rounded-lg"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox id="remember" className="rounded border-slate-300" />
                <label htmlFor="remember" className="text-sm font-medium text-slate-900 cursor-pointer">
                  Remember Me
                </label>
              </div>
              <button type="button" className="text-sm font-semibold underline text-slate-900 hover:text-blue-800">
                Forgot Password?
              </button>
            </div>

            <Button 
              type="submit"
              disabled={loading}
              className="w-full h-14 bg-[#2b6cb0] hover:bg-[#2c5282] text-white text-lg font-medium rounded-lg"
            >
              {loading ? "Logging in..." : "Log in"}
            </Button>
          </form>

          <p className="text-center text-slate-500 text-sm">
            Don't have an account? <span className="font-bold text-slate-800">Connect</span> <a href="#" className="text-[#3182ce] font-bold underline">Admin</a>
          </p>
        </div>
      </div>

      {/* Right Side: Illustration */}
      <div className="hidden md:flex w-1/2 items-center justify-center p-12 bg-white">
        <img 
          src="https://img.freepik.com/free-vector/user-verification-unauthorized-access-prevention-private-account-authentication-cyber-security-computer-network-protection-design-element_335657-1592.jpg" 
          alt="Security Illustration" 
          className="max-w-xl w-full h-auto"
        />
      </div>
    </div>
  )
}

// --- PUBLIC LAYOUT ---

function PublicLayout() {
  return <LoginForm />
}

// --- PROTECTED LAYOUT (Dashboard) ---

function ProtectedLayout() {
  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      <aside className="hidden md:flex flex-col w-64 border-r bg-white p-6 space-y-8">
        <div className="flex items-center gap-3 px-2">
          <img src={AICORPS_LOGO} alt="AI Corps Logo" className="h-12 w-auto" />
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/" />
          <SidebarItem icon={Video} label="All Videos" to="/videos" />
          <SidebarItem icon={Settings} label="Settings" to="#" />
        </nav>

        <div className="pt-4 border-t space-y-4">
          <div className="px-2 text-xs font-medium text-slate-600">Account</div>
          <UserMenuButton />
          <SidebarItem icon={HelpCircle} label="Support" to="#" />
        </div>
      </aside>

      <div className="flex flex-col flex-1">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 md:px-8">
          <div className="flex items-center gap-4">
            <div className="md:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon"><Menu className="h-6 w-6" /></Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-64">
                  <nav className="mt-8 space-y-4">
                    <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/" />
                    <SidebarItem icon={Video} label="All Videos" to="/videos" />
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
            <h1 className="text-sm font-medium text-slate-500">
              System / <span className="text-slate-900 font-semibold uppercase tracking-wider text-xs">Auth Verified</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Docs</Button>
            <UserMenuButton />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/videos" element={<All_videos />} />
            <Route path='/analytics/:videoId' element={<Analytics />}/>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// --- APP COMPONENT ---

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-slate-600">Loading...</p>
      </div>
    </div>
  )
}

export default function App() {
  const { token, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return (
    <BrowserRouter>
      <Routes>
        {!token ? (
          <Route path="/*" element={<PublicLayout />} />
        ) : (
          <Route path="/*" element={<ProtectedLayout />} />
        )}
      </Routes>
    </BrowserRouter>
  )
}