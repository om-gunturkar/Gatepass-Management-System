import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Field } from '../components/ui'
import ThemeToggle from '../components/ThemeToggle'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { BLOCKS } from '../utils/format'
import { useAction } from '../utils/useAction'

const EMPTY = { name: '', email: '', password: '', phone: '', rollNo: '', block: '', room: '' }

const AuthPage = ({ isSignup = false }) => {
  const { startSession } = useAuth()
  const { busy, run } = useAction()
  const [form, setForm] = useState(EMPTY)

  const bind = (name) => ({
    id: name,
    name,
    required: true,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    className: 'input',
  })

  const submit = async (e) => {
    e.preventDefault()
    const data = await run(() => api.post(isSignup ? '/auth/register' : '/auth/login', form))
    if (data) startSession(data)
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-[2fr_3fr]">
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-[#12604a] text-white">
        <p className="text-lg font-bold">Gatepass</p>
        <div>
          <h2 className="text-4xl font-bold tracking-tight leading-tight max-w-sm">Leave the hostel without the paper register.</h2>
          <p className="mt-4 text-white/85 max-w-sm">Ask for a pass, get it approved, and show your code at the gate.</p>
        </div>
        <p className="text-sm text-white/75">For students, wardens and gate staff</p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-16 lg:py-6">
        <div className="absolute top-3 right-3"><ThemeToggle /></div>
        <form onSubmit={submit} className={`w-full space-y-4 ${isSignup ? 'max-w-lg' : 'max-w-sm'}`}>
          <img src="/icon.svg" alt="" className="w-11 h-11 lg:hidden" />
          <h1 className="text-2xl font-bold tracking-tight">{isSignup ? 'Create a student account' : 'Log in'}</h1>

          {isSignup && (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name" id="name"><input {...bind('name')} autoComplete="name" /></Field>
              <Field label="Phone" id="phone"><input {...bind('phone')} type="tel" autoComplete="tel" /></Field>
              <Field label="Roll number" id="rollNo"><input {...bind('rollNo')} /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Block" id="block">
                  <select {...bind('block')}>
                    <option value="" disabled>Choose</option>
                    {BLOCKS.map((block) => <option key={block}>{block}</option>)}
                  </select>
                </Field>
                <Field label="Room" id="room"><input {...bind('room')} /></Field>
              </div>
            </div>
          )}

          <Field label="Email" id="email"><input {...bind('email')} type="email" autoComplete="email" /></Field>
          <Field label="Password" id="password" hint={isSignup ? 'At least 8 characters' : undefined}>
            <input {...bind('password')} type="password" minLength={isSignup ? 8 : undefined} autoComplete={isSignup ? 'new-password' : 'current-password'} />
          </Field>

          <button type="submit" disabled={busy} className="btn btn-main w-full">{busy ? 'Please wait...' : isSignup ? 'Create account' : 'Log in'}</button>
          <p className="text-sm text-muted text-center">
            {isSignup ? 'Already have an account? ' : 'New student? '}
            <Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-accent underline underline-offset-4">{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </main>
    </div>
  )
}

export default AuthPage
