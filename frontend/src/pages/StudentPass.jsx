import { Link } from 'react-router-dom'
import PassForm from '../components/PassForm'
import PassTicket from '../components/PassTicket'
import { Loading, PageHeader, StatusBadge } from '../components/ui'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { formatDuration, formatTime, PASS_TYPES } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const OPEN = ['pending', 'approved', 'out']

const History = ({ passes }) => (
  <section className="mt-10">
    <h2 className="text-lg font-bold mb-3">Earlier passes</h2>
    <ul className="card divide-y divide-line">
      {passes.map((pass) => (
        <li key={pass._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold break-words">{PASS_TYPES[pass.type].label}, {pass.destination}</p>
            <p className="text-sm text-muted">{formatTime(pass.exitAt || pass.outAt)}</p>
            {pass.note && <p className="text-sm mt-1">Warden's note: {pass.note}</p>}
          </div>
          <div className="flex items-center gap-3">
            {pass.lateMinutes > 0 && <span className="text-sm font-semibold text-danger">{formatDuration(pass.lateMinutes)} late</span>}
            <StatusBadge status={pass.status} />
          </div>
        </li>
      ))}
    </ul>
  </section>
)

const StudentPass = () => {
  const { user } = useAuth()
  const { data, error, reload } = useLoad('/passes/mine', 20)
  const { busy, run } = useAction()

  if (user.status === 'pending') {
    return (
      <div className="card p-8 max-w-xl">
        <h1 className="text-xl font-bold">{user.photo ? 'Waiting for the warden to verify you' : 'Add your photo to continue'}</h1>
        <p className="mt-2 text-muted">
          {user.photo
            ? "You can request a pass as soon as the warden has checked your details."
            : 'The guard compares it with your face at the gate, so use a clear, recent photo.'}
        </p>
        <Link to="/account" className={`btn mt-6 ${user.photo ? '' : 'btn-main'}`}>{user.photo ? 'Check my details' : 'Add photo'}</Link>
      </div>
    )
  }
  if (!data) return <Loading error={error} onRetry={reload} />

  const open = data.passes.find(({ status }) => OPEN.includes(status))
  const earlier = data.passes.filter((pass) => pass !== open)

  const cancel = async () => {
    if (await run(() => api.post(`/passes/${open._id}/cancel`))) reload()
  }

  return (
    <>
      <PageHeader title={open ? 'Your pass' : 'Request a pass'} text={open ? undefined : 'You can have one open pass at a time'} />
      {open ? (
        <PassTicket pass={open}>
          {open.status !== 'out' && <button type="button" disabled={busy} onClick={cancel} className="btn btn-danger">Cancel pass</button>}
        </PassTicket>
      ) : (
        <PassForm onCreated={reload} />
      )}
      {earlier.length > 0 && <History passes={earlier} />}
    </>
  )
}

export default StudentPass
