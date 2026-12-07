export function HeroScene() {
  return (
    <svg
      className="hero-scene"
      viewBox="0 0 1440 1080"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8d3ca" />
          <stop offset=".55" stopColor="#c5beb4" />
          <stop offset="1" stopColor="#dcd6cc" />
        </linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4ded5" />
          <stop offset=".58" stopColor="#f8f3eb" />
          <stop offset="1" stopColor="#eee8df" />
        </linearGradient>
        <linearGradient id="porcelain" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#fffefa" />
          <stop offset="1" stopColor="#d5d0c8" />
        </linearGradient>
        <linearGradient id="stone" x1="0" y1="0" x2=".85" y2="1">
          <stop stopColor="#d7cdc0" />
          <stop offset="1" stopColor="#a99f94" />
        </linearGradient>
        <radialGradient id="clay" cx="30%" cy="24%" r="80%">
          <stop stopColor="#fff1df" />
          <stop offset=".54" stopColor="#e8b99a" />
          <stop offset="1" stopColor="#bb896c" />
        </radialGradient>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#a0a076" />
          <stop offset="1" stopColor="#66704d" />
        </linearGradient>
        <radialGradient id="ambient">
          <stop stopColor="#fff" stopOpacity=".33" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="13" />
          <feOffset dy="16" />
          <feComponentTransfer>
            <feFuncA type="linear" slope=".24" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="speckles" width="56" height="48" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="12" r="2" fill="#6f6459" fillOpacity=".42" />
          <circle cx="31" cy="7" r="1.5" fill="#fff" fillOpacity=".56" />
          <circle cx="45" cy="32" r="2.4" fill="#76695a" fillOpacity=".34" />
          <circle cx="20" cy="39" r="1.4" fill="#6f6459" fillOpacity=".38" />
        </pattern>
      </defs>
      <rect width="1440" height="1080" fill="url(#wall)" />
      <rect y="785" width="1440" height="295" fill="url(#floor)" />
      <ellipse cx="720" cy="350" rx="760" ry="570" fill="url(#ambient)" />
      <g className="scene-grid" stroke="#fff" strokeOpacity=".2">
        <path d="M140 172V788M330 172V788M520 172V788M710 172V788M900 172V788M1090 172V788M1280 172V788" />
        <path d="M90 230H1350M90 340H1350M90 450H1350M90 560H1350M90 670H1350M90 780H1350" />
      </g>
      <g filter="url(#soft-shadow)" stroke="#fffaf2" strokeWidth="4">
        <path
          fill="url(#porcelain)"
          d="M234 516Q218 507 239 478L410 265Q423 248 447 249L574 257Q596 260 580 286L432 512Q416 540 386 538Z"
        />
        <path
          fill="#c6bbb0"
          d="M777 238Q764 225 790 218L938 188Q970 182 990 208L1113 367Q1129 387 1096 384L904 344Q878 339 858 314Z"
        />
        <path
          fill="url(#stone)"
          d="M285 627Q278 612 303 606L496 580Q522 577 537 601L616 746Q625 765 595 765L377 737Q354 735 344 713Z"
        />
        <path
          fill="url(#speckles)"
          d="M285 627Q278 612 303 606L496 580Q522 577 537 601L616 746Q625 765 595 765L377 737Q354 735 344 713Z"
          stroke="none"
        />
        <path
          fill="url(#porcelain)"
          d="M865 492Q866 468 891 468L1090 468Q1114 470 1096 494L928 752Q912 777 883 770L731 742Q707 738 725 715Z"
        />
        <path
          fill="url(#stone)"
          d="M1120 794Q1142 772 1173 782L1326 818L1300 873L1101 851Z"
        />
        <path
          fill="url(#speckles)"
          d="M1120 794Q1142 772 1173 782L1326 818L1300 873L1101 851Z"
          stroke="none"
        />
      </g>
      <g fill="none" stroke="#fff7ec" strokeWidth="11" opacity=".8">
        <path d="M-65 784C49 698 177 696 258 784" />
      </g>
      <g fill="none" stroke="#747950" strokeWidth="4" strokeLinecap="round" opacity=".68">
        <path d="M1398 820C1387 680 1411 530 1433 402" />
        <path d="M1390 742C1344 671 1300 622 1259 602" />
        <path d="M1401 660C1443 600 1470 560 1492 523" />
        <path d="M1415 571C1373 518 1343 481 1318 464" />
      </g>
      <g fill="url(#leaf)">
        <ellipse cx="1303" cy="616" rx="62" ry="20" transform="rotate(31 1303 616)" />
        <ellipse cx="1461" cy="555" rx="60" ry="19" transform="rotate(-47 1461 555)" />
        <ellipse cx="1358" cy="484" rx="56" ry="18" transform="rotate(39 1358 484)" />
        <ellipse cx="1412" cy="694" rx="58" ry="19" transform="rotate(-35 1412 694)" />
      </g>
      <g filter="url(#soft-shadow)">
        <circle cx="320" cy="300" r="37" fill="url(#clay)" />
        <circle cx="1280" cy="775" r="95" fill="url(#clay)" />
        <circle cx="-42" cy="1020" r="202" fill="url(#clay)" />
      </g>
      <ellipse cx="720" cy="900" rx="620" ry="132" fill="#72685c" opacity=".1" />
    </svg>
  );
}
