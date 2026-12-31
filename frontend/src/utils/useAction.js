import { useState } from 'react'
import { toast } from 'react-toastify'
import { getErrorMessage } from './api'

export const useAction = () => {
  const [busy, setBusy] = useState(false)

  const run = async (action) => {
    setBusy(true)
    try {
      const res = await action()
      if (res?.data?.message) toast.success(res.data.message)
      return res?.data || true
    } catch (err) {
      if (err.response?.status !== 401 || !localStorage.getItem('token')) toast.error(getErrorMessage(err))
      return null
    } finally {
      setBusy(false)
    }
  }

  return { busy, run }
}
