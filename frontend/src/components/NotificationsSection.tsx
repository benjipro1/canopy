import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../lib/api'
import { pad2 } from '../lib/format'
import { IconCheck, IconSend } from './icons'
import { Button, ErrorText, Field, SectionTitle, Select } from './ui'

const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export function NotificationsSection() {
  const queryClient = useQueryClient()
  const settings = useQuery({ queryKey: ['notifications'], queryFn: api.notifications })
  const [link, setLink] = useState<{ code: string; url: string | null } | null>(null)
  const [testSent, setTestSent] = useState(false)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] })

  const createLink = useMutation({
    mutationFn: api.telegramLink,
    onSuccess: (data) => {
      setLink(data)
      if (data.url) window.open(data.url, '_blank', 'noopener')
    },
  })
  const unlink = useMutation({ mutationFn: api.unlinkTelegram, onSuccess: refresh })
  const test = useMutation({ mutationFn: api.testNotification, onSuccess: () => setTestSent(true) })
  const summary = useMutation({
    // La zona horaria del navegador define a qué hora local llega el resumen
    mutationFn: (hour: number | null) =>
      api.updateNotifications({ summary_hour: hour, timezone: browserTimezone() }),
    onSuccess: refresh,
  })

  const s = settings.data
  if (!s) return <ErrorText error={settings.error} />

  return (
    <section className="mb-10">
      <SectionTitle title="Telegram" aside={s.linked ? 'vinculado' : undefined} />
      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-card p-5">
        {!s.telegram_configured && (
          <div className="text-sm text-ink-2">
            <p className="font-medium text-ink">El bot todavía no está configurado en el servidor.</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>
                En Telegram, habla con <span className="font-mono">@BotFather</span> y envía{' '}
                <span className="font-mono">/newbot</span>.
              </li>
              <li>
                Copia el token en el <span className="font-mono">.env</span> como{' '}
                <span className="font-mono">TELEGRAM_BOT_TOKEN=…</span>
              </li>
              <li>Reinicia el backend y vuelve aquí para vincular tu chat.</li>
            </ol>
          </div>
        )}

        {s.telegram_configured && !s.linked && (
          <div className="flex flex-col gap-3 text-sm text-ink-2">
            <p>
              Vincula tu chat para recibir las alertas{s.bot_username && <> de <span className="font-mono">@{s.bot_username}</span></>}.
            </p>
            {link ? (
              <div className="rounded-2xl bg-chip px-4 py-3">
                <p>
                  Se abrió Telegram: toca <b>Iniciar</b>. Si no se abrió,{' '}
                  {link.url ? (
                    <a href={link.url} target="_blank" rel="noreferrer" className="text-accent underline">
                      abre este enlace
                    </a>
                  ) : (
                    'envía al bot'
                  )}{' '}
                  o envíale <span className="font-mono">/start {link.code}</span>
                </p>
                <p className="mt-1 text-xs text-muted">El código vence en 15 minutos. Esta página se actualiza sola al vincular.</p>
              </div>
            ) : (
              <Button className="self-start" onClick={() => createLink.mutate()} disabled={createLink.isPending}>
                <IconSend width={16} height={16} /> Vincular Telegram
              </Button>
            )}
            <ErrorText error={createLink.error} />
          </div>
        )}

        {s.telegram_configured && s.linked && (
          <>
            <p className="flex items-center gap-2 text-sm">
              <IconCheck width={16} height={16} className="text-accent" />
              Las alertas llegan a tu Telegram{s.bot_username && <> vía <span className="font-mono">@{s.bot_username}</span></>}.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => test.mutate()} disabled={test.isPending}>
                {testSent ? 'Prueba enviada' : 'Enviar prueba'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => confirm('¿Dejar de recibir alertas en Telegram?') && unlink.mutate()}
              >
                Desvincular
              </Button>
            </div>
            <Field label="Resumen diario" hint={`Hora local (${s.timezone}). Incluye ambiente de 24 h, riegos y alertas.`}>
              <Select
                value={s.summary_hour ?? ''}
                onChange={(e) => summary.mutate(e.target.value === '' ? null : Number(e.target.value))}
                className="max-w-56"
              >
                <option value="">Sin resumen</option>
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {pad2(h)}:00
                  </option>
                ))}
              </Select>
            </Field>
            <ErrorText error={test.error ?? unlink.error ?? summary.error} />
          </>
        )}
      </div>
    </section>
  )
}
