import { useState } from 'react';

interface BookCoverProps {
  title: string;
  author: string;
  coverUrl?: string;
  edition?: string;
  categoryName?: string;
  className?: string;
}

const CLOTH_PALETTES = [
  { bg: 'bg-[#1C4532]', text: 'text-[#F5EFE6]', rule: 'border-[#D4B483]/45' },
  { bg: 'bg-[#332E2B]', text: 'text-[#F6F2EA]', rule: 'border-[#DFD8CC]/35' },
  { bg: 'bg-[#5B2320]', text: 'text-[#FAF5EE]', rule: 'border-[#E2C290]/40' },
  { bg: 'bg-[#22323D]', text: 'text-[#F5F3EE]', rule: 'border-[#D6B87C]/35' },
];

export function BookCover({
  title,
  author,
  coverUrl,
  edition,
  categoryName,
  className = '',
}: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasValidImg = Boolean(coverUrl && coverUrl.trim() && !imgFailed);
  const paletteIndex =
    title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
    CLOTH_PALETTES.length;
  const palette = CLOTH_PALETTES[paletteIndex];

  if (hasValidImg) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden bg-[#EDE7DC] ${className}`}
      >
        <img
          src={coverUrl}
          alt={`${title} by ${author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden ${palette.bg} ${palette.text} p-5 flex flex-col justify-between select-none ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-3 w-px bg-white/15"
      />
      <div className={`pl-3 border-t ${palette.rule} pt-3 flex flex-col gap-2`}>
        <span className="text-[10px] tracking-[0.14em] uppercase opacity-75 truncate">
          {categoryName || 'Inventory Edition'}
        </span>
        <h4 className="font-display text-lg leading-snug line-clamp-4 text-balance">
          {title}
        </h4>
      </div>

      <div className={`pl-3 border-b ${palette.rule} pb-3 flex flex-col gap-0.5`}>
        <p className="text-xs opacity-90 truncate">{author}</p>
        {edition && (
          <p className="text-[11px] opacity-65 truncate">{edition}</p>
        )}
      </div>
    </div>
  );
}
