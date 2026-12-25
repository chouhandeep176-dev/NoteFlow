import { Link } from 'react-router-dom';
import {
  BookOpen,
  LayoutTemplate,
  Pin,
  Sparkles,
} from 'lucide-react';
import heroWorkspaceImg from '@/assets/hero-workspace.jpg';

const HIGHLIGHTS = [
  {
    title: 'Create a notebook',
    desc: 'Keep lecture notes and assignments together.',
    icon: BookOpen,
    iconStyle: 'bg-[#8BD7D1]/15 text-[#8BD7D1]',
  },
  {
    title: 'Start with a template',
    desc: 'Jumpstart your workflow with ready templates.',
    icon: LayoutTemplate,
    iconStyle: 'bg-sky-400/15 text-sky-400',
  },
  {
    title: 'Pin important notes',
    desc: 'Keep what matters always within reach.',
    icon: Pin,
    iconStyle: 'bg-indigo-400/15 text-indigo-400',
  },
  {
    title: 'Get AI assistance',
    desc: 'Turn ideas into clear summaries and insights.',
    icon: Sparkles,
    iconStyle: 'bg-emerald-400/15 text-emerald-400',
  },
];

export function AuthLayout({
  title,
  description,
  children,
  footer,
  badgeLabel = 'WELCOME BACK',
}) {
  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row overflow-x-hidden">
      {/* Left 50%: Deep Atmospheric Charcoal-Teal Editorial Showcase */}
      <section className="relative hidden lg:flex lg:w-1/2 flex-col justify-center overflow-hidden bg-[#19252b] px-12 xl:px-16 py-12 text-[#CAEDDE]">
        <img
          src={heroWorkspaceImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#162126] via-[#1b2a30]/90 to-[#243c42]/55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(139, 215, 209, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 215, 209, 0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative z-10 max-w-lg space-y-7">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8BD7D1]/35 bg-[#1e3137] text-[#8BD7D1] shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">NoteFlow</span>
          </Link>

          <div className="space-y-3.5">
            <h2 className="font-serif text-4xl xl:text-[50px] font-semibold tracking-tight text-white leading-[1.08]">
              A quiet place for{' '}
              <span className="italic underline decoration-[#8BD7D1]/80 decoration-2 underline-offset-4 text-[#8BD7D1] block">
                structured thinking.
              </span>
            </h2>
            <p className="text-sm xl:text-[15px] text-[#b4cdd3] leading-relaxed max-w-md">
              NoteFlow is a workspace for taking notes, organizing what you learn,
              and developing your ideas.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[#8BD7D1]/20 bg-[#1c2b31]/75 p-3.5 backdrop-blur-md"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconStyle}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="text-[11px] leading-snug text-[#9eb7be]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right 50%: Bright Mint-White Editorial Auth Panel */}
      <main className="relative flex w-full lg:w-1/2 shrink-0 flex-col justify-center overflow-hidden bg-gradient-to-br from-[#eff9f6] via-[#f6fcfa] to-[#dff3ec] px-6 py-10 sm:px-10 lg:px-14 text-[#2b343a]">
        {/* Subtle Grid & Soft Teal Corner Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(133, 166, 177, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(133, 166, 177, 0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#8BD7D1]/35 blur-3xl"
        />

        <div className="relative z-10 mx-auto w-full max-w-[400px] space-y-6 animate-fade-in">
          {/* Mobile Brand Header */}
          <div className="flex items-center justify-center lg:hidden">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#414A50] text-[#8BD7D1]">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold text-[#2b343a]">NoteFlow</span>
            </Link>
          </div>

          {/* Centered Eyebrow & Editorial Title */}
          <div className="space-y-2 text-center">
            <div className="flex items-center justify-center gap-3">
              <span className="h-[1px] w-8 bg-[#85A6B1]/45" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#2c7a75]">
                {badgeLabel}
              </span>
              <span className="h-[1px] w-8 bg-[#85A6B1]/45" />
            </div>

            <h1 className="font-serif text-3xl sm:text-[36px] font-semibold tracking-tight text-[#232c31] leading-tight">
              {title}
            </h1>
            <p className="text-sm text-[#5c6f7a]">{description}</p>
          </div>

          {/* Form Content */}
          <div className="space-y-4">{children}</div>

          {/* Footer Link */}
          {footer && (
            <div className="space-y-3 pt-1 text-center text-sm text-[#5c6f7a]">
              <div className="flex items-center gap-3">
                <span className="h-[1px] flex-1 bg-[#85A6B1]/30" />
                <span className="text-xs text-[#85A6B1]">or</span>
                <span className="h-[1px] flex-1 bg-[#85A6B1]/30" />
              </div>
              <div>{footer}</div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
