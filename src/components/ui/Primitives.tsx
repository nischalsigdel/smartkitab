import React from 'react';

export function SmartKitabMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 5.5C4 4.67157 4.67157 4 5.5 4H11.5V19.5H5.5C4.67157 19.5 4 18.8284 4 18V5.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12.5 4H18.5C19.3284 4 20 4.67157 20 5.5V18C20 18.8284 19.3284 19.5 18.5 19.5H12.5V4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M15.5 4V10L17 8.8L18.5 10V4" fill="currentColor" />
    </svg>
  );
}

export function EditorialButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[#1C4532] text-white hover:bg-[#143325]',
    secondary:
      'bg-white text-[#191815] border border-[#DFD8CC] hover:bg-[#F2EDE4]',
    ghost: 'text-[#524E48] hover:text-[#191815] hover:bg-[#F2EDE4]',
    danger: 'text-[#7C2D28] border border-[#7C2D28]/30 hover:bg-[#7C2D28]/5',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-xs sm:text-sm',
    lg: 'px-6 py-3 text-sm',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function FieldLabel({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#191815]">{label}</span>
        {hint && <span className="text-[11px] text-[#7A746B]">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export const inputClassName =
  'w-full px-3 py-2 text-sm bg-white border border-[#DFD8CC] rounded-sm text-[#191815] placeholder:text-[#7A746B] focus:outline-none focus:border-[#1C4532]';

export function StatusText({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'text-[#524E48]',
    positive: 'text-[#1C4532]',
    warning: 'text-[#9A5B13]',
    danger: 'text-[#7C2D28]',
  };
  return (
    <span className={`text-xs font-semibold ${tones[tone]}`}>{children}</span>
  );
}
