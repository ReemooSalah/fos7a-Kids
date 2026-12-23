// مشاهد توضيحية مسطّحة (أخضر / شمس / بحر) تُستخدم كخلفيات للبطاقات
export default function Scene({ variant = 'green', className = '' }: { variant?: 'green' | 'sun' | 'sea'; className?: string }) {
  return (
    <svg viewBox="0 0 354 150" preserveAspectRatio="xMidYMid slice" className={`block w-full h-full ${className}`} aria-hidden="true">
      {variant === 'green' && (
        <>
          <rect width="354" height="150" fill="#CDEBFA" />
          <circle cx="298" cy="40" r="20" fill="#FFD25A" />
          <g fill="#fff"><ellipse cx="70" cy="34" rx="30" ry="11" /><ellipse cx="92" cy="26" rx="20" ry="11" /><ellipse cx="210" cy="52" rx="26" ry="9" /></g>
          <path d="M0 110 Q70 62 140 100 T290 92 T354 104 V150 H0z" fill="#A9DE9B" />
          <path d="M0 128 Q90 92 190 122 T354 118 V150 H0z" fill="#84CC7A" />
          <g><rect x="42" y="96" width="8" height="26" rx="3" fill="#8A5A3C" /><circle cx="46" cy="88" r="20" fill="#4FB36A" /><circle cx="36" cy="98" r="13" fill="#5DC078" /></g>
          <g><rect x="262" y="100" width="7" height="22" rx="3" fill="#8A5A3C" /><circle cx="265" cy="93" r="16" fill="#4FB36A" /></g>
          <g><rect x="150" y="98" width="38" height="26" rx="4" fill="#FF7A6B" /><path d="M144 100 L169 80 L194 100z" fill="#C8504A" /><rect x="162" y="108" width="14" height="16" rx="3" fill="#FFE9B0" /></g>
        </>
      )}
      {variant === 'sun' && (
        <>
          <rect width="354" height="150" fill="#FFB703" />
          <circle cx="64" cy="44" r="16" fill="#FF7A6B" />
          <circle cx="300" cy="30" r="7" fill="#fff" opacity="0.7" />
          <circle cx="250" cy="52" r="4" fill="#fff" opacity="0.7" />
          <circle cx="30" cy="96" r="5" fill="#CDB8FF" />
          <path d="M0 112 Q80 76 170 108 T354 96 V150 H0z" fill="#FF9F1C" />
          <path d="M0 132 Q100 104 200 128 T354 122 V150 H0z" fill="#E88400" />
          <g><rect x="286" y="92" width="7" height="30" rx="3" fill="#8A5A3C" /><circle cx="289" cy="84" r="18" fill="#4FB36A" /><circle cx="278" cy="96" r="11" fill="#5DC078" /></g>
          <g><rect x="52" y="104" width="6" height="20" rx="3" fill="#8A5A3C" /><circle cx="55" cy="98" r="13" fill="#4FB36A" /></g>
        </>
      )}
      {variant === 'sea' && (
        <>
          <rect width="354" height="150" fill="#BFE6F7" />
          <circle cx="296" cy="36" r="18" fill="#FFD25A" />
          <g fill="#fff"><ellipse cx="80" cy="32" rx="28" ry="10" /><ellipse cx="102" cy="24" rx="18" ry="10" /></g>
          <path d="M0 100 Q30 88 60 100 T120 100 T180 100 T240 100 T300 100 T360 100 V150 H0z" fill="#8BD0EE" />
          <path d="M0 124 Q30 112 60 124 T120 124 T180 124 T240 124 T300 124 T360 124 V150 H0z" fill="#6CBFE3" />
          <ellipse cx="170" cy="104" rx="52" ry="14" fill="#FFE9B0" />
          <rect x="166" y="64" width="6" height="40" rx="3" fill="#8A5A3C" />
          <path d="M169 66 Q140 52 128 74 Q150 62 169 70z" fill="#4FB36A" />
          <path d="M169 66 Q198 50 212 72 Q190 62 169 70z" fill="#5DC078" />
        </>
      )}
    </svg>
  )
}
