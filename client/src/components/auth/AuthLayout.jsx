import { Link } from 'react-router-dom';
import {
  BookOpen,
  LayoutTemplate,
  Lock,
  Pin,
  Sparkles,
} from 'lucide-react';
import heroWorkspaceImg from '@/assets/hero-workspace.jpg';

const HIGHLIGHTS = [
  {
    title: 'Create a notebook',
    desc: 'Keep lecture notes and assignments together across multiple pages.',
    icon: BookOpen,
    iconStyle: 'bg-[#8BD7D1]/15 text-[#8BD7D1]',
  },
  {
    title: 'Start with a template',
    desc: 'Give your next page a structure without starting from scratch.',
    icon: LayoutTemplate,
    iconStyle: 'bg-sky-400/15 text-sky-400',
  },
  {
    title: 'Pin important notes',
    desc: 'Keep the notebooks you use most within easy reach.',
    icon: Pin,
    iconStyle: 'bg-indigo-400/15 text-indigo-400',
  },
  {
    title: 'Get AI assistance',
    desc: 'Refine rough notes and turn key ideas into a clear summary.',
    icon: Sparkles,
    iconStyle: 'bg-emerald-400/15 text-emerald-400',
  },
];

export function AuthLayout({
  title,
  description,
  children,
  footer,
  badgeLabel = 'YOUR WORKSPACE',
}) {
  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-[#1b2328] text-[#CAEDDE] overflow-x-hidden">
      {/* Left Editorial Showcase (50% width on desktop) */}
      <section className="relative hidden lg:flex lg:w-1/2 flex-col justify-center overflow-hidden px-12 xl:px-16 py-12">
        <img
          src={heroWorkspaceImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1b2328] via-[#1b2328]/90 to-[#1b2328]/60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(133, 166, 177, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(133, 166, 177, 0.16) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-[#8BD7D1]/10 blur-3xl"
        />

        <div className="relative z-10 max-w-xl space-y-8">
          <Link
            to="/"
            className="inline-flex items-center gap-3 group"
            aria-label="NoteFlow"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#85A6B1]/30 bg-[#232f36] text-[#8BD7D1] shadow-sm group-hover:border-[#8BD7D1] transition-colors">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">NoteFlow</span>
          </Link>

          <div className="space-y-4">
            <h2 className="font-serif text-4xl xl:text-[52px] font-semibold tracking-tight text-white leading-[1.08]">
              A quiet place for{' '}
              <span className="italic text-[#8BD7D1] block">
                structured thinking.
              </span>
            </h2>
            <p className="text-sm xl:text-base text-[#85A6B1] leading-relaxed max-w-lg">
              NoteFlow is a workspace for taking notes, organizing what you learn,
              and developing your ideas.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5 pt-1">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[#85A6B1]/20 bg-[#202a30]/75 p-4 backdrop-blur-sm"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.iconStyle}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="text-[11px] leading-relaxed text-[#85A6B1]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Auth Panel (50% width on desktop, full width on mobile/tablet) */}
      <main className="relative flex w-full lg:w-1/2 shrink-0 flex-col justify-center border-l border-[#85A6B1]/20 bg-[#1e272d] px-6 py-8 sm:px-10 lg:px-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-[#8BD7D1]/5 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-[440px] rounded-2xl border border-[#85A6B1]/25 bg-[#222c33]/90 p-6 sm:p-8 shadow-xl backdrop-blur-sm space-y-6 animate-fade-in">
          {/* Mobile Brand Header */}
          <div className="flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#85A6B1]/30 bg-[#1b2328] text-[#8BD7D1]">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold text-white">NoteFlow</span>
            </Link>
          </div>

          {/* Workspace Badge & Editorial Heading */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#85A6B1]/25 bg-[#1b2328]/70 px-3 py-1">
              <Lock className="h-3 w-3 text-[#8BD7D1]" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#85A6B1]">
                {badgeLabel}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-[34px] font-semibold tracking-tight text-white leading-tight">
              {title}
            </h1>
            <p className="text-sm text-[#85A6B1] leading-relaxed">{description}</p>
          </div>

          {/* Form Content */}
          <div className="space-y-4">{children}</div>

          {/* Footer Link */}
          {footer && (
            <div className="border-t border-[#85A6B1]/20 pt-4 text-center text-sm text-[#85A6B1]">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
