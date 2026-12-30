import { useState } from 'react'
import ImagePlaceholder from './ImagePlaceholder.jsx'

// Shows a local image; if it is missing or fails to load, shows a neutral tile instead of a broken icon.
export default function ImageWithFallback({ src, alt, label, imgClassName = '', loading = 'lazy', fit = true }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <ImagePlaceholder label={label} />
  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={imgClassName || (fit ? 'h-full w-full object-contain p-5' : 'h-full w-full object-cover')}
    />
  )
}
