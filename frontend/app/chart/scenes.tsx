// Four interchangeable panoramas. Fixed coordinates keep each scene identical across renders.
const colors = {
  Winter: ['#111e41', '#4c6698', '#d9b9c8', '#8997c3', '#475c8a', '#243c65', '#121f40', '#cbe5ff'],
  Spring: ['#706fa5', '#e9a4ba', '#ffe5bf', '#bd90ad', '#8e6996', '#584c79', '#302843', '#fff1d0'],
  Summer: ['#087da8', '#4fc8da', '#fff9c8', '#59a6af', '#177b8a', '#155564', '#0c384b', '#ffefaa'],
  Fall: ['#633657', '#eb7855', '#ffd78b', '#c9664e', '#97444a', '#562f47', '#241e37', '#ffdd92'],
}
type Season = keyof typeof colors
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => draw(i))

function Peaks({ winter }: { winter: boolean }) {
  return (
    <g>
      <path
        fill={winter ? '#657caa' : '#aa7e9e'}
        d="M105 166L214 113 234 119 291 86 318 97 395 42 410 45 505 111 535 102 612 155Z"
      />
      <path
        fill={winter ? '#3c5285' : '#88648f'}
        d="M395 42L382 81 399 78 386 105 432 91 505 128 475 109 524 125 410 45Z"
      />
      <path
        fill={winter ? '#e5efff' : '#fff1e7'}
        d="M324 93L395 42 410 45 474 90 439 76 453 92 417 67 420 76 404 61 392 77 379 73 354 95 360 78Z"
      />
      <path fill="#fff" opacity=".53" d="M278 93l13-7 14 6-13-2-7 4 2-5Z M382 81l-18 24 21-18Z" />
    </g>
  )
}

function Pagoda() {
  return (
    <g transform="translate(570 29)">
      <path stroke="currentColor" strokeWidth="2" d="M0 0v130" />
      {repeat(7, (i) => (
        <ellipse key={i} cy={10 + i * 2.5} rx={2 + i * 0.23} ry="1" />
      ))}
      {repeat(4, (i) => (
        <g key={i} transform={`translate(0 ${24 + i * 23}) scale(${1 + i * 0.115})`}>
          <path d="M-16 13H16V36H-16Z" />
          <path fill="#ae5040" d="M-16 19H16V23H-16Z" />
          {repeat(5, (j) => (
            <path key={j} d={`M${j * 6 - 13} 19h2v4h-2Z`} fill={j % 2 ? '#ffc376' : '#ffdf88'} />
          ))}
          <path d="M0-3Q-18 14-38 10L-31 16Q0 20 31 16L38 10Q16 14 0-3" />
          <path d="M-38 10Q0 17 38 10" stroke="#f99b5e" strokeWidth="1" fill="none" />
          <path d="M-32 14v6m64-6v6" stroke="currentColor" />
        </g>
      ))}
      <path d="M-35 137L-20 115H20L40 137Z" />
    </g>
  )
}

function Pines() {
  return (
    <g>
      <g id="pine">
        <path d="M0-64L-9-43 -5-45 -14-29 -7-31 -18-17 -11-18 -22-5 -2-7V0H2V-7L22-5 12-18 18-16 8-31 14-28 5-45 10-42Z" />
        <path
          fill="#bfd5ed"
          d="M0-64L-8-46 -2-49 3-46Z M-5-44L-13-30 -2-36 6-32 -2-39Z M-6-29L-17-17 -6-21 2-19Z"
        />
      </g>
    </g>
  )
}
function Cabins() {
  return (
    <g>
      {repeat(11, (i) => (
        <use
          key={i}
          href="#pine"
          transform={`translate(${456 + i * 29} 166) scale(${0.5 + ((i * 7) % 9) * 0.085})`}
        />
      ))}
      {[0.65, 1].map((s, i) => (
        <g key={i} transform={`translate(${520 + i * 95} 169) scale(${s})`}>
          <path d="M-48-26L-21-57H13L45-21V0H-48Z" />
          <path d="M-48-27H-8V-2H-48Z" fill="#344469" />
          <path d="M-46-29L-21-58H13L-9-27Z" fill="#9ab0ce" />
          <path d="M-54-26L-23-59H16L49-21 41-22 14-50 -9-22 -14-24 8-53H-20L-43-25Z" fill="#edf7fc" />
          <path d="M-26-47V-65H-18V-50Z" />
          <path
            fill="#ffc675"
            d="M-42-19h10v11h-10z M-25-19h10v11h-10z M8-32h10v9h-10z M2-18h9V0H2z M21-18h12v11H21Z"
          />
        </g>
      ))}
      <path d="M410 170Q525 145 571 164T757 148V176H410Z" fill="#cde4f8" />
      {repeat(7, (i) => (
        <use
          key={i}
          href="#pine"
          transform={`translate(${703 + i * 23} 205) scale(${1.4 + ((i * 7) % 9) * 0.18})`}
        />
      ))}
    </g>
  )
}

