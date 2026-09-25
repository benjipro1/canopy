import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export const IconBack = (p: IconProps) => (
  <Svg {...p}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
)
export const IconMore = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="5" r="1" fill="currentColor" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
    <circle cx="12" cy="19" r="1" fill="currentColor" />
  </Svg>
)
export const IconDrop = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5c3 3.6 5.5 6.8 5.5 10A5.5 5.5 0 0 1 6.5 13.5c0-3.2 2.5-6.4 5.5-10Z" />
  </Svg>
)
export const IconNote = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
  </Svg>
)
export const IconPulse = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 12h4l2-5 4 10 2-5h6" />
  </Svg>
)
export const IconFlask = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9.5 3.5h5M10 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6" />
    <path d="M7.5 14.5h9" />
  </Svg>
)
export const IconSprout = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 20v-8m0 0c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Zm0 2.5C12 11 9.5 9 6 9c0 3.5 2.5 5.5 6 5.5Z" />
  </Svg>
)
export const IconPlus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
export const IconClock = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
)
export const IconArrowUpRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 17 17 7M9 7h8v8" />
  </Svg>
)
export const IconArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14m-5-5 5 5-5 5" />
  </Svg>
)
export const IconClose = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
)
export const IconCamera = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
)
export const IconTrash = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 7h14M10 7V5h4v2m-7 0 .8 12h8.4L17 7" />
  </Svg>
)
/** Marca de Canopy: una copa de árbol estilizada (tomada del diseño original de la landing). */
export function CanopyMark({ size = 22, ...props }: IconProps & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" stroke="currentColor" aria-hidden="true" {...props}>
      <path d="M11 19 C 4 19, 1 13, 1 9 C 1 5, 4 3, 11 3 C 18 3, 21 5, 21 9 C 21 13, 18 19, 11 19 Z" strokeWidth="1.3" />
      <path d="M11 19 L 11 9" strokeWidth="1.3" />
      <path d="M11 12 L 6 9 M 11 12 L 16 9" strokeWidth="1" opacity="0.7" />
    </svg>
  )
}

export const IconAlert = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4 21 19.5H3Z" />
    <path d="M12 10v4.5M12 17.2v.3" />
  </Svg>
)
export const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
)
export const IconSend = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20.5 3.5 3.5 10.5l7 3 3 7Z" />
    <path d="m10.5 13.5 4-4" />
  </Svg>
)
