// One layout for every verification step: a single centred card (title, content, actions)
// with short tips underneath. It never grows wider than the page, on phones or desktops.
import { CheckCircle2 } from 'lucide-react';

export function StepError({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-[12px] text-red-400">{children}</p>;
}

export default function StepShell({ title, subtitle, children, actions, tips, tipsTitle = 'Before you continue' }) {
  return (
    <div className="w-full max-w-[640px] mx-auto min-w-0">
      <section className="rounded-[24px] bg-[var(--card)] border border-white/[.07] p-5 sm:p-7 min-w-0">
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-zinc-100">{title}</h2>
        {subtitle && <p className="text-[13px] text-neutral-400 mt-1">{subtitle}</p>}
        <div className="mt-5 space-y-4 min-w-0">{children}</div>
        {actions && <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 [&>*]:flex-1">{actions}</div>}
      </section>
      {tips?.length > 0 && (
        <section className="mt-4 rounded-[20px] border border-white/[.07] bg-white/[.02] p-4 sm:p-5">
          <p className="text-[12px] font-semibold text-zinc-100 mb-2.5">{tipsTitle}</p>
          <ul className="space-y-2">
            {tips.map((t) => (
              <li key={t} className="flex gap-2 text-[12px] text-neutral-400 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-px" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