function Grove({ spring }: { spring: boolean }) {
  const palette = spring
    ? ['#a65c86', '#ef93ac', '#ffb6c3', '#ffe0d9']
    : ['#942e30', '#d74526', '#fa692c', '#ffac3a']
  return (
    <>
      <defs>
        {spring ? (
          <g id="leaf">
            {repeat(5, (i) => (
              <path key={i} transform={`rotate(${72 * i})`} d="M0 1Q-6-5-1-9L0-7 1-9Q6-5 0 1" />
            ))}
            <circle r="1.6" fill="#ffce6e" />
          </g>
        ) : (
          <path id="leaf" d="M0 10L-1 4 -8 5 -5 2 -12-3 -5-3 -7-9 -2-5 0-14 3-5 7-9 6-3 12-3 5 2 8 5 1 4Z" />
        )}
        <g id="cluster">
          {repeat(37, (i) => (
            <use
              key={i}
              href="#leaf"
              fill={palette[i % 4]}
              transform={`rotate(${i * 137}) translate(${Math.sqrt(i) * 5} 0) scale(${0.6 + (i % 5) * 0.13})`}
            />
          ))}
        </g>
      </defs>
      {repeat(16, (i) => (
        <use
          key={i}
          href="#cluster"
          transform={`translate(${476 + i * 21} ${151 - i * i * 0.23 + (i % 3) * 6}) scale(${0.5 + i * 0.033})`}
        />
      ))}
      <path d="M840-2L789 22 742 30 704 23 634 55 653 39 604 35 659 33 698 9 750 12 797-16Z M830 24L802 63 797 106 757 133 789 99 794 50 775 73 727 85 744 76 773 65 801 22Z" />
      {repeat(17, (i) => (
        <use
          key={i}
          href="#cluster"
          transform={`translate(${515 + i * 20} ${((i * 17) % 42) - 19}) scale(${0.54 + i * 0.065})`}
        />
      ))}
      {repeat(5, (i) => (
        <use
          key={i}
          href="#cluster"
          transform={`translate(${656 + i * 40} ${32 + i * 13}) scale(${0.42 + i * 0.1})`}
        />
      ))}
      {repeat(15, (i) => (
        <g
          key={i}
          transform={`translate(${220 + i * 36} ${13 + ((i * 53) % 155)}) rotate(${i * 31}) scale(${0.26 + (i % 5) * 0.135})`}
        >
          <use
            className="drift"
            style={{ animationDelay: (i % 6) * 0.075 + 's' }}
            href="#leaf"
            fill={palette[1 + (i % 3)]}
          />
        </g>
      ))}
    </>
  )
}
function Coast() {
  return (
    <>
      <g fill="#ecfeff">
        <path d="M395 82Q401 71 431 70Q433 52 456 55Q469 27 495 42Q512 38 521 57Q547 52 548 66Q560 59 575 71L602 77Z" />
        <path d="M641 49Q654 31 673 37Q683 7 721 28Q744 16 757 40L811 48Z" />
        <path d="M460 77L570 67 603 78Z M646 47L698 40 754 44Z" fill="#bce9f1" />
      </g>
      <path d="M350 148L391 120 425 113 467 123 505 146Z" />
      <g transform="translate(422 85)">
        <path fill="#fffae4" d="M-8 36L-4 3H5L10 36Z" />
        <path fill="#ee6848" d="M-6 13H7L8 22H-7Z M-8 1L0-6 8 1Z" />
        <path d="M-6 1H6V8H-6Z M-9 7H9V10H-9Z" />
      </g>
      <g transform="translate(545 182)">
        <path fill="#fffbee" d="M0-49L-24-4H0Z M3-41L18-5H3Z" />
        <path d="M-29-2H26L18 4H-19Z" />
      </g>
      <path d="M618 167Q687 148 706 130L790 101 830 82V173Z" />
      <path
        stroke="currentColor"
        strokeWidth="5"
        d="M701 144L716 34M697 53L738 59M799 125L802 65M789 73L819 77"
      />
      <path
        fill="none"
        stroke="currentColor"
        d="M241-10Q485 97 717 40Q755 81 803 67L830 52 M380-12Q510 86 731 57Q778 97 818 77L830 66"
      />
      <path
        fill="none"
        stroke="#ffefbe"
        strokeWidth="2"
        d="M192 168H441M465 172H510M563 164H611M586 177H717M302 191H500"
      />
    </>
  )
}
function Gate() {
  return (
    <g transform="translate(407 144) scale(.82)">
      <path d="M-24 23L-20-50H-14L-17 23Z M24 23L20-50H14L17 23Z M-30-39H30V-34H-30Z M-3-49H3V-35H-3Z" />
      <path d="M-39-57Q0-51 39-57L32-49H-32Z" />
      <path stroke="#faa559" d="M-38-56Q0-50 38-56" />
    </g>
  )
}

