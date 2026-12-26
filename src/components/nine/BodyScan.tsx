import { useId, useMemo } from 'react';

/**
 * Figura de varredura corporal em vetor (wireframe 3D + esqueleto + dupla hélice).
 * Decorativa: não representa dado de paciente. Usa só os tokens do tema ativo.
 */
type Pt = [number, number];

const J: Record<string, Pt> = {
  head: [150, 56], neck: [150, 94], c7: [150, 106], t6: [150, 162], l1: [150, 218], l5: [150, 264],
  shL: [104, 120], shR: [196, 120], elL: [80, 198], elR: [220, 198], wrL: [68, 270], wrR: [232, 270],
  haL: [63, 292], haR: [237, 292], hipL: [124, 288], hipR: [176, 288],
  knL: [121, 424], knR: [179, 424], anL: [119, 556], anR: [181, 556], ftL: [108, 588], ftR: [192, 588],
};

const BONES: [string, string][] = [
  ['head', 'neck'], ['neck', 'c7'], ['c7', 't6'], ['t6', 'l1'], ['l1', 'l5'],
  ['shL', 'c7'], ['c7', 'shR'], ['shL', 'elL'], ['elL', 'wrL'], ['wrL', 'haL'],
  ['shR', 'elR'], ['elR', 'wrR'], ['wrR', 'haR'], ['shL', 'hipL'], ['shR', 'hipR'],
  ['hipL', 'l5'], ['l5', 'hipR'], ['hipL', 'knL'], ['knL', 'anL'], ['anL', 'ftL'],
  ['hipR', 'knR'], ['knR', 'anR'], ['anR', 'ftR'],
];

const KEY = ['c7', 'l1', 'l5', 'shL', 'shR', 'hipL', 'hipR', 'knL', 'knR'];

// [de, até, largura inicial, largura final]
const LIMBS: [string, string, number, number][] = [
  ['shL', 'elL', 15, 11], ['elL', 'wrL', 11, 7], ['shR', 'elR', 15, 11], ['elR', 'wrR', 11, 7],
  ['hipL', 'knL', 25, 15], ['knL', 'anL', 15, 9], ['hipR', 'knR', 25, 15], ['knR', 'anR', 15, 9],
];

// Meia-largura do tronco por altura.
const TORSO: [number, number][] = [[94, 9], [112, 44], [150, 42], [200, 34], [232, 30], [262, 33], [290, 29]];
const torsoHalf = (y: number) => {
  for (let i = 0; i < TORSO.length - 1; i++) {
    const [y0, w0] = TORSO[i], [y1, w1] = TORSO[i + 1];
    if (y >= y0 && y <= y1) return w0 + ((y - y0) / (y1 - y0)) * (w1 - w0);
  }
  return 0;
};

const LABELS: { at: string; dx: number; dy: number; text: string; side: 'l' | 'r' }[] = [
  { at: 'c7', dx: 74, dy: -20, text: 'CERVICAL · C7', side: 'r' },
  { at: 'shL', dx: -66, dy: -14, text: 'CINTURA ESCAPULAR', side: 'l' },
  { at: 'l1', dx: 78, dy: 2, text: 'LOMBAR · L1–S1', side: 'r' },
  { at: 'hipL', dx: -66, dy: 12, text: 'PELVE', side: 'l' },
  { at: 'knR', dx: 70, dy: 8, text: 'JOELHO', side: 'r' },
  { at: 'anL', dx: -66, dy: 10, text: 'BASE · PÉ', side: 'l' },
];

const CSS = `
.nb-bone{stroke:hsl(var(--muted-foreground)/.6);stroke-width:1.1;fill:none;stroke-linecap:round}
.nb-ring{stroke:hsl(var(--muted-foreground)/.2);stroke-width:.7;fill:none}
.nb-head{stroke:hsl(var(--muted-foreground)/.45);stroke-width:.8;fill:none}
.nb-node{fill:hsl(var(--foreground)/.9)}
.nb-key{fill:hsl(var(--brand));transform-box:fill-box;transform-origin:center;animation:nb-pulse 2.8s ease-in-out infinite}
.nb-halo{fill:none;stroke:hsl(var(--brand)/.55);stroke-width:.8;transform-box:fill-box;transform-origin:center;animation:nb-halo 2.8s ease-out infinite}
.nb-spine{stroke:hsl(var(--brand));stroke-width:1.6;fill:none;stroke-linecap:round}
.nb-scan{animation:nb-scan 6s linear infinite}
.nb-scan.up{animation:nb-scan-up 4.4s linear infinite}
.nb-scanline{stroke:hsl(var(--brand));stroke-width:1.2}
.nb-label{font:500 7.5px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;fill:hsl(var(--muted-foreground))}
.nb-lead{stroke:hsl(var(--muted-foreground)/.4);stroke-width:.6;fill:none}
.nb-hx-a{stroke:hsl(var(--brand)/.7);stroke-width:1;fill:none}
.nb-hx-b{stroke:hsl(var(--muted-foreground)/.45);stroke-width:1;fill:none}
.nb-hx-r{stroke:hsl(var(--muted-foreground)/.22);stroke-width:.6}
@keyframes nb-scan{0%{transform:translateY(-80px)}100%{transform:translateY(660px)}}
@keyframes nb-scan-up{0%{transform:translateY(-80px)}100%{transform:translateY(350px)}}
@keyframes nb-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.7)}}
@keyframes nb-halo{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(3.2)}}
@media (prefers-reduced-motion:reduce){.nb-scan,.nb-scan.up,.nb-key,.nb-halo{animation:none}.nb-halo{opacity:0}}
`;

