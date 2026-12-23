/*
 * The driver waiting beside his cab, looking for a ride.
 *
 * Drawn rather than photographed: a vector scene carries no licence, weighs a couple of
 * kilobytes, stays sharp on every screen, and is built from the same teal and lime the rest
 * of the site uses - a stock photo would be none of those things. It is inline SVG, not a
 * file in /public, so it ships with the markup and needs no second request.
 *
 * Decorative detail is aria-hidden; the scene as a whole carries one label from the
 * catalogues, so a screen reader hears what it shows and nothing else.
 *
 * It animates: the route searches, the pin waits, the cab idles and the phone is awake. The
 * keyframes live in globals.css behind prefers-reduced-motion, so a visitor who has asked
 * their system for less movement gets the same scene holding still - the drawing has to read
 * as a driver waiting on a job whether or not a single frame plays.
 */
export default function DriverWaitingIllustration({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox="0 0 640 424" role="img" aria-label={label} className={className} preserveAspectRatio="xMidYMid meet">
      {/* Panel and the two soft lights behind the scene. */}
      <rect width="640" height="424" rx="28" fill="#01353c" />
      <circle cx="548" cy="86" r="150" fill="#93e85e" opacity="0.12" />
      <circle cx="78" cy="398" r="168" fill="#66c62f" opacity="0.1" />

      <g aria-hidden="true">
        {/* The road, with the dashes running off both edges so it reads as a through road. */}
        <rect x="32" y="358" width="576" height="18" rx="9" fill="#012328" />
        {[56, 140, 224, 308, 392, 476, 548].map((x) => (
          <rect key={x} x={x} y="365" width="42" height="5" rx="2.5" fill="#93e85e" opacity="0.5" />
        ))}

        {/* The cab, side on. */}
        <g className="gw-cab">
          <path d="M348 254c6-30 18-52 28-52h96c12 0 26 22 32 52z" fill="#eaf0f0" />
          <path d="M362 248c5-22 13-38 20-38h34v38z" fill="#01353c" opacity="0.85" />
          <path d="M430 210h32c8 0 18 16 23 38h-55z" fill="#01353c" opacity="0.85" />
          <rect x="398" y="178" width="62" height="22" rx="7" fill="#93e85e" />
          <rect x="300" y="250" width="252" height="74" rx="20" fill="#f6f9f9" />
          <rect x="300" y="286" width="252" height="10" fill="#d6e0e1" opacity="0.7" />
          <rect x="534" y="268" width="20" height="16" rx="7" fill="#abec83" />
          <rect x="298" y="270" width="14" height="14" rx="6" fill="#aec0c2" />
          <circle cx="352" cy="330" r="30" fill="#012328" />
          <circle cx="352" cy="330" r="12" fill="#81999c" />
          <circle cx="502" cy="330" r="30" fill="#012328" />
          <circle cx="502" cy="330" r="12" fill="#81999c" />
        </g>

        {/* The driver: stood by the bonnet, phone up, waiting on a job. */}
        <g>
          <rect x="158" y="310" width="13" height="52" rx="6.5" fill="#39646a" />
          <rect x="178" y="310" width="13" height="52" rx="6.5" fill="#1f555c" />
          <rect x="148" y="252" width="44" height="66" rx="18" fill="#93e85e" />
          <rect x="140" y="258" width="13" height="44" rx="6.5" fill="#66c62f" />
          {/* The raised arm and the phone it is holding. */}
          <rect x="186" y="238" width="13" height="40" rx="6.5" fill="#66c62f" transform="rotate(24 192 258)" />
          <rect x="196" y="216" width="22" height="34" rx="5" fill="#eaf0f0" transform="rotate(24 207 233)" />
          <rect x="200" y="222" width="14" height="22" rx="2" fill="#93e85e" transform="rotate(24 207 233)" className="gw-screen" />
          <circle cx="170" cy="228" r="23" fill="#f6f9f9" />
          <path d="M147 224a23 23 0 0 1 46 0z" fill="#01353c" opacity="0.9" />
        </g>

        {/* What he is doing: a search, and a route still looking for its second end. */}
        <g>
          <rect x="58" y="56" width="252" height="112" rx="20" fill="#f6f9f9" />
          <circle cx="104" cy="100" r="15" fill="none" stroke="#01353c" strokeWidth="5.5" />
          <path d="M115 111l14 14" stroke="#01353c" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="144" y="86" width="140" height="11" rx="5.5" fill="#aec0c2" />
          <rect x="144" y="106" width="96" height="11" rx="5.5" fill="#d6e0e1" />
          <rect x="84" y="134" width="104" height="22" rx="11" fill="#93e85e" className="gw-scan" />
          <rect x="198" y="134" width="64" height="22" rx="11" fill="#eaf0f0" />
        </g>

        <path
          d="M312 118q74-52 140-6"
          fill="none"
          stroke="#66c62f"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="2 14"
          className="gw-route"
        />
        <g className="gw-pin">
          <path d="M470 92c-11 0-20 9-20 20 0 14 20 33 20 33s20-19 20-33c0-11-9-20-20-20z" fill="#93e85e" />
          <circle cx="470" cy="111" r="7" fill="#01353c" />
        </g>
      </g>
    </svg>
  );
}