export function Landscape({ season }: { season: string }) {
  const [zenith, sky, horizon, far, hill, near, ink, sun] = colors[season as Season]
  const winter = season === 'Winter',
    spring = season === 'Spring',
    summer = season === 'Summer'
  return (
    <svg
      className="landscape"
      aria-hidden="true"
      viewBox="0 0 820 226"
      fill="currentColor"
      color={ink}
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={zenith} />
          <stop offset=".61" stopColor={sky} />
          <stop offset="1" stopColor={horizon} />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor={summer ? '#78e0d5' : horizon} />
          <stop offset="1" stopColor={summer ? '#197a9e' : hill} />
        </linearGradient>
        {winter && <Pines />}
      </defs>
      <rect width="820" height="160" fill="url(#sky)" />
      <g
        className="sunrise"
        fill={sun}
        transform={`translate(${spring || winter ? 522 : summer ? 340 : 415} ${winter ? 44 : summer ? 56 : 85})`}
      >
        <circle r="65" opacity=".09" />
        <circle r="54" opacity=".15" />
        <circle r={winter ? 23 : 46} />
      </g>
      <path
        fill={far}
        d="M0 134L86 92 116 96 170 74 203 81 255 59 335 117 384 100 412 115 502 86 518 91 627 58 674 70 724 51 823 99V162H0Z"
      />
      {(spring || winter) && <Peaks winter={winter} />}
      <path
        fill={hill}
        d="M0 134L171 110 195 99 210 107 260 94 274 99 296 96 401 149 477 126 537 107 550 111 621 88 697 124 804 82 825 99V170H0Z"
      />
      <path
        fill={near}
        d="M0 135L209 125 264 117 387 154 420 155 471 143 532 135 563 140 654 121 734 145 829 119V175H0Z"
      />
      <rect y="156" width="820" height="70" fill="url(#lake)" />
      {repeat(35, (i) => (
        <rect
          key={i}
          fill={sun}
          opacity=".65"
          x={380 + ((i * 31) % 72) - (i % 7) * 6}
          width={4 + ((i * 7) % 43)}
          height="1.5"
          y={156 + ((i * 23) % 69)}
        />
      ))}
      {repeat(48, (i) => (
        <rect
          key={i}
          fill={near}
          opacity=".46"
          x={120 + ((i * 121) % 680)}
          width={8 + ((i * 7) % 51)}
          height="1.2"
          y={156 + ((i * 17) % 70)}
        />
      ))}
      {summer ? (
        <Coast />
      ) : winter ? (
        <Cabins />
      ) : (
        <>
          {!spring && <Gate />}
          <Pagoda />
          <Grove spring={spring} />
        </>
      )}
      <path d="M0 131L185 135 251 157 265 155 302 175 349 181 184 193 221 217 322 226H0Z M477 226Q520 207 635 201L571 191 668 158 764 147 825 113V227Z" />
      {!summer &&
        repeat(22, (i) => (
          <circle key={i} cx={627 + i * 10} cy={179 - i * 2.1 + ((i * 17) % 9)} r={8 + (i % 6) * 2} />
        ))}
      {winter ? (
        repeat(103, (i) => (
          <circle
            key={i}
            className="snow"
            style={{ animationDelay: (i % 8) * 0.06 + 's' }}
            fill="white"
            opacity=".77"
            cx={101 + ((i * 173) % 720)}
            cy={(i * 97) % 215}
            r={0.7 + (i % 4) * 0.38}
          />
        ))
      ) : (
        <path
          className="flock"
          d="M303 45q11-2 17 7 3-9 15-10-11 5-14 15-6-10-18-12M342 30q8 0 11 5 4-6 10-5-6 2-10 9-4-6-11-9M358 57q6 0 10 4 2-5 9-6-6 4-8 10-4-6-11-8"
        />
      )}
    </svg>
  )
}
