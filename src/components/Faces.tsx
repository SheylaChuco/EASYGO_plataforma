// Las 5 caritas de calificación de EASYGO (de muy mal a muy bien)

export const FACE_COLORS = ["#EF4444", "#F97316", "#FACC15", "#84CC16", "#22C55E"] as const;
export const FACE_LABELS = ["Muy mal", "Mal", "Regular", "Bien", "Muy bien"] as const;

const MOUTHS = [
  "M-8 9 Q0 1 8 9", // muy mal
  "M-8 8 Q0 3 8 8", // mal
  "M-7 6 L7 6", // regular
  "M-8 3 Q0 9 8 3", // bien
  "M-9 2 Q0 13 9 2", // muy bien
];

type Props = { index: number; size?: number; className?: string };

export default function Face({ index, size = 48, className }: Props) {
  const color = FACE_COLORS[index];
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`fg${index}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={color} />
        </radialGradient>
      </defs>
      <circle r="18" fill={`url(#fg${index})`} />
      <circle cx="-6" cy="-4" r="2.2" fill="#1f2937" />
      <circle cx="6" cy="-4" r="2.2" fill="#1f2937" />
      {index === 0 && (
        <>
          <path d="M-10 -9 L-3 -7" stroke="#1f2937" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M10 -9 L3 -7" stroke="#1f2937" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      <path d={MOUTHS[index]} fill="none" stroke="#1f2937" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
