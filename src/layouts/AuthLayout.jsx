import { LeafIcon } from '../components/icons.jsx';

/**
 * Auth shell: a faded forest photograph sits behind a dark green wash so the
 * glass form card stays legible. The card and the editorial column share one
 * calm, green-tinted palette.
 */
export default function AuthLayout({ children, title, subtitle, icon: Icon = LeafIcon }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary-950 p-4 sm:p-6">
      {/* Faded forest backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src="/forest.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover object-center opacity-55 saturate-[0.75] brightness-[0.85] animate-drift"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary-950/95 via-primary-950/70 to-primary-900/50" />
        <div className="absolute inset-0 bg-[radial-gradient(80rem_50rem_at_18%_-5%,rgba(61,107,65,0.32),transparent_58%)]" />
        <div className="absolute inset-0 grain opacity-60" />
      </div>

      <div className="relative grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1.05fr_minmax(0,420px)]">
        {/* Editorial column */}
        <div className="hidden animate-slide-up flex-col gap-7 text-primary-50 lg:flex">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-primary-50 shadow-glow backdrop-blur">
              <LeafIcon className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold uppercase tracking-[0.22em] text-primary-100/80">
              Tree Detection
            </span>
          </div>

          <div className="max-w-md">
            <h1 className="text-[2.6rem] font-medium leading-[1.08] text-white">
              A clearer view of the forest, tree by tree.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-100/75">
              Detect, review and compare tree cover across survey years — from a
              single aerial frame to a full dataset.
            </p>
          </div>

          <div className="mt-2 flex items-center gap-3 text-xs text-primary-100/60">
            <span className="h-px w-10 bg-primary-100/30" />
            Forestry survey workspace
          </div>
        </div>

        {/* Form side */}
        <div className="w-full animate-bounce-in">
          <div className="mb-5 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-primary-50 backdrop-blur">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold uppercase tracking-[0.2em] text-primary-100/90">
              Tree Detection
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/50 bg-white/95 shadow-[0_30px_60px_-30px_rgba(9,20,13,0.65)] backdrop-blur-xl">
            <div className="h-1 w-full bg-gradient-to-r from-primary-700 via-primary-500 to-accent-400" />
            <div className="p-7 sm:p-9">
              <div className="mb-7 animate-fade-in-down">
                <div className="mb-4 hidden h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100 lg:flex">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-2xl font-semibold text-neutral-900">{title}</h2>
                {subtitle && (
                  <p className="mt-1.5 text-sm text-neutral-500">{subtitle}</p>
                )}
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
