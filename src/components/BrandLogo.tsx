import { Link } from 'react-router-dom'

interface BrandLogoProps {
  /** "full" = wordmark for navbar/auth  "icon" = compact icon for sidebars */
  variant?: 'full' | 'icon'
  /** Extra Tailwind classes */
  className?: string
  linkTo?: string
}

const LOGO_PATH = '/images/dm-homefix-logo.png'
const ICON_PATH = '/images/dm-homefix-icon.png'

export default function BrandLogo({ variant = 'full', className = '', linkTo = '/' }: BrandLogoProps) {
  const isIcon = variant === 'icon'

  const img = (
    <img
      src={isIcon ? ICON_PATH : LOGO_PATH}
      alt="DM HomeFix"
      draggable={false}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        objectPosition: isIcon ? 'center' : 'left center',
      }}
    />
  )

  const wrapperStyle: React.CSSProperties = isIcon
    ? { width: 44, height: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }
    : { width: 160, height: 48, display: 'inline-flex', alignItems: 'center', flexShrink: 0 }

  return (
    <Link
      to={linkTo}
      aria-label="DM HomeFix home"
      className={`focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded ${className}`}
      style={wrapperStyle}
    >
      {img}
    </Link>
  )
}
