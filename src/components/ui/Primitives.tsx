import React from 'react';
import { HelpCircle } from 'lucide-react';

export type ButtonVariant = 'primary' | 'mint' | 'lavender' | 'secondary' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const sizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs gap-1.5' : 'px-4 py-2.5 text-xs gap-2';

  const variantClass: Record<ButtonVariant, string> = {
    primary:
      'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-transparent shadow-[0_2px_8px_-2px_rgba(29,78,216,0.35)]',
    mint:
      'bg-[#0F766E] hover:bg-[#115E59] text-white border border-transparent shadow-[0_2px_8px_-2px_rgba(15,118,110,0.35)]',
    lavender:
      'bg-[#5B46B8] hover:bg-[#4C39A3] text-white border border-transparent shadow-[0_2px_8px_-2px_rgba(91,70,184,0.30)]',
    secondary:
      'bg-white hover:bg-[#F8FAFC] text-[#344054] border border-[#E8EDF3] shadow-[0_1px_2px_rgba(52,64,84,0.04)]',
    ghost:
      'bg-transparent hover:bg-[#E8F2FF]/70 text-[#344054] border border-transparent',
  };

  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1D4ED8] ${sizeClass} ${variantClass[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  accent?: 'sky' | 'mint' | 'lavender';
  action?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, accent = 'sky', action }: SectionHeaderProps) {
  const accentLabel: Record<'sky' | 'mint' | 'lavender', string> = {
    sky: 'bg-[#E8F2FF] text-[#1D4ED8] border-[#C9DEFC]',
    mint: 'bg-[#E7F6EF] text-[#0F766E] border-[#BEE5D2]',
    lavender: 'bg-[#F0ECFF] text-[#5B46B8] border-[#D8CFFC]',
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2.5 h-2.5 rounded-full border shrink-0 ${accentLabel[accent]}`}
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-bold tracking-tight text-[#1E293B]">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-0.5 ml-5 text-xs text-[#748196] leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  helper?: string;
  tone?: 'neutral' | 'mint' | 'sky' | 'dispute';
  testId?: string;
}

export function KpiCard({ label, value, helper, tone = 'neutral', testId }: KpiCardProps) {
  const toneStyles: Record<NonNullable<KpiCardProps['tone']>, string> = {
    neutral: 'bg-white border-[#E8EDF3]',
    mint: 'bg-gradient-to-br from-[#E7F6EF] to-white border-[#BEE5D2]',
    sky: 'bg-gradient-to-br from-[#E8F2FF] to-white border-[#C9DEFC]',
    dispute: 'bg-white border-[#F3D3D8]',
  };

  const valueColor: Record<NonNullable<KpiCardProps['tone']>, string> = {
    neutral: 'text-[#1E293B]',
    mint: 'text-[#0F766E]',
    sky: 'text-[#1D4ED8]',
    dispute: 'text-[#BE123C]',
  };

  return (
    <div
      className={`rounded-2xl border p-4 shadow-[0_2px_10px_-6px_rgba(52,64,84,0.08)] ${toneStyles[tone]}`}
    >
      <p className="text-xs font-medium text-[#748196]">{label}</p>
      <p
        data-testid={testId}
        className={`mt-1.5 font-mono tabular-nums text-xl sm:text-[22px] font-semibold tracking-tight ${valueColor[tone]}`}
      >
        {value}
      </p>
      {helper && <p className="mt-1 text-[11px] text-[#748196] truncate">{helper}</p>}
    </div>
  );
}

interface InfoTooltipProps {
  text: string;
  label?: string;
}

export function InfoTooltip({ text, label = 'More information' }: InfoTooltipProps) {
  return (
    <span className="group relative inline-flex items-center">
      <button
        type="button"
        aria-label={label}
        className="text-[#748196] hover:text-[#344054] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-full cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 rounded-xl bg-white border border-[#E8EDF3] px-3 py-2 text-[11px] leading-relaxed text-[#344054] shadow-lg z-40"
      >
        {text}
      </span>
    </span>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  tone?: 'sky' | 'mint' | 'lavender';
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  tone = 'sky',
  action,
}: EmptyStateProps) {
  const iconTone =
    tone === 'mint'
      ? 'cl-icon-3d-mint text-[#0F766E]'
      : tone === 'lavender'
        ? 'cl-icon-3d-lav text-[#5B46B8]'
        : 'cl-icon-3d-sky text-[#1D4ED8]';

  return (
    <div className="cl-surface rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto">
      <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${iconTone}`}>
        {icon}
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-[#1E293B]">{title}</h3>
      <p className="mt-1.5 text-xs text-[#748196] leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
