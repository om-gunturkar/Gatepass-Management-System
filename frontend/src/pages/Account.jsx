import { useState } from 'react'
import { toast } from 'react-toastify'
import { Field, PageHeader, Photo } from '../components/ui'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { describeStudent } from '../utils/format'
import { resizePhoto } from '../utils/photo'
import { useAction } from '../utils/useAction'

const Account = () => {
  const { user, setUser } = useAuth()
  const { busy, run } = useAction()
  const [form, setForm] = useState({ current: '', next: '' })
  const photoLocked = user.role === 'student' && user.status === 'active'

  const changePhoto = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const data = await run(async () => api.put('/auth/photo', { photo: await resizePhoto(file) }))
    if (data) {
      setUser(data.user)
      toast.success('Photo saved')
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    const data = await run(() => api.put('/auth/password', form))
    if (!data) return
    localStorage.setItem('token', data.token)
    setForm({ current: '', next: '' })
    toast.success('Password changed. Other devices are logged out.')
  }

  return (
    <>
      <PageHeader title="Account" />
      <div className="grid md:grid-cols-2 gap-5 items-start">
        <section className="card p-6">
          <Photo person={user} className="w-32 h-32 text-5xl" />
          <h2 className="text-lg font-bold mt-4">{user.name}</h2>
          <p className="text-muted break-all">{user.email}</p>
          {user.role === 'student' && <p className="text-muted">{describeStudent(user)}</p>}
          {photoLocked ? (
            <p className="mt-4 text-sm text-muted">Your photo is locked because the warden has verified it.</p>
          ) : (
            <label className="btn mt-4 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              {user.photo ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/*" disabled={busy} onChange={changePhoto} className="sr-only" />
            </label>
          )}
        </section>

        <form onSubmit={changePassword} className="card p-6 space-y-4">
          <h2 className="text-lg font-bold">Change password</h2>
          <Field label="Current password" id="current">
            <input id="current" type="password" required autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} className="input" />
          </Field>
          <Field label="New password" id="next" hint="At least 8 characters">
            <input id="next" type="password" required minLength={8} autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} className="input" />
          </Field>
          <button type="submit" disabled={busy} className="btn btn-main">Change password</button>
        </form>
      </div>
    </>
  )
}

export default Account
