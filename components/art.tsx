// Hand-drawn SVG graphics: no image files needed.

import type { Suspect } from "@/lib/types";

/** Moonlit city skyline banner (welcome + endings). */
export function Skyline({ className = "" }: { className?: string }) {
  const bld = [[0,60,28,60],[26,40,24,80],[48,70,30,50],[76,28,26,92],[100,56,32,64],[130,36,22,84],[150,64,34,56],[182,22,28,98],[208,52,26,68],[232,38,30,82],[260,66,28,54],[286,30,24,90],[308,58,32,62]];
  return (
    <svg viewBox="0 0 340 120" className={className} role="img" aria-label="City skyline under the moon">
      <defs>
        <radialGradient id="moon" cx="50%" cy="50%"><stop offset="0" stopColor="#fff6d8"/><stop offset="1" stopColor="#e3b95b"/></radialGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#e3b95b" stopOpacity=".35"/><stop offset="1" stopColor="#e3b95b" stopOpacity="0"/></radialGradient>
      </defs>
      <circle cx="262" cy="30" r="44" fill="url(#halo)" />
      <circle cx="262" cy="30" r="15" fill="url(#moon)" />
      {[[30,14],[80,24],[120,10],[170,20],[210,8],[310,16],[20,44]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="1.2" fill="#a9b2d8"/>)}
      {bld.map(([x,y,w,h],i)=>(
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} fill={i%2?"#0d1226":"#111833"}/>
          {Array.from({length:Math.floor(h/16)},(_,r)=>(
            (i*7+r*3)%3===0 && <rect key={r} x={x+6+((r*5)%(w-12))} y={y+8+r*14} width="4" height="6" fill="#e3b95b" opacity=".85"/>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Crime-scene illustration for the case card: study, desk, lamp and chalk outline. */
export function CrimeScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 340 150" className={className} role="img" aria-label="The study at night">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10173a"/><stop offset="1" stopColor="#080c20"/></linearGradient>
        <radialGradient id="lamp" cx=".5" cy=".3" r=".7"><stop offset="0" stopColor="#e3b95b" stopOpacity=".5"/><stop offset="1" stopColor="#e3b95b" stopOpacity="0"/></radialGradient>
      </defs>
      <rect width="340" height="150" fill="url(#wall)" rx="16"/>
      {/* window with moon */}
      <rect x="24" y="16" width="64" height="80" fill="#0a1030" stroke="#28325f" strokeWidth="4"/>
      <path d="M56 16v80M24 56h64" stroke="#28325f" strokeWidth="3"/>
      <circle cx="70" cy="36" r="8" fill="#fff6d8" opacity=".9"/>
      {/* bookshelf */}
      <rect x="250" y="14" width="70" height="84" fill="#141a3d" stroke="#28325f"/>
      {[0,1,2].map(r=><g key={r}><line x1="250" x2="320" y1={42+r*26} y2={42+r*26} stroke="#28325f"/>{[0,1,2,3,4,5].map(c=><rect key={c} x={256+c*10} y={22+r*26+(c%2)*3} width="7" height={17-(c%2)*3} fill={["#6d2b3a","#2d4a7a","#7a6a2d"][(c+r)%3]}/>)}</g>)}
      {/* floor */}
      <rect y="112" width="340" height="38" fill="#0b1029"/>
      <ellipse cx="170" cy="70" rx="110" ry="70" fill="url(#lamp)"/>
      {/* desk */}
      <rect x="110" y="84" width="120" height="10" fill="#3b2a24"/>
      <rect x="116" y="94" width="8" height="30" fill="#2c201b"/><rect x="216" y="94" width="8" height="30" fill="#2c201b"/>
      {/* lamp on desk */}
      <path d="M190 84l6-22h14l6 22z" fill="#e3b95b"/><rect x="199" y="84" width="3" height="0" />
      {/* chalk outline */}
      <g fill="none" stroke="#e8ebfa" strokeWidth="2" strokeDasharray="4 3" opacity=".8" transform="translate(70 118)">
        <circle cx="0" cy="0" r="7"/><path d="M7 2l30 2 14-8M7 4l28 8 12 10M-2 8l-6 16M2 8l4 17M37 4l-2-14"/>
      </g>
      {/* bookend + evidence marker */}
      <rect x="150" y="76" width="10" height="8" fill="#8a6a3a"/>
      <path d="M128 118l8-14 8 14z" fill="#e3b95b"/><text x="136" y="116" fontSize="8" textAnchor="middle" fill="#060914" fontWeight="700">1</text>
    </svg>
  );
}

// Look per suspect: skin, hair colour, hair style, accessory, jacket colour.
const LOOKS: Record<string, { skin: string; hair: string; style: "short" | "bald" | "long" | "bun" | "bob"; jacket: string; extra?: "tie" | "bow" | "glasses" }> = {
  marcus: { skin: "#d9a98a", hair: "#2a2a2f", style: "short", jacket: "#2d3a6b", extra: "tie" },
  tomas: { skin: "#e0b595", hair: "#9aa0b4", style: "bald", jacket: "#15161c", extra: "bow" },
  clara: { skin: "#f0c8b0", hair: "#5a2a2a", style: "bun", jacket: "#6b2b45" },
  iris: { skin: "#c89a78", hair: "#101018", style: "bob", jacket: "#e8ebfa", extra: "glasses" },
  nora: { skin: "#f0c8b0", hair: "#c9893a", style: "long", jacket: "#2d6b5a" },
};

/** Suspect portrait: a stylised bust drawn in SVG. */
export function PortraitArt({ suspect, size = 56 }: { suspect: Suspect; size?: number }) {
  const l = LOOKS[suspect.id] ?? LOOKS.marcus;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0 rounded-full border border-line" role="img" aria-label={suspect.name}>
      <defs><linearGradient id={`bg-${suspect.id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#28325f"/><stop offset="1" stopColor="#0d1226"/></linearGradient></defs>
      <rect width="64" height="64" fill={`url(#bg-${suspect.id})`}/>
      {l.style === "long" && <path d="M16 30c0-16 32-16 32 0v28H16z" fill={l.hair}/>}
      {l.style === "bob" && <path d="M18 24c0-14 28-14 28 0v18H18z" fill={l.hair}/>}
      {/* shoulders */}
      <path d="M6 64c0-14 12-18 26-18s26 4 26 18z" fill={l.jacket}/>
      <rect x="28" y="38" width="8" height="10" fill={l.skin}/>
      {/* head */}
      <ellipse cx="32" cy="27" rx="11" ry="13" fill={l.skin}/>
      {l.style === "short" && <path d="M21 25c0-12 22-12 22 0-4-5-18-5-22 0z" fill={l.hair}/>}
      {l.style === "bald" && <path d="M21 24c1-3 3-4 4-4M43 24c-1-3-3-4-4-4" stroke={l.hair} strokeWidth="3" fill="none"/>}
      {l.style === "bun" && <><circle cx="32" cy="12" r="5" fill={l.hair}/><path d="M21 26c0-12 22-12 22 0-4-6-18-6-22 0z" fill={l.hair}/></>}
      {l.style === "bob" && <path d="M21 25c0-12 22-12 22 0-4-5-18-5-22 0z" fill={l.hair}/>}
      {l.style === "long" && <path d="M21 26c0-12 22-12 22 0-4-6-18-6-22 0z" fill={l.hair}/>}
      {/* eyes */}
      <circle cx="28" cy="28" r="1.3" fill="#060914"/><circle cx="36" cy="28" r="1.3" fill="#060914"/>
      <path d="M29 34q3 2 6 0" stroke="#060914" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      {l.extra === "glasses" && <g fill="none" stroke="#060914" strokeWidth="1.2"><circle cx="28" cy="28" r="3.6"/><circle cx="36" cy="28" r="3.6"/><path d="M31.6 28h.8"/></g>}
      {l.extra === "tie" && <path d="M32 46l-3 4 3 14 3-14z" fill="#d6505c"/>}
      {l.extra === "bow" && <path d="M32 47l-6-3v6zM32 47l6-3v6z" fill="#d6505c"/>}
    </svg>
  );
}

/** Small line icons used in place of emoji. */
export function Icon({ name, className = "h-5 w-5" }: { name: "notebook" | "scales" | "search" | "question" | "star" | "heart" | "back" | "pin"; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const paths = {
    notebook: <><rect x="5" y="3" width="14" height="18" rx="2" {...p}/><path d="M9 8h6M9 12h6M9 16h3" {...p}/></>,
    scales: <><path d="M12 4v16M6 20h12M5 7h14" {...p}/><path d="M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z" {...p}/></>,
    search: <><circle cx="10" cy="10" r="6" {...p}/><path d="M15 15l6 6" {...p}/></>,
    question: <><circle cx="12" cy="12" r="9" {...p}/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17h.01" {...p}/></>,
    star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" {...p}/>,
    heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z" fill="currentColor"/>,
    back: <path d="M15 5l-7 7 7 7" {...p}/>,
    pin: <path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11zM12 10h.01" {...p}/>,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden>{paths[name]}</svg>;
}
