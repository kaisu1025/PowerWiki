const capabilities = [
  { label: 'IDENTITY', x: 59 },
  { label: 'MODELS', x: 166 },
  { label: 'TOOLS', x: 273 },
];

export function PlatformIllustration() {
  return (
    <svg
      viewBox="0 40 720 540"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-labelledby="powerxi-scene-title powerxi-scene-description"
      className="h-auto w-full text-fd-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title id="powerxi-scene-title">PowerXI 复古显示器插画</title>
      <desc id="powerxi-scene-description">一台展示身份、模型和工具能力的复古显示器，背景是网点山丘和缓缓落下的暖色夕阳。</desc>
      <defs>
        <pattern id="powerxi-scene-dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="currentColor" stroke="none" />
        </pattern>
        <pattern id="powerxi-scene-fine-dots" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="1" height="1" fill="currentColor" stroke="none" />
        </pattern>
        <linearGradient id="powerxi-scene-sunset" x1="613" y1="330" x2="613" y2="490" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f5be76" />
          <stop offset="0.5" stopColor="#e9905e" />
          <stop offset="1" stopColor="#cd665b" />
        </linearGradient>
        <pattern id="powerxi-scene-screen-lines" width="4" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1H4" className="stroke-fd-background" strokeWidth="0.4" opacity="0.1" />
        </pattern>
        <clipPath id="powerxi-scene-sun">
          <circle cx="613" cy="410" r="80" />
        </clipPath>
      </defs>

      {/* Layer the hills over the low sun to form the sunset horizon. */}
      <g>
        <circle cx="613" cy="410" r="80" fill="url(#powerxi-scene-sunset)" stroke="none" />
        <g clipPath="url(#powerxi-scene-sun)">
          <path d="M533 407H693" className="stroke-fd-background" strokeWidth="2" />
          <path d="M533 419H693" className="stroke-fd-background" strokeWidth="3" />
          <path d="M533 432H693" className="stroke-fd-background" strokeWidth="4" />
        </g>
        <path d="M15 431C69 408 105 451 160 441S232 409 287 433S365 467 430 440S519 425 562 446S646 449 705 418V535H15Z" className="fill-fd-background" stroke="none" />
        <path d="M15 431C69 408 105 451 160 441S232 409 287 433S365 467 430 440S519 425 562 446S646 449 705 418V535H15Z" fill="url(#powerxi-scene-dots)" stroke="none" />
        <path d="M15 431C69 408 105 451 160 441S232 409 287 433S365 467 430 440S519 425 562 446S646 449 705 418" />
        <path d="M15 490C75 488 88 452 145 477S226 520 282 490S360 475 418 494S485 463 538 479S618 512 705 467V540H15Z" className="fill-fd-background" stroke="none" />
        <path d="M15 490C75 488 88 452 145 477S226 520 282 490S360 475 418 494S485 463 538 479S618 512 705 467V540H15Z" fill="url(#powerxi-scene-fine-dots)" stroke="none" />
        <path d="M15 490C75 488 88 452 145 477S226 520 282 490S360 475 418 494S485 463 538 479S618 512 705 467" />
        <path d="M15 528C85 533 112 506 174 519S268 545 328 526S421 523 462 531S556 511 599 524S666 536 705 517" />
        <path d="M15 543H705" />
        <path d="M15 548H705" strokeDasharray="1 5" strokeWidth="2" />
      </g>

      {/* A centred support and symmetric foot keep the monitor in a front view. */}
      <path d="M249 532H467V541H249Z" className="fill-fd-background" />
      <path d="M277 519H439L467 532H249Z" className="fill-fd-background" />
      <path d="M277 519H439L467 532H249Z" fill="url(#powerxi-scene-fine-dots)" stroke="none" opacity="0.45" />
      <path d="M323 426H393V526H323Z" fill="currentColor" />
      <path d="M330 440V518M386 440V518" className="stroke-fd-background" strokeWidth="0.7" opacity="0.6" />

      <g transform="translate(150 104)">
        <rect width="416" height="329" rx="18" className="fill-fd-background" />
        <rect x="3" y="3" width="410" height="323" rx="16" strokeWidth="0.7" />
        <path d="M7 17V309C7 317 11 322 20 322H394" strokeDasharray="0.5 2.5" strokeWidth="2.5" />
        <path d="M13 317H396" strokeWidth="0.5" />
        <rect x="29" y="34" width="361" height="234" rx="15" className="fill-fd-foreground" />
        <rect x="32" y="37" width="355" height="228" rx="13" className="stroke-fd-background" strokeWidth="0.7" />
        <rect x="38" y="42" width="343" height="219" rx="11" fill="url(#powerxi-scene-screen-lines)" stroke="none" />

        <g className="fill-fd-background" stroke="none" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          <text x="53" y="65" fontSize="7.5" letterSpacing="1.2" opacity="0.7">POWERXI / INTELLIGENT RUNTIME</text>
          <circle cx="360" cy="61" r="3" fill="#243956" />
          <text x="52" y="124" fontSize="43" fontWeight="500" letterSpacing="-2.5">PowerXI</text>
          <text x="54" y="143" fontSize="8.5" letterSpacing="1" opacity="0.65">THE FOUNDATION FOR INTELLIGENCE.</text>
          {capabilities.map(({ label, x }) => (
            <g key={label}>
              <rect x={x} y="185" width="84" height="27" rx="2" className="stroke-fd-background" fill="none" strokeWidth="0.65" opacity="0.75" />
              <text x={x + 42} y="202" textAnchor="middle" fontSize="8" letterSpacing="0.5">{label}</text>
            </g>
          ))}
          <text x="54" y="246" fontSize="7" letterSpacing="1" opacity="0.65">01 — CONNECT. BUILD. RUN.</text>
          <text x="355" y="246" fontSize="7" textAnchor="end" fill="#243956">READY</text>
        </g>
        <g className="stroke-fd-background" strokeWidth="0.7" opacity="0.6">
          <path d="M54 78H364M209 157V169M101 185V174H315V185M209 174V185" />
          <circle cx="209" cy="169" r="2" className="fill-fd-foreground" />
        </g>

        <text x="29" y="300" fill="currentColor" stroke="none" fontFamily="ui-monospace, monospace" fontSize="8" letterSpacing="1.8">P O W E R X I</text>
        <rect x="294" y="287" width="67" height="9" rx="4.5" fill="currentColor" />
        <path d="M303 290H348" className="stroke-fd-background" strokeWidth="0.6" />
        <circle cx="378" cy="292" r="3" fill="#243956" strokeWidth="0.8" />
        <path d="M26 311H389" strokeDasharray="0.5 3" opacity="0.6" />
      </g>

      <g strokeWidth="0.8" opacity="0.55">
        <path d="M634 220H677M656 199V241M637 203L674 239M637 239L674 203" />
        <circle cx="656" cy="220" r="17" />
        <path d="M64 331H78M71 324V338" />
        <circle cx="92" cy="280" r="2.5" />
      </g>
    </svg>
  );
}
