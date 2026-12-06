import { useEffect, useRef, useState } from 'react'
import type { Span } from '../engine/spanMerger'
import type { NerRequest, NerResponse } from './protocol'

export type NerStatus = 'off' | 'loading' | 'ready' | 'fallback'

interface Job {
  id: number
  text: string
}

export function useLocalNer(prompt: string) {
  const worker = useRef<Worker | null>(null)
  const watchdog = useRef<number | undefined>(undefined)
  const nextId = useRef(0)
  const job = useRef<Job | undefined>(undefined)
  const [status, setStatus] = useState<NerStatus>('off')
  const [result, setResult] = useState<{ text: string; spans: Span[] }>()
  const [scanning, setScanning] = useState(false)

  useEffect(() => () => {
    worker.current?.terminate()
    window.clearTimeout(watchdog.current)
  }, [])

  function enable() {
    if (worker.current) return

    function fallBack() {
      window.clearTimeout(watchdog.current)
      worker.current?.terminate()
      worker.current = null
      setScanning(false)
      setStatus('fallback')
    }

    setStatus('loading')
    try {
      const instance = new Worker(new URL('./nerWorker.ts', import.meta.url), { type: 'module' })
      worker.current = instance
      instance.addEventListener('error', event => {
        event.preventDefault()
        if (worker.current === instance) fallBack()
      })
      instance.addEventListener('messageerror', () => {
        if (worker.current === instance) fallBack()
      })
      instance.addEventListener('message', ({ data }: MessageEvent<NerResponse>) => {
        if (worker.current !== instance) return
        if (data.type === 'fallback') fallBack()
        if (data.type === 'ready') {
          window.clearTimeout(watchdog.current)
          setStatus('ready')
        }
        if (data.type === 'result' && data.id === job.current?.id) {
          setResult({ text: job.current.text, spans: data.spans })
          setScanning(false)
        }
      })
      watchdog.current = window.setTimeout(fallBack, 180_000)
      instance.postMessage({ type: 'load' } satisfies NerRequest)
    } catch {
      fallBack()
    }
  }

  useEffect(() => {
    if (status !== 'ready') return
    job.current = undefined
    setScanning(Boolean(prompt.trim()))
    if (!prompt.trim()) return

    const timer = window.setTimeout(() => {
      if (!worker.current) return
      const current = { id: ++nextId.current, text: prompt }
      job.current = current
      worker.current.postMessage({ type: 'scan', ...current } satisfies NerRequest)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [prompt, status])

  return { status, enable, scanning, result: result?.text === prompt ? result : undefined }
}
