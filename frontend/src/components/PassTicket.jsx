import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight } from 'lucide-react'
import { formatDuration, formatTime, minutesLate, PASS_TYPES } from '../utils/format'
import { StatusBadge } from './ui'

const Time = ({ label, value }) => (
  <div>
    <p className="text-xs text-muted">{label}</p>
    <p className="font-semibold">{formatTime(value)}</p>
  </div>
)

const PassTicket = ({ pass, children }) => {
  const late = pass.status === 'out' ? minutesLate(pass.returnBy) : 0

  return (
    <article className="card overflow-hidden md:flex">
      <div className="flex-1 p-6 md:p-8 min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">{PASS_TYPES[pass.type].label}</h2>
          <StatusBadge status={pass.status} />
        </div>
        <p className="mt-1 text-muted break-words">{pass.reason}, {pass.destination}</p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-6">
          <Time label={pass.exitAt ? 'Left' : 'Leaving'} value={pass.exitAt || pass.outAt} />
          <ArrowRight aria-hidden="true" className="w-5 h-5 text-muted hidden sm:block" />
          <Time label="Back by" value={pass.returnBy} />
        </div>

        {late > 0 && (
          <p role="alert" className="mt-6 p-3 rounded-lg bg-danger-soft text-danger text-sm font-semibold">You're {formatDuration(late)} late. Please return to the hostel.</p>
        )}
        {pass.status === 'pending' && <p className="mt-6 text-sm text-muted">Your QR code will appear here once the warden approves this request.</p>}
        {pass.note && <p className="mt-6 text-sm"><span className="font-semibold">Warden's note:</span> {pass.note}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>

      {pass.token && (
        <div className="relative p-6 md:p-8 border-t-2 md:border-t-0 md:border-l-2 border-dashed border-line text-center">
          <span aria-hidden="true" className="absolute w-6 h-6 rounded-full bg-page border border-line -top-[13px] -left-3 md:-top-3 md:-left-[13px]" />
          <span aria-hidden="true" className="absolute w-6 h-6 rounded-full bg-page border border-line -top-[13px] -right-3 md:top-auto md:right-auto md:-bottom-3 md:-left-[13px]" />
          <div className="inline-block p-3 rounded-lg bg-white">
            <QRCodeSVG value={pass.token} size={176} level="M" title="Gate QR code" />
          </div>
          <p className="mt-3 text-xs text-muted">Show this at the gate, or give the code</p>
          <p className="text-2xl font-bold tracking-[0.2em] tabular-nums">{pass.code}</p>
        </div>
      )}
    </article>
  )
}

export default PassTicket
