import { useState } from 'react'
import { Download } from 'lucide-react'
import BarPlot from '../components/BarPlot'
import { Loading, PageHeader } from '../components/ui'
import { exportCsv } from '../utils/exportCsv'
import { formatDuration, PASS_TYPES } from '../utils/format'
import { useLoad } from '../utils/useLoad'

const HEADER = ['Student', 'Roll number', 'Block', 'Type', 'Destination', 'Reason', 'Status', 'Left', 'Returned', 'Due back', 'Minutes late']

const formatHour = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`
const toLocal = (value) => (value ? new Date(value).toLocaleString('en-IN') : '')

const getTop = (items) => items.reduce((top, item) => (item.count > top.count ? item : top), items[0])

const Reports = () => {
  const [days, setDays] = useState(30)
  const { data, error, reload } = useLoad(`/reports?days=${days}`)

  if (!data) return <Loading error={error} onRetry={reload} />

  const { summary, exitsByHour, lateByBlock, passes } = data
  const busiest = getTop(exitsByHour)
  const worst = getTop(lateByBlock)
  const stats = [
    ['Requests', summary.requests],
    ['Exits', summary.exits],
    ['Back on time', summary.onTimeRate === null ? '-' : `${summary.onTimeRate}%`],
    ['Average approval time', summary.reviewMinutes === null ? '-' : formatDuration(summary.reviewMinutes)],
  ]

  const download = () =>
    exportCsv(
      `gatepass-last-${days}-days.csv`,
      HEADER,
      passes.map(({ student, ...pass }) => [
        student?.name, student?.rollNo, student?.block, PASS_TYPES[pass.type].label, pass.destination, pass.reason,
        pass.status, toLocal(pass.exitAt), toLocal(pass.entryAt), toLocal(pass.returnBy), pass.lateMinutes,
      ])
    )

  return (
    <>
      <PageHeader title="Reports">
        <div className="flex gap-3">
          <select aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))} className="input !w-auto">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button type="button" onClick={download} disabled={passes.length === 0} className="btn"><Download className="w-4 h-4" />Export CSV</button>
        </div>
      </PageHeader>

      <dl className="card grid grid-cols-2 lg:grid-cols-4 gap-y-5 p-5 mb-5">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-bold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid lg:grid-cols-2 gap-5">
        <BarPlot
          title="When students leave"
          summary={busiest.count ? `Busiest from ${formatHour(busiest.hour)} to ${formatHour((busiest.hour + 1) % 24)}, with ${busiest.count} exits` : 'No exits in this period'}
          data={exitsByHour}
          x="hour"
          unit="exits"
          formatX={formatHour}
        />
        <BarPlot
          title="Late returns by block"
          summary={worst.count ? `Most in Block ${worst.block}, ${worst.count} of ${summary.late}` : 'No late returns in this period'}
          data={lateByBlock}
          x="block"
          unit="late returns"
          formatX={(block) => `Block ${block}`}
          showValues
        />
      </div>
    </>
  )
}

export default Reports
