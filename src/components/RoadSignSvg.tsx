import type { RoadSignSpec } from '../utils/diagnostics';

interface RoadSignSvgProps {
  sign: RoadSignSpec;
  size?: number;
  warningBg?: 'white' | 'yellow';
}

export function RoadSignSvg({ sign, size = 280, warningBg = 'white' }: RoadSignSvgProps) {
  const triangleFill = warningBg === 'yellow' ? '#FACC15' : '#FFFFFF';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      role="img"
      aria-label={sign.label}
      className="select-none drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
    >
      {sign.shape === 'octagon' && (
        <g>
          <polygon
            points="98,20 222,20 300,98 300,222 222,300 98,300 20,222 20,98"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="12"
          />
          <text
            x="160"
            y="182"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="74"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
            letterSpacing="3"
          >
            STOP
          </text>
        </g>
      )}

      {sign.shape === 'circle_proib' && (
        <g>
          <circle cx="160" cy="160" r="136" fill="#DC2626" stroke="#FFFFFF" strokeWidth="10" />
          <rect x="64" y="138" width="192" height="44" rx="6" fill="#FFFFFF" />
        </g>
      )}

      {sign.shape === 'triangle_perigo' && (
        <g>
          <polygon
            points="160,26 296,274 24,274"
            fill={triangleFill}
            stroke="#DC2626"
            strokeWidth="22"
            strokeLinejoin="round"
          />
          <rect x="148" y="106" width="24" height="92" rx="8" fill="#0F172A" />
          <circle cx="160" cy="230" r="14" fill="#0F172A" />
        </g>
      )}

      {sign.shape === 'red_light' && (
        <g>
          <rect x="96" y="20" width="128" height="280" rx="28" fill="#1E293B" stroke="#94A3B8" strokeWidth="6" />
          <circle cx="160" cy="82" r="36" fill="#EF4444" stroke="#FCA5A5" strokeWidth="4" />
          <circle cx="160" cy="160" r="32" fill="#334155" />
          <circle cx="160" cy="238" r="32" fill="#334155" />
        </g>
      )}

      {sign.shape === 'circle_blue' && (
        <g>
          <circle cx="160" cy="160" r="136" fill="#2563EB" stroke="#FFFFFF" strokeWidth="10" />
          <path
            d="M160 74 L160 238 M160 74 L108 128 M160 74 L212 128"
            stroke="#FFFFFF"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      )}

      {sign.shape === 'square_info' && (
        <g>
          <rect x="28" y="28" width="264" height="264" rx="22" fill="#2563EB" stroke="#FFFFFF" strokeWidth="10" />
          {sign.id === 'passadeira' ? (
            <g>
              <polygon points="160,64 252,232 68,232" fill="#FFFFFF" />
              <rect x="108" y="204" width="18" height="20" fill="#0F172A" />
              <rect x="136" y="204" width="18" height="20" fill="#0F172A" />
              <rect x="164" y="204" width="18" height="20" fill="#0F172A" />
              <rect x="192" y="204" width="18" height="20" fill="#0F172A" />
              <circle cx="160" cy="116" r="12" fill="#0F172A" />
              <path d="M160 132 L160 172 M160 144 L138 164 M160 144 L182 164 M160 172 L144 198 M160 172 L176 198" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
            </g>
          ) : (
            <text
              x="160"
              y="214"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="168"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              P
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
