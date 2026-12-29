import { X } from 'lucide-react';
import { AppLogo } from './AppLogo';

export interface LogoZoomTarget {
  name: string;
  logoUrl?: string;
  logoGradient?: string;
  subtitle?: string;
  shape?: 'square' | 'circle';
}

export function LogoZoomModal({
  target,
  onClose,
}: {
  target: LogoZoomTarget | null;
  onClose: () => void;
}) {
  if (!target) return null;

  const isCircle = target.shape === 'circle';
  const radiusClass = isCircle ? 'rounded-full' : 'rounded-2xl';

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/75 flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${target.name} logo preview`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xs rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center text-center gap-4 shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close logo preview"
          className="absolute top-3 right-3 p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <X className="h-5 w-5" strokeWidth={2.2} />
        </button>

        <div className="pt-4">
          {target.logoUrl ? (
            <div className={`h-48 w-48 ${radiusClass} overflow-hidden border border-slate-200 bg-white shadow-sm`}>
              <img
                src={target.logoUrl}
                alt={`${target.name} enlarged logo`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover bg-white"
              />
            </div>
          ) : (
            <AppLogo
              name={target.name}
              logoGradient={target.logoGradient}
              size="xl"
              shape={isCircle ? 'circle' : 'square'}
              className={`!h-44 !w-44 !text-6xl ${isCircle ? '!rounded-full' : '!rounded-2xl'}`}
            />
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-[#0f172a]">{target.name}</h2>
          {target.subtitle && (
            <p className="font-sans text-xs font-medium text-slate-500 mt-0.5 tabular-nums">
              {target.subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
