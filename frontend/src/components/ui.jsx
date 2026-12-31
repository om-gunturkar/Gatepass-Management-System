import { useEffect, useRef } from 'react'

const STATUS = {
  pending: ['Waiting for approval', 'bg-warn-soft text-warn'],
  approved: ['Approved', 'bg-accent-soft text-accent'],
  out: ['Outside', 'bg-accent text-on-accent'],
  returned: ['Returned', 'bg-soft text-ink'],
  rejected: ['Rejected', 'bg-danger-soft text-danger'],
  cancelled: ['Cancelled', 'bg-soft text-muted'],
  expired: ['Expired', 'bg-soft text-muted'],
}

export const StatusBadge = ({ status }) => {
  const [label, style] = STATUS[status]
  return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${style}`}>{label}</span>
}

export const PageHeader = ({ title, text, children }) => (
  <header className="flex flex-wrap items-end justify-between gap-3 mb-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {text && <p className="text-sm text-muted mt-1">{text}</p>}
    </div>
    {children}
  </header>
)

export const Empty = ({ title, text }) => (
  <div className="card p-10 text-center">
    <p className="font-semibold">{title}</p>
    <p className="text-sm text-muted mt-1">{text}</p>
  </div>
)

export const Loading = ({ error, onRetry }) =>
  error ? (
    <div role="alert" className="card p-8 text-center">
      <p className="text-danger">{error}</p>
      <button type="button" className="btn mt-4" onClick={onRetry}>Try again</button>
    </div>
  ) : (
    <p role="status" className="p-10 text-center text-muted">Loading...</p>
  )

export const Field = ({ label, id, hint, children }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-semibold mb-1.5">{label}</label>
    {children}
    {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
  </div>
)

export const Photo = ({ person, className = 'w-12 h-12 text-lg' }) =>
  person.photo ? (
    <img src={person.photo} alt={`${person.name}'s photo`} className={`rounded-lg object-cover shrink-0 ${className}`} />
  ) : (
    <span aria-hidden="true" className={`rounded-lg shrink-0 grid place-items-center bg-accent-soft text-accent font-bold ${className}`}>
      {person.name.charAt(0).toUpperCase()}
    </span>
  )

export const Dialog = ({ title, onClose, children }) => {
  const ref = useRef(null)

  useEffect(() => {
    ref.current.showModal()
  }, [])

  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-card text-ink p-6 backdrop:bg-black/60">
      <h2 className="text-lg font-bold mb-4">{title}</h2>
      {children}
    </dialog>
  )
}
