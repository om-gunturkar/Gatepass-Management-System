import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Dialog, Empty, Field, Loading, PageHeader, Photo } from '../components/ui'
import api from '../utils/api'
import { describeStudent, formatTime, PASS_TYPES } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const Requests = () => {
  const { data, error, reload } = useLoad('/passes/requests', 30)
  const { busy, run } = useAction()
  const [rejecting, setRejecting] = useState(null)
  const [note, setNote] = useState('')

  if (!data) return <Loading error={error} onRetry={reload} />

  const review = async (id, decision, note = '') => {
    await run(() => api.post(`/passes/${id}/review`, { decision, note }))
    setRejecting(null)
    setNote('')
    reload()
  }

  return (
    <>
      <PageHeader title="Requests" text={`${data.passes.length} waiting, soonest first`} />
      {data.passes.length === 0 && <Empty title="No requests waiting" text="New ones appear here automatically." />}
      <ul className="space-y-3">
        {data.passes.map((pass) => (
          <li key={pass._id} className="card p-5 flex flex-col lg:flex-row lg:items-center gap-5">
            <div className="flex gap-4 lg:w-72 shrink-0">
              <Photo person={pass.student} />
              <div className="min-w-0">
                <p className="font-semibold break-words">{pass.student.name}</p>
                <p className="text-sm text-muted">{describeStudent(pass.student)}</p>
                <a href={`tel:${pass.student.phone}`} className="text-sm text-accent underline underline-offset-4">{pass.student.phone}</a>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{PASS_TYPES[pass.type].label} to {pass.destination}</p>
              <p className="break-words">{pass.reason}</p>
              <p className="text-sm text-muted mt-1">{formatTime(pass.outAt)} to {formatTime(pass.returnBy)}</p>
              {pass.lateReturns > 0 && (
                <p className={`inline-flex items-center gap-1.5 mt-2 text-sm font-semibold ${pass.lateWarning ? 'text-danger' : 'text-warn'}`}>
                  <TriangleAlert className="w-4 h-4" />{pass.lateReturns} late {pass.lateReturns === 1 ? 'return' : 'returns'} in 30 days
                </p>
              )}
            </div>
            <div className="flex gap-3">
              <button type="button" disabled={busy} onClick={() => setRejecting(pass)} className="btn flex-1">Reject</button>
              <button type="button" disabled={busy} onClick={() => review(pass._id, 'approved')} className="btn btn-main flex-1">Approve</button>
            </div>
          </li>
        ))}
      </ul>

      {rejecting && (
        <Dialog title={`Reject ${rejecting.student.name}'s request?`} onClose={() => setRejecting(null)}>
          <form onSubmit={(e) => { e.preventDefault(); review(rejecting._id, 'rejected', note) }} className="space-y-4">
            <Field label="Why? The student will see this." id="note">
              <textarea id="note" required rows="3" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="input block" />
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setRejecting(null)} className="btn">Keep it</button>
              <button type="submit" disabled={busy} className="btn btn-danger">Reject</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}

export default Requests
