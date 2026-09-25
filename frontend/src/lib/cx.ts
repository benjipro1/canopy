/** Une clases CSS ignorando las condiciones falsas. */
export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')
