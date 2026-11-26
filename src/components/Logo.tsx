/* eslint-disable @next/next/no-img-element */
type Props = { light?: boolean; className?: string; size?: number; showText?: boolean };

// Logo oficial de EASYGO (public/logo.png) + nombre
export default function Logo({ light = false, className = "", size = 44, showText = true }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${className}`} aria-label="EASYGO">
      <img
        src="/logo.png"
        alt=""
        width={size}
        height={size}
        className="rounded-full shadow-[0_4px_14px_-4px_rgba(2,31,103,0.45)]"
        style={{ width: size, height: size }}
      />
      {showText && (
        <span className="text-[1.45rem] font-extrabold tracking-tight">
          <span className={light ? "text-white" : "text-navy"}>EASY</span>
          <span className="text-teal-400">GO</span>
        </span>
      )}
    </span>
  );
}
