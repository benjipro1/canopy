import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router'
import { cx } from '../lib/cx'
import { IconBack, IconClose } from './icons'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cx(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:opacity-50',
        variant === 'primary' && 'bg-accent text-white hover:bg-accent-strong',
        variant === 'secondary' && 'border border-line bg-card text-ink hover:bg-chip',
        variant === 'ghost' && 'text-ink-2 hover:bg-chip',
        variant === 'danger' && 'border border-danger/30 text-danger hover:bg-danger/5',
        className,
      )}
      {...props}
    />
  )
}

export function RoundButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        'grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink hover:bg-chip',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function BackLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      aria-label="Volver"
      className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink hover:bg-chip"
    >
      <IconBack />
    </Link>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cx('flex flex-col gap-1.5', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  )
}

const inputClass =
  'h-11 w-full rounded-xl border border-line bg-white/70 px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputClass, className)} {...props} />
}

/** Campo numérico que acepta coma o punto decimal y abre el teclado numérico en el celular. */
export function NumberInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      pattern="[0-9]*[.,]?[0-9]*"
      title="Número, ej. 1.36"
      className="font-mono"
      {...props}
    />
  )
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(inputClass, 'select-chevron appearance-none pr-10', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputClass, 'h-auto min-h-24 py-3', className)} {...props} />
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center rounded-md border border-line bg-chip px-2 py-0.5 font-mono text-[11px] tracking-wider whitespace-nowrap text-ink-2',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function StagePill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-chip px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-ink-2 uppercase">
      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
      {children}
    </span>
  )
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="rounded-xl bg-danger/8 px-3.5 py-2.5 text-sm text-danger">
      {error instanceof Error ? error.message : String(error)}
    </p>
  )
}

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted" role="status">
      <span className="size-4 animate-spin rounded-full border-2 border-line border-t-accent" />
      {label}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line px-6 py-10 text-center">
      <p className="font-serif text-xl">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-2">{children}</div>}
    </div>
  )
}

export function SectionTitle({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="font-serif text-2xl">{title}</h2>
      {aside && <span className="font-mono text-xs text-muted">{aside}</span>}
    </div>
  )
}

/**
 * Hoja modal: se abre desde abajo en el celular y centrada en escritorio.
 * Usa <dialog> nativo (foco atrapado y Esc para cerrar).
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // showModal() enfoca el primer botón; preferimos el campo marcado
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-paper p-0 text-ink backdrop:bg-forest-2/50 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {open && (
        <div className="flex flex-col gap-5 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">{title}</h2>
            <RoundButton label="Cerrar" onClick={onClose} className="size-9">
              <IconClose />
            </RoundButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
