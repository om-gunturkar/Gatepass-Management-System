import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

const SCAN_EVERY = 200

const QrScanner = ({ onScan }) => {
  const videoRef = useRef(null)
  const onScanRef = useRef(onScan)
  const [error, setError] = useState('')

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    let stream
    let timer
    let stopped = false

    const scan = () => {
      if (stopped || video.readyState < video.HAVE_ENOUGH_DATA) return
      const scale = Math.min(1, 640 / video.videoWidth)
      canvas.width = video.videoWidth * scale
      canvas.height = video.videoHeight * scale
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
      const result = jsQR(data, width, height)
      if (result?.data) onScanRef.current(result.data)
    }

    const start = async () => {
      try {
        if (!navigator.mediaDevices) throw new Error('insecure')
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) return stream.getTracks().forEach((track) => track.stop())
        video.srcObject = stream
        await video.play()
        timer = setInterval(scan, SCAN_EVERY)
      } catch (err) {
        if (stopped) return
        setError(
          err.message === 'insecure'
            ? 'The camera only works on localhost or an https address.'
            : "The camera couldn't start. Allow camera access, or use the 6-digit code."
        )
      }
    }

    start()
    return () => {
      stopped = true
      clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return (
    <div className="relative aspect-square rounded-xl overflow-hidden bg-black">
      <video ref={videoRef} muted playsInline aria-label="Camera view" className="w-full h-full object-cover" />
      {error ? (
        <p role="alert" className="absolute inset-0 grid place-items-center p-8 text-center text-white">{error}</p>
      ) : (
        <span aria-hidden="true" className="absolute inset-[18%] rounded-2xl border-4 border-white/80" />
      )}
    </div>
  )
}

export default QrScanner
