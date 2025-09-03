import { useEffect, useRef, useState } from 'react'
import { getAppConfig } from '@/lib/env-validator'
import type { MediaProgressResponse } from '@/types/api.d'

export interface UseMediaProgressState {
  progress: MediaProgressResponse | null
  error: string | null
  isConnecting: boolean
}

/**
 * Subscribe to server-sent progress events for a media upload/processing task.
 * Connects to `${API_BASE_URL}/web-chat/progress-stream/{media_id}` and
 * returns the most recent progress payload.
 */
export function useMediaProgress(mediaId: string | null): UseMediaProgressState {
  const [progress, setProgress] = useState<MediaProgressResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isConnecting, setIsConnecting] = useState<boolean>(false)

  // Keep a ref to the current EventSource so we can close it on cleanup
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    // Cleanup any existing connection when mediaId changes or component unmounts
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }

    if (!mediaId) {
      setProgress(null)
      setError(null)
      setIsConnecting(false)
      return
    }

    const { apiBaseUrl } = getAppConfig()
    const streamUrl = `${apiBaseUrl}/web-chat/progress-stream/${mediaId}`

    try {
      setIsConnecting(true)
      setError(null)

      const es = new EventSource(streamUrl)
      eventSourceRef.current = es

      es.onopen = () => {
        setIsConnecting(false)
      }

      es.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data) as MediaProgressResponse
          setProgress(data)

          // Auto-close when terminal status is reached
          if (data.status === 'ready' || data.status === 'error') {
            es.close()
            eventSourceRef.current = null
          }
        } catch (parseError) {
          setError('Failed to parse progress update')
        }
      }

      es.onerror = () => {
        setError('Progress stream connection error')
        setIsConnecting(false)
        // Let the browser retry automatically; if closed elsewhere, ignore
      }
    } catch (connectionError) {
      setError('Failed to establish progress stream')
      setIsConnecting(false)
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
    }
  }, [mediaId])

  return { progress, error, isConnecting }
}

export default useMediaProgress











