// Bolu, the Lecture Loop mascot: a lavender baby elephant. Big ears = listening,
// and an elephant never forgets a lecture. One SVG, five poses.

export type BoluPose = "wave" | "listen" | "think" | "cheer" | "oops";

const BODY = "#A497FF";
const HEAD = "#B9AEFF";
const EAR = "#8D7EF7";
const EAR_IN = "#FFC2D6";
const INK = "#231C3D";

const LABEL: Record<BoluPose, string> = {
  wave: "Bolu waving hello",
  listen: "Bolu listening with ears wide open",
  think: "Bolu thinking",
  cheer: "Bolu cheering",
  oops: "Bolu looking worried",
};

export default function Bolu({ pose = "wave", size = 120, className, decorative }: { pose?: BoluPose; size?: number; className?: string; decorative?: boolean }) {
  const is = (...p: BoluPose[]) => p.includes(pose);
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : LABEL[pose]}
    >
      <ellipse cx="100" cy="188" rx="54" ry="8" fill={INK} opacity="0.08" />
      {is("listen") && (
        <g fill="none" stroke="#FFB020" strokeWidth="5" strokeLinecap="round">
          <path d="M20 70 q-12 22 0 44" />
          <path d="M8 60 q-16 32 0 64" opacity="0.55" />
          <path d="M180 70 q12 22 0 44" />
          <path d="M192 60 q16 32 0 64" opacity="0.55" />
        </g>
      )}
      {is("listen") ? (
        <g>
          <path d="M64 58 C18 38 0 88 14 124 C26 150 60 146 72 124 Z" fill={EAR} />
          <path d="M61 70 C30 58 18 94 27 117 C35 134 56 131 64 117 Z" fill={EAR_IN} />
          <path d="M136 58 C182 38 200 88 186 124 C174 150 140 146 128 124 Z" fill={EAR} />
          <path d="M139 70 C170 58 182 94 173 117 C165 134 144 131 136 117 Z" fill={EAR_IN} />
        </g>
      ) : (
        <g>
          <path d="M62 60 C24 50 12 92 24 120 C34 142 60 140 72 122 Z" fill={EAR} />
          <path d="M60 72 C35 66 28 95 36 113 C43 127 57 125 64 115 Z" fill={EAR_IN} />
          <path d="M138 60 C176 50 188 92 176 120 C166 142 140 140 128 122 Z" fill={EAR} />
          <path d="M140 72 C165 66 172 95 164 113 C157 127 143 125 136 115 Z" fill={EAR_IN} />
        </g>
      )}
      <ellipse cx="100" cy="148" rx="44" ry="36" fill={BODY} />
      <ellipse cx="100" cy="157" rx="26" ry="19" fill="#C9C0FF" />
      <ellipse cx="78" cy="178" rx="15" ry="9" fill={BODY} />
      <ellipse cx="122" cy="178" rx="15" ry="9" fill={BODY} />
      <g fill="#fff" opacity="0.85">
        <circle cx="71" cy="180" r="2.2" />
        <circle cx="77" cy="182" r="2.2" />
        <circle cx="123" cy="182" r="2.2" />
        <circle cx="129" cy="180" r="2.2" />
      </g>
      {is("listen", "think", "oops") && (
        <g fill={BODY}>
          <ellipse cx="60" cy="148" rx="10" ry="16" transform="rotate(20 60 148)" />
          <ellipse cx="140" cy="148" rx="10" ry="16" transform="rotate(-20 140 148)" />
        </g>
      )}
      {is("wave") && (
        <g>
          <ellipse cx="60" cy="148" rx="10" ry="16" fill={BODY} transform="rotate(20 60 148)" />
          <ellipse cx="150" cy="122" rx="10" ry="17" fill={BODY} transform="rotate(-40 150 122)" />
          <path d="M168 104 q8 5 5 15" fill="none" stroke="#FFB020" strokeWidth="4" strokeLinecap="round" />
          <path d="M176 96 q11 8 7 22" fill="none" stroke="#FFB020" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        </g>
      )}
      {is("cheer") && (
        <g fill={BODY}>
          <ellipse cx="50" cy="122" rx="10" ry="17" transform="rotate(40 50 122)" />
          <ellipse cx="150" cy="122" rx="10" ry="17" transform="rotate(-40 150 122)" />
        </g>
      )}
      <ellipse cx="100" cy="92" rx="48" ry="44" fill={HEAD} />
      <ellipse cx="84" cy="62" rx="18" ry="8" fill="#fff" opacity="0.3" />
      <g transform="rotate(-32 152 54)">
        <rect x="138" y="50" width="30" height="8" rx="2" fill="#FFB020" />
        <rect x="132" y="50" width="7" height="8" rx="2" fill="#FF8FA3" />
        <path d="M168 50 L178 54 L168 58 Z" fill="#F5D7A1" />
        <path d="M175 52.8 L178 54 L175 55.2 Z" fill={INK} />
      </g>
      {!is("cheer") && (
        <g fill="#fff">
          <ellipse cx="82" cy="90" rx="11" ry="13" />
          <ellipse cx="118" cy="90" rx="11" ry="13" />
        </g>
      )}
      {is("wave") && <Pupils lx={84} ly={92} r={7} />}
      {is("listen") && <Pupils lx={82} ly={87} r={7.5} />}
      {is("think") && <Pupils lx={78} ly={86} r={7} />}
      {is("oops") && (
        <g>
          <Pupils lx={82} ly={95} r={6} />
          <path d="M70 74 L90 79 M130 74 L110 79" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {is("cheer") && (
        <path d="M71 93 Q82 80 93 93 M107 93 Q118 80 129 93" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      )}
      <ellipse cx="67" cy="110" rx="7" ry="4.5" fill="#FF9DBB" opacity="0.75" />
      <ellipse cx="133" cy="110" rx="7" ry="4.5" fill="#FF9DBB" opacity="0.75" />
      {is("wave", "think") && <path d="M83 119 Q88 125 93 120" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />}
      {is("listen") && <ellipse cx="88" cy="121" rx="3.6" ry="4.4" fill="#7A2E4A" />}
      {is("cheer") && (
        <g>
          <path d="M80 116 Q88 132 96 116 Z" fill="#7A2E4A" />
          <path d="M84 123 Q88 127 92 123" fill="#FF8FA3" />
        </g>
      )}
      {is("oops") && <path d="M80 122 q3 -3 5 0 q3 3 5 0 q3 -3 5 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />}
      {is("wave", "listen", "think") && (
        <g>
          <path d="M100 100 C99 118 100 128 108 134 C114 138 121 135 121 129" fill="none" stroke={HEAD} strokeWidth="15" strokeLinecap="round" />
          <path d="M95 114 h10 M96 121 h10" stroke={BODY} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {is("cheer") && (
        <g>
          <path d="M102 102 C114 104 130 96 136 80 C140 70 134 62 127 66" fill="none" stroke={HEAD} strokeWidth="15" strokeLinecap="round" />
          <path d="M118 96 l4 8" stroke={BODY} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {is("oops") && (
        <g>
          <path d="M100 100 C100 118 99 132 97 142" fill="none" stroke={HEAD} strokeWidth="15" strokeLinecap="round" />
          <path d="M94 116 h11" stroke={BODY} strokeWidth="2" strokeLinecap="round" />
          <path d="M56 50 q-7 11 0 15 q7 -4 0 -15 Z" fill="#7CCBFF" />
        </g>
      )}
      {is("think") && (
        <g fill="#D4CCFF">
          <circle cx="150" cy="38" r="4" />
          <circle cx="162" cy="24" r="5.5" />
          <circle cx="178" cy="10" r="7" />
        </g>
      )}
      {is("cheer") && (
        <g>
          <rect x="24" y="30" width="9" height="5" rx="2" fill="#FFB020" transform="rotate(-25 28 32)" />
          <rect x="166" y="22" width="9" height="5" rx="2" fill="#1DB87A" transform="rotate(30 170 24)" />
          <circle cx="44" cy="12" r="4" fill="#FF8FA3" />
          <circle cx="150" cy="8" r="3.5" fill="#1A8FDB" />
          <rect x="182" y="52" width="8" height="5" rx="2" fill="#FF8FA3" transform="rotate(-20 186 54)" />
          <rect x="8" y="64" width="8" height="5" rx="2" fill="#1A8FDB" transform="rotate(40 12 66)" />
        </g>
      )}
    </svg>
  );
}

function Pupils({ lx, ly, r }: { lx: number; ly: number; r: number }) {
  const rx = lx + 36;
  return (
    <g>
      <circle cx={lx} cy={ly} r={r} fill={INK} />
      <circle cx={rx} cy={ly} r={r} fill={INK} />
      <circle cx={lx + r * 0.36} cy={ly - r * 0.43} r={r * 0.34} fill="#fff" />
      <circle cx={rx + r * 0.36} cy={ly - r * 0.43} r={r * 0.34} fill="#fff" />
    </g>
  );
}
