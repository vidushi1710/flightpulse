import { useState } from "react";
import { PLANE_PATHS } from "../utils/plane";

// Fixed positions, so the sky looks the same on every render.
const STARS = Array.from({ length: 30 }, (_, index) => ({
  x: (index * 97 + 40) % 1200,
  y: (index * 53 + 20) % 250,
  r: 0.8 + (index % 3) * 0.5,
  delay: (index % 7) * 0.5
}));

const FLIGHTS = [
  { id: "arc-a", d: "M-40 280 C 260 40, 700 10, 1240 170", dur: "16s", begin: "0s" },
  { id: "arc-b", d: "M1240 300 C 900 120, 480 150, -40 60", dur: "22s", begin: "-9s" },
  { id: "arc-c", d: "M60 340 C 420 200, 800 270, 1240 50", dur: "19s", begin: "-4s" }
];

const PORTS = [
  { x: 510, y: 75 },
  { x: 668, y: 146 }
];

// A dark banner with drifting flight paths. It is decoration only,
// so it is hidden from screen readers and ignores the mouse.
export default function PageHero({ title, subtitle, chip }) {
  const [reduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  return (
    <header className="page-hero">
      <div className="page-hero-art" aria-hidden="true">
        <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" focusable="false">
          <defs>
            <radialGradient id="hero-glow" cx="82%" cy="25%" r="55%">
              <stop offset="0" stopColor="#D62839" stopOpacity="0.35" />
              <stop offset="1" stopColor="#D62839" stopOpacity="0" />
            </radialGradient>
            <pattern id="hero-grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M60 0H0V60" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            </pattern>
          </defs>

          <rect width="1200" height="320" fill="url(#hero-glow)" />
          <rect width="1200" height="320" fill="url(#hero-grid)" />

          {STARS.map((star, index) => (
            <circle
              key={index}
              className="star"
              cx={star.x}
              cy={star.y}
              r={star.r}
              style={{ animationDelay: `${star.delay}s` }}
            />
          ))}

          {FLIGHTS.map(flight => (
            <path key={flight.id} id={flight.id} className="arc" d={flight.d} />
          ))}

          {PORTS.map(port => (
            <g key={`${port.x}-${port.y}`}>
              <circle className="port-ring" cx={port.x} cy={port.y} r="7" />
              <circle className="port" cx={port.x} cy={port.y} r="4" />
            </g>
          ))}

          {!reduceMotion &&
            FLIGHTS.map(flight => (
              <g key={`${flight.id}-plane`}>
                <animateMotion
                  dur={flight.dur}
                  begin={flight.begin}
                  repeatCount="indefinite"
                  rotate="auto"
                >
                  <mpath href={`#${flight.id}`} />
                </animateMotion>
                <g className="hero-plane" transform="translate(-16 -16) scale(1.33)">
                  {PLANE_PATHS.map(path => (
                    <path key={path} d={path} />
                  ))}
                </g>
              </g>
            ))}
        </svg>
      </div>

      <div className="page-hero-inner">
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {chip && (
          <span className="hero-chip">
            <span className="hero-chip-dot" aria-hidden="true" />
            {chip}
          </span>
        )}
      </div>
    </header>
  );
}