"use client";

export default function LoadingIndicator({ size = 96 }: { size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="Chargement"
      >
        <defs>
          <linearGradient id="msGradient" x1="0%" x2="100%">
            <stop offset="0%" stopColor="#005A9C" />
            <stop offset="100%" stopColor="#0B6E4F" />
          </linearGradient>
        </defs>
        {/* full faint circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#e6eef5"
          strokeWidth={stroke}
          fill="none"
        />
        {/* animated arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#msGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circ}`}
          strokeDashoffset={circ * 0.75}
          style={{
            transformOrigin: "50% 50%",
            animation: "ms-rotate 1.2s linear infinite, ms-dash 1.2s ease-in-out infinite",
          }}
        />
      </svg>
      {/* ligne en dessous inspirée du logo */}
      <div
        style={{
          height: 6,
          width: 64,
          borderRadius: 6,
          background: "linear-gradient(90deg,#005A9C,#0B6E4F)",
          animation: "ms-pulse 1.6s ease-in-out infinite",
        }}
      />
      <style jsx>{`
        @keyframes ms-rotate {
          100% { transform: rotate(360deg); }
        }
        @keyframes ms-dash {
          0% { stroke-dashoffset: ${circ}; }
          50% { stroke-dashoffset: ${circ * 0.35}; }
          100% { stroke-dashoffset: ${circ}; }
        }
        @keyframes ms-pulse {
          0%,100% { opacity: 0.7; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
}
