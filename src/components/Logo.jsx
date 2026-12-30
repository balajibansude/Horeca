import { Link } from 'react-router-dom'

export default function Logo({ className = '' }) {
  return (
    <Link
      to="/"
      aria-label="HORECA Enterprises home"
      className={`flex flex-col leading-none text-brand-red ${className}`}
    >
      <span className="inline-block origin-left scale-x-[1.2] text-[42px] font-black tracking-[-0.02em] max-xl:scale-x-100 max-xl:text-[26px]">
        HORECA
      </span>
      <span className="mt-[2px] inline-block origin-left scale-x-[1.23] text-[22px] font-extrabold tracking-[0.1em] max-xl:scale-x-100 max-xl:text-[11px] max-xl:tracking-[0.12em]">
        ENTERPRISES
      </span>
    </Link>
  )
}
