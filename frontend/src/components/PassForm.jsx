import { useState } from 'react'
import { addHours, setHours, startOfHour } from 'date-fns'
import api from '../utils/api'
import { PASS_TYPES, toInputValue } from '../utils/format'
import { useAction } from '../utils/useAction'
import { Field } from './ui'

const getDefaults = (type) => {
  const outAt = startOfHour(addHours(new Date(), 1))
  const evening = setHours(outAt, 21)
  const returnBy = type === 'day' ? (evening > outAt ? evening : addHours(outAt, 1)) : addHours(outAt, 24)
  return { outAt: toInputValue(outAt), returnBy: toInputValue(returnBy) }
}

const PassForm = ({ onCreated }) => {
  const { busy, run } = useAction()
  const [form, setForm] = useState({ type: 'day', reason: '', destination: '', ...getDefaults('day') })

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const chooseType = (type) => setForm({ ...form, type, ...getDefaults(type) })

  const submit = async (e) => {
    e.preventDefault()
    const body = { ...form, outAt: new Date(form.outAt).toISOString(), returnBy: new Date(form.returnBy).toISOString() }
    if (await run(() => api.post('/passes', body))) onCreated()
  }

  return (
    <form onSubmit={submit} className="card p-6 md:p-8 space-y-6">
      <fieldset>
        <legend className="text-sm font-semibold mb-2">What kind of pass do you need?</legend>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(PASS_TYPES).map(([type, { label, rule }]) => (
            <label key={type} className={`p-3 rounded-lg border cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${form.type === type ? 'border-accent bg-accent-soft' : 'border-control hover:bg-soft'}`}>
              <input type="radio" name="type" value={type} checked={form.type === type} onChange={() => chooseType(type)} className="sr-only" />
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-muted mt-0.5">{rule}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Leaving" id="outAt">
          <input id="outAt" name="outAt" type="datetime-local" required value={form.outAt} onChange={update} className="input" />
        </Field>
        <Field label="Back by" id="returnBy">
          <input id="returnBy" name="returnBy" type="datetime-local" required min={form.outAt} value={form.returnBy} onChange={update} className="input" />
        </Field>
        <Field label="Where are you going?" id="destination">
          <input id="destination" name="destination" required maxLength={100} value={form.destination} onChange={update} placeholder="FC Road, Pune" className="input" />
        </Field>
        <Field label="Reason" id="reason">
          <input id="reason" name="reason" required minLength={3} maxLength={300} value={form.reason} onChange={update} placeholder="Buying books" className="input" />
        </Field>
      </div>

      <button type="submit" disabled={busy} className="btn btn-main w-full sm:w-auto">{busy ? 'Sending...' : 'Send request'}</button>
    </form>
  )
}

export default PassForm
