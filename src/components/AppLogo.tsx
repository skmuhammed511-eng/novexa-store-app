import { useEffect, useState } from 'react';

interface AppLogoProps {
  name: string;
  logoUrl?: string;
  logoGradient?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'square' | 'circle';
  className?: string;
  onClick?: () => void;
}

const SIZE_CLASSES: Record<
  NonNullable<AppLogoProps['size']>,
  { dim: string; px: number; radius: string; text: string }
> = {
  xs: { dim: 'h-8 w-8', px: 32, radius: 'rounded-lg', text: 'text-xs' },
  sm: { dim: 'h-10 w-10', px: 40, radius: 'rounded-xl', text: 'text-sm' },
  md: { dim: 'h-14 w-14', px: 56, radius: 'rounded-2xl', text: 'text-lg' },
  lg: { dim: 'h-16 w-16', px: 64, radius: 'rounded-2xl', text: 'text-xl' },
  xl: { dim: 'h-20 w-20', px: 80, radius: 'rounded-[22px]', text: 'text-2xl' },
};

export function AppLogo({
  name,
  logoUrl,
  logoGradient = 'from-sky-600 to-indigo-700',
  size = 'md',
  shape = 'square',
  className = '',
  onClick,
}: AppLogoProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const { dim, px, radius, text } = SIZE_CLASSES[size];
  const shapeClass = shape === 'circle' ? 'rounded-full' : radius;
  const initial = (name.trim().slice(0, 1) || 'N').toUpperCase();

  const content =
    logoUrl && !imgError ? (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        width={px}
        height={px}
        loading="eager"
        decoding="sync"
        referrerPolicy="no-referrer"
        className="h-full w-full block object-cover"
        onError={() => setImgError(true)}
      />
    ) : (
      <span>{initial}</span>
    );

  const sharedClasses = `${dim} ${shapeClass} relative shrink-0 overflow-hidden flex items-center justify-center ${
    logoUrl && !imgError
      ? 'bg-slate-100 border border-slate-200'
      : `bg-gradient-to-br ${logoGradient} text-white font-bold ${text} border border-slate-200 select-none`
  } ${onClick ? 'cursor-zoom-in active:scale-95 transition-transform' : ''} ${className}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        aria-label={`Zoom ${name} logo`}
        className={sharedClasses}
        style={{ contain: 'layout size' }}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={sharedClasses} aria-label={`${name} icon`} style={{ contain: 'layout size' }}>
      {content}
    </div>
  );
}

/** Full-bleed Novexa Store brand logo without any outer border box — strictly locked in place. */
export function NovexBrandLogo({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const dim = size === 'md' ? 'h-12 w-12 rounded-[14px]' : 'h-9 w-9 rounded-[10px]';
  const px = size === 'md' ? 48 : 36;

  return (
    <span
      className={`${dim} relative inline-block shrink-0 overflow-hidden shadow-sm bg-slate-900 select-none`}
      style={{ contain: 'layout size' }}
    >
      <img
        src="/assets/aistudio/file_0000000067c89211b53e26bd34f00833_1378d7d6.png"
        alt="Novexa Store"
        width={px}
        height={px}
        loading="eager"
        decoding="sync"
        draggable={false}
        className="h-full w-full block object-cover"
      />
    </span>
  );
}
