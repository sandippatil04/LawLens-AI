
import { useState } from 'react'
import { Scale, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function LoginPage() {
  const { login, signup } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      if (mode === 'login') await login(email, password)
      else await signup(name, email, password)
      navigate('/')
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <form onSubmit={submit} className="card w-full max-w-md p-7">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent"><Scale className="h-5 w-5 text-accent-fg"/></div>
          <div><h1 className="font-serif text-xl font-bold">LawLens <span className="text-accent">AI</span></h1><p className="text-xs text-muted">Clarity in every clause</p></div>
        </div>
        <h2 className="font-serif text-2xl font-semibold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="mt-1 text-sm text-muted">Use your account to access your private legal workspace.</p>
        {error && <div className="mt-4 rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</div>}
        {mode === 'signup' && <div className="mt-5"><label className="label">Name</label><input className="input" value={name} onChange={e=>setName(e.target.value)} required minLength={2}/></div>}
        <div className="mt-5"><label className="label">Email</label><input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
        <div className="mt-4"><label className="label">Password</label><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6}/></div>
        <button disabled={loading} className="btn-primary mt-5 w-full">{loading && <Loader2 className="h-4 w-4 animate-spin"/>}{mode==='login'?'Sign in':'Create account'}</button>
        <button type="button" onClick={()=>{setMode(mode==='login'?'signup':'login');setError('')}} className="btn-ghost mt-2 w-full">
          {mode==='login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </div>
  )
}
