import { Image as ImageIcon } from 'lucide-react'

/** Neutral stand-in used where no product or category photo has been uploaded yet. */
export default function ImagePlaceholder({ label = 'Image coming soon', className = '' }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#E9EBEF] text-[#6B6F76] ${className}`}
    >
      <ImageIcon size={28} strokeWidth={1.5} aria-hidden="true" />
      <span className="text-[12px] font-medium">{label}</span>
    </div>
  )
}
