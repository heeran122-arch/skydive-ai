type VexaMarkProps = { size?: number };

export default function VexaMark({ size = 22 }: VexaMarkProps) {
  return (
    <svg className="vexa-mark" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M7 9L24 38L41 9" stroke="url(#vexa-gradient)" strokeWidth="6" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M16 9L24 23L32 9" stroke="white" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M17 30L24 40L31 30" stroke="#60A5FA" strokeWidth="3" strokeLinecap="square" />
      <defs><linearGradient id="vexa-gradient" x1="7" y1="9" x2="41" y2="38" gradientUnits="userSpaceOnUse"><stop stopColor="#A855F7"/><stop offset="1" stopColor="#2563EB"/></linearGradient></defs>
    </svg>
  );
}