interface BodyScanProps {
  variant?: 'full' | 'upper';
  labels?: boolean;
  helix?: boolean;
  className?: string;
}

const BodyScan = ({ variant = 'full', labels = false, helix = false, className = '' }: BodyScanProps) => {
  const gid = useId().replace(/:/g, '');
  const upper = variant === 'upper';

  const rings = useMemo(() => {
    const out: JSX.Element[] = [];
    for (let y = 98; y <= 288; y += 11) {
      const w = torsoHalf(y);
      if (w > 0) out.push(<ellipse key={`t${y}`} className="nb-ring" cx={150} cy={y} rx={w} ry={Math.max(2, w * 0.2)} />);
    }
    LIMBS.forEach(([a, b, w0, w1], li) => {
      const [x0, y0] = J[a], [x1, y1] = J[b];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const rot = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI - 90;
      const n = Math.floor(len / 11);
      for (let i = 1; i < n; i++) {
        const t = i / n, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t;
        out.push(<ellipse key={`l${li}-${i}`} className="nb-ring" cx={cx} cy={cy} rx={w} ry={w * 0.26} transform={`rotate(${rot} ${cx} ${cy})`} />);
      }
    }); 
    return out;
  }, []);

  const helixEls = useMemo(() => {
    if (!helix) return null;
    const els: JSX.Element[] = [];
    const x0 = -34, amp = 15, top = 110, bot = 540, period = 96;
    let pa = '', pb = '';
    for (let y = top; y <= bot; y += 4) {
      const ph = ((y - top) / period) * Math.PI * 2;
      const xa = x0 + Math.sin(ph) * amp, xb = x0 - Math.sin(ph) * amp;
      pa += `${y === top ? 'M' : 'L'}${xa.toFixed(1)} ${y} `;
      pb += `${y === top ? 'M' : 'L'}${xb.toFixed(1)} ${y} `;
      if ((y - top) % 12 === 0) els.push(<line key={`r${y}`} className="nb-hx-r" x1={xa} y1={y} x2={xb} y2={y} />);
    }
    els.push(<path key="a" className="nb-hx-a" d={pa} />, <path key="b" className="nb-hx-b" d={pb} />);
    return els;
  }, [helix]);

  const viewBox = upper ? '20 22 260 316' : '-90 0 480 640';
  const bandX = upper ? 20 : -90;
  const bandW = upper ? 260 : 480;

  return (
    <svg className={className} viewBox={viewBox} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style={{ overflow: 'visible' }}>
      <style>{CSS}</style>
      <defs>
        <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'hsl(var(--brand))', stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: 'hsl(var(--brand))', stopOpacity: 0.28 }} />
        </linearGradient>
      </defs>

      {helixEls}

      <g>{rings}</g>

      {/* cabeça: esfera em wireframe */}
      <g className="nb-head">
        <ellipse cx={150} cy={56} rx={22} ry={28} />
        {[40, 52, 64, 74].map(y => <ellipse key={y} cx={150} cy={y} rx={Math.max(4, 22 * Math.sqrt(1 - Math.pow((y - 56) / 28, 2)))} ry={3.5} />)}
        <ellipse cx={150} cy={56} rx={11} ry={28} />
        <line x1={150} y1={28} x2={150} y2={84} />
      </g>

      <g>{BONES.map(([a, b]) => <line key={`${a}-${b}`} className="nb-bone" x1={J[a][0]} y1={J[a][1]} x2={J[b][0]} y2={J[b][1]} />)}</g>
      <path className="nb-spine" d={`M${J.neck[0]} ${J.neck[1]} L${J.c7[0]} ${J.c7[1]} L${J.t6[0]} ${J.t6[1]} L${J.l1[0]} ${J.l1[1]} L${J.l5[0]} ${J.l5[1]}`} />

      <g>
        {Object.entries(J).filter(([k]) => !KEY.includes(k)).map(([k, [x, y]]) => <circle key={k} className="nb-node" cx={x} cy={y} r={2.1} />)}
        {KEY.map((k, i) => (
          <g key={k}>
            <circle className="nb-halo" cx={J[k][0]} cy={J[k][1]} r={3} style={{ animationDelay: `${i * 0.3}s` }} />
            <circle className="nb-key" cx={J[k][0]} cy={J[k][1]} r={3.2} style={{ animationDelay: `${i * 0.3}s` }} />
          </g>
        ))}
      </g>

      {labels && LABELS.map(l => {
        const [x, y] = J[l.at]; const ex = x + l.dx, ey = y + l.dy;
        return (
          <g key={l.text}>
            <polyline className="nb-lead" points={`${x},${y} ${ex - (l.side === 'r' ? 8 : -8)},${ey} ${ex},${ey}`} />
            <text className="nb-label" x={ex + (l.side === 'r' ? 3 : -3)} y={ey + 2.6} textAnchor={l.side === 'r' ? 'start' : 'end'}>{l.text}</text>
          </g>
        );
      })}

      {/* varredura */}
      <g className={upper ? 'nb-scan up' : 'nb-scan'}>
        <rect x={bandX} y={0} width={bandW} height={80} fill={`url(#g${gid})`} />
        <line className="nb-scanline" x1={bandX} y1={80} x2={bandX + bandW} y2={80} />
      </g>
    </svg>
  );
};

export default BodyScan;
