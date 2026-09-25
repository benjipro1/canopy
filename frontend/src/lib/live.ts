import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Device, Environment, LiveEvent } from './types'

/**
 * Mantiene un WebSocket con el backend y vuelca los eventos en la caché de React Query:
 * la tarjeta de ambiente se actualiza sola cuando llega una lectura del ESP32.
 */
export function useLiveUpdates(enabled: boolean) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled) return
    let ws: WebSocket | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let ping: ReturnType<typeof setInterval> | undefined
    let attempts = 0
    let closed = false

    const upsertDevice = (devices: Device[], device: Device) =>
      devices.some((d) => d.id === device.id)
        ? devices.map((d) => (d.id === device.id ? device : d))
        : [...devices, device]

    const onEvent = (event: LiveEvent) => {
      if (event.type === 'alert') {
        for (const key of [['alerts'], ['spaces'], ['space', event.space_id], ['activity', event.space_id]]) {
          queryClient.invalidateQueries({ queryKey: key })
        }
        return
      }
      if (event.type === 'notifications') {
        queryClient.invalidateQueries({ queryKey: ['notifications'] })
        return
      }
      if (event.space_id != null) {
        queryClient.setQueryData<Environment>(['environment', event.space_id], (env) =>
          env && {
            ...env,
            reading: event.type === 'reading' ? event.reading : env.reading,
            devices: upsertDevice(env.devices, event.device),
          },
        )
        if (event.type === 'reading') {
          queryClient.invalidateQueries({ queryKey: ['readings', event.space_id] })
        }
      }
      queryClient.setQueryData<Device[]>(['devices'], (devices) =>
        devices && upsertDevice(devices, event.device),
      )
    }

    const connect = () => {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
      ws = new WebSocket(`${protocol}://${location.host}/api/ws`)
      ws.onopen = () => {
        attempts = 0
        // Al reconectar pudo haberse perdido algo: refresca el ambiente
        queryClient.invalidateQueries({ queryKey: ['environment'] })
        ping = setInterval(() => ws?.readyState === WebSocket.OPEN && ws.send('ping'), 25_000)
      }
      ws.onmessage = (e) => {
        try {
          onEvent(JSON.parse(e.data) as LiveEvent)
        } catch {
          /* mensaje desconocido */
        }
      }
      ws.onclose = () => {
        clearInterval(ping)
        if (closed) return
        attempts += 1
        retry = setTimeout(connect, Math.min(30_000, 1000 * 2 ** attempts))
      }
    }

    connect()
    return () => {
      closed = true
      clearTimeout(retry)
      clearInterval(ping)
      ws?.close()
    }
  }, [enabled, queryClient])
}

/** Fecha "ahora" que se refresca sola, para los "hace 12 s" y para detectar lecturas viejas. */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
