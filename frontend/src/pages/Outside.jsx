import { useState } from 'react'
import { Empty, Loading, PageHeader, Photo } from '../components/ui'
import { BLOCKS, describeStudent, formatDuration, formatTime, minutesLate, PASS_TYPES } from '../utils/format'
import { useLoad } from '../utils/useLoad'

const Outside = () => {
  const { data, error, reload } = useLoad('/passes/outside', 30)
  const [block, setBlock] = useState('')

  if (!data) return <Loading error={error} onRetry={reload} />

  const passes = data.passes.filter(({ student }) => !block || student.block === block)
  const late = passes.filter(({ returnBy }) => minutesLate(returnBy) > 0).length

  return (
    <>
      <PageHeader title="Outside now" text={`${passes.length} outside, ${late} late. Updates every 30 seconds.`}>
        <select aria-label="Hostel block" value={block} onChange={(e) => setBlock(e.target.value)} className="input !w-auto">
          <option value="">All blocks</option>
          {BLOCKS.map((name) => <option key={name} value={name}>Block {name}</option>)}
        </select>
      </PageHeader>
      {passes.length === 0 && <Empty title="Everyone is in" text="Students appear here when the guard records their exit." />}
      <ul className="space-y-3">
        {passes.map((pass) => {
          const minutes = minutesLate(pass.returnBy)
          return (
            <li key={pass._id} className={`card p-4 flex flex-wrap items-center gap-4 ${minutes > 0 ? '!border-danger' : ''}`}>
              <Photo person={pass.student} />
              <div className="flex-1 min-w-48">
                <p className="font-semibold">{pass.student.name}</p>
                <p className="text-sm text-muted">{describeStudent(pass.student)}</p>
                <a href={`tel:${pass.student.phone}`} className="text-sm text-accent underline underline-offset-4">{pass.student.phone}</a>
              </div>
              <div className="flex-1 min-w-48 text-sm">
                <p>{PASS_TYPES[pass.type].label}, {pass.destination}</p>
                <p className="text-muted">Left {formatTime(pass.exitAt)}</p>
              </div>
              <div className="sm:text-right text-sm">
                <p className={minutes > 0 ? 'font-bold text-danger text-base' : 'font-semibold'}>{minutes > 0 ? `${formatDuration(minutes)} late` : `Back in ${formatDuration(-minutes)}`}</p>
                <p className="text-muted">Due {formatTime(pass.returnBy)}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export default Outside
