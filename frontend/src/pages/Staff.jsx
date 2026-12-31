import { useState } from 'react'
import { Field, Loading, PageHeader } from '../components/ui'
import api from '../utils/api'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const EMPTY = { name: '', email: '', phone: '', password: '', role: 'guard' }

const Staff = () => {
  const { data, error, reload } = useLoad('/users/staff')
  const { busy, run } = useAction()
  const [form, setForm] = useState(EMPTY)

  if (!data) return <Loading error={error} onRetry={reload} />

  const bind = (name) => ({ id: name, required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input' })

  const create = async (e) => {
    e.preventDefault()
    if (!(await run(() => api.post('/users/staff', form)))) return
    setForm(EMPTY)
    reload()
  }

  const setStatus = async (id, status) => {
    await run(() => api.put(`/users/${id}/status`, { status }))
    reload()
  }

  return (
    <>
      <PageHeader title="Staff" text="Wardens approve passes. Guards scan them." />
      <div className="grid lg:grid-cols-[3fr_2fr] gap-6 items-start">
        <ul className="card divide-y divide-line">
          {data.staff.map(({ _id, name, email, role, status }) => (
            <li key={_id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold break-words">{name} <span className="font-normal text-muted">{role}</span></p>
                <p className="text-sm text-muted break-all">{email}</p>
              </div>
              <button type="button" disabled={busy} onClick={() => setStatus(_id, status === 'blocked' ? 'active' : 'blocked')} className={`btn ${status === 'blocked' ? '' : 'btn-danger'}`}>{status === 'blocked' ? 'Unblock' : 'Block'}</button>
            </li>
          ))}
          {data.staff.length === 0 && <li className="p-8 text-center text-muted">Add your first warden or guard</li>}
        </ul>

        <form onSubmit={create} className="card p-5 space-y-4">
          <h2 className="font-bold">Add staff</h2>
          <Field label="Role" id="role">
            <select {...bind('role')}><option value="guard">Guard</option><option value="warden">Warden</option></select>
          </Field>
          <Field label="Full name" id="name"><input {...bind('name')} autoComplete="off" /></Field>
          <Field label="Email" id="email"><input {...bind('email')} type="email" autoComplete="off" /></Field>
          <Field label="Phone" id="phone"><input {...bind('phone')} type="tel" autoComplete="off" /></Field>
          <Field label="First password" id="password" hint="Ask them to change it on their Account page"><input {...bind('password')} type="password" minLength={8} autoComplete="new-password" /></Field>
          <button type="submit" disabled={busy} className="btn btn-main w-full">Add staff</button>
        </form>
      </div>
    </>
  )
}

export default Staff
