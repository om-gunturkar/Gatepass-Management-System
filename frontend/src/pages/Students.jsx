import { useState } from 'react'
import { Loading, PageHeader, Photo } from '../components/ui'
import api from '../utils/api'
import { describeStudent } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const Students = () => {
  const { data, error, reload } = useLoad('/users/students')
  const { busy, run } = useAction()
  const [search, setSearch] = useState('')

  if (!data) return <Loading error={error} onRetry={reload} />

  const setStatus = async (id, status) => {
    await run(() => api.put(`/users/${id}/status`, { status }))
    reload()
  }
  const query = search.trim().toLowerCase()
  const students = data.students.filter(({ name, rollNo = '', room = '' }) => `${name} ${rollNo} ${room}`.toLowerCase().includes(query))

  return (
    <>
      <PageHeader title="Students" text={`${data.students.length} verified, ${data.waiting.length} waiting`}>
        <input type="search" aria-label="Search students" placeholder="Name, roll number or room" value={search} onChange={(e) => setSearch(e.target.value)} className="input sm:!w-72" />
      </PageHeader>

      {data.waiting.length > 0 && (
        <section className="mb-8">
          <h2 className="font-bold mb-3">Waiting to be verified</h2>
          <ul className="grid md:grid-cols-2 gap-3">
            {data.waiting.map((student) => (
              <li key={student._id} className="card p-4 flex gap-4">
                <Photo person={student} className="w-24 h-24 text-3xl" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold break-words">{student.name}</p>
                  <p className="text-sm text-muted">{describeStudent(student)}</p>
                  {!student.photo && <p className="text-sm text-warn font-semibold">No photo yet</p>}
                  <div className="flex gap-2 mt-3">
                    <button type="button" disabled={busy} onClick={() => setStatus(student._id, 'blocked')} className="btn">Refuse</button>
                    <button type="button" disabled={busy || !student.photo} onClick={() => setStatus(student._id, 'active')} className="btn btn-main">Verify</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="card divide-y divide-line">
        {students.map((student) => (
          <li key={student._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold break-words">{student.name}</p>
              <p className="text-sm text-muted">{describeStudent(student)}</p>
            </div>
            <button type="button" disabled={busy} onClick={() => setStatus(student._id, student.status === 'blocked' ? 'active' : 'blocked')} className={`btn ${student.status === 'blocked' ? '' : 'btn-danger'}`}>
              {student.status === 'blocked' ? 'Unblock' : 'Block'}
            </button>
          </li>
        ))}
        {students.length === 0 && <li className="p-8 text-center text-muted">{query ? 'No student matches your search' : 'No verified students yet'}</li>}
      </ul>
    </>
  )
}

export default Students
