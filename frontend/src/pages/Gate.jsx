import { useCallback, useRef, useState } from 'react'
import { LogIn, LogOut } from 'lucide-react'
import { toast } from 'react-toastify'
import QrScanner from '../components/QrScanner'
import { Field, PageHeader, Photo, StatusBadge } from '../components/ui'
import api from '../utils/api'
import { describeStudent, formatDuration, formatTime, minutesLate, PASS_TYPES } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const Gate = () => {
  const { data, reload } = useLoad('/gate/recent')
  const { busy, run } = useAction()
  const [result, setResult] = useState(null)
  const [code, setCode] = useState('')
  const lastScan = useRef({ value: '', at: 0 })

  const lookup = useCallback(async (value) => {
    const found = await run(() => api.post('/gate/lookup', { value }))
    if (found) setResult(found)
    setCode('')
  }, [])

  const handleScan = useCallback((value) => {
    const { value: last, at } = lastScan.current
    if (value === last && Date.now() - at < 4000) return
    lastScan.current = { value, at: Date.now() }
    lookup(value)
  }, [lookup])

  const finish = () => {
    lastScan.current.at = Date.now()
    setResult(null)
  }

  const record = async () => {
    const { pass, action } = result
    const saved = await run(() => api.post(`/gate/${pass._id}`, { action }))
    if (saved?.lateMinutes > 0) toast.warn(`${pass.student.name} was ${formatDuration(saved.lateMinutes)} late`)
    finish()
    reload()
  }

  if (result) {
    const { pass, action, reason } = result
    const late = action === 'entry' ? minutesLate(pass.returnBy) : 0
    return (
      <div className="card p-6 max-w-lg mx-auto text-center">
        <Photo person={pass.student} className="w-44 h-44 text-6xl mx-auto" />
        <h1 className="text-2xl font-bold mt-4">{pass.student.name}</h1>
        <p className="text-muted">{describeStudent(pass.student)}</p>
        <div className="my-5 py-4 border-y border-line space-y-1">
          <p className="font-semibold">{PASS_TYPES[pass.type].label} to {pass.destination}</p>
          <p className="text-sm text-muted">{formatTime(pass.outAt)} to {formatTime(pass.returnBy)}</p>
          <p className="pt-2"><StatusBadge status={pass.status} /></p>
        </div>
        {reason && <p role="alert" className="p-3 mb-4 rounded-lg bg-danger-soft text-danger font-semibold">{reason}. Don't let the student through.</p>}
        {late > 0 && <p role="alert" className="p-3 mb-4 rounded-lg bg-warn-soft text-warn font-semibold">{formatDuration(late)} late</p>}
        {action && <p className="text-sm mb-4">Does the photo match the student in front of you?</p>}
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={finish} className="btn flex-1">{action ? 'No, stop' : 'Scan next'}</button>
          {action && (
            <button type="button" disabled={busy} onClick={record} className="btn btn-main flex-1">
              {action === 'exit' ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              Record {action === 'exit' ? 'exit' : 'return'}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Gate" text="Point the camera at the student's QR code" />
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <QrScanner onScan={handleScan} />
        <div className="space-y-6">
          <form onSubmit={(e) => { e.preventDefault(); lookup(code) }} className="card p-5">
            <Field label="Or type the 6-digit code" id="code">
              <div className="flex gap-3">
                <input id="code" required inputMode="numeric" pattern="[0-9]{6}" title="6 digits" maxLength={6} autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className="input tracking-[0.2em] tabular-nums" />
                <button type="submit" disabled={busy} className="btn btn-main">Check</button>
              </div>
            </Field>
          </form>
          <section>
            <h2 className="font-bold mb-3">Last at the gate</h2>
            <ul className="card divide-y divide-line">
              {data?.logs.map(({ _id, student, action, at }) => (
                <li key={_id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="min-w-0"><span className="block font-semibold truncate">{student.name}</span><span className="text-sm text-muted">{formatTime(at)}</span></span>
                  <span className="text-sm font-semibold">{action === 'exit' ? 'Left' : 'Returned'}</span>
                </li>
              ))}
              {data?.logs.length === 0 && <li className="p-6 text-center text-muted">Nobody has been scanned yet</li>}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}

export default Gate
