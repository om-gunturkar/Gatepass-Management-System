import { useCallback, useEffect, useState } from 'react'
import api, { getErrorMessage } from './api'

export const useLoad = (path, refreshSeconds) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      const res = await api.get(path)
      setData(res.data)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }, [path])

  useEffect(() => {
    reload()
    if (!refreshSeconds) return
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), refreshSeconds * 1000)
    return () => clearInterval(timer)
  }, [reload, refreshSeconds])

  return { data, error, reload }
}
