import { useEffect, useState } from 'react';
import Header from '../components/Header';
import { get, post } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT } from '../lib/i18n';

interface WheelCfg { name: string; color: string; cost: number; prizes: string[] }

const SLICE_COLORS = ['#22c55e', '#3b82f6', '#eab308', '#ef4444', '#a855f7', '#14b8a6'];
const R = 100;
const CX = 110;
const CY = 110;

// Point on the circle at a given angle (degrees), 0° = top, clockwise.
function pt(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [CX + radius * Math.cos(rad), CY + radius * Math.sin(rad)];
}

function slicePath(startAngle: number, endAngle: number) {
  const [x1, y1] = pt(startAngle, R);
  const [x2, y2] = pt(endAngle, R);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
}

export default function Wheel() {
  const t = useT();
  const { user, setBalance, refresh } = useAuth();
  const [wheels, setWheels] = useState<Record<string, WheelCfg>>({});
  const [active, setActive] = useState('yasil');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState('');

  async function load() {
    const { wheels } = await get('/wheel');
    setWheels(wheels);
  }
  useEffect(() => {
    load();
  }, []);

  const cfg = wheels[active];

  async function spin() {
    if (!cfg || spinning) return;
    if ((user?.coins ?? 0) < cfg.cost) {
      setResult(t('notEnoughCoins'));
      return;
    }
    setSpinning(true);
    setResult('');
    try {
      const r = await post(`/wheel/${active}/spin`);
      const n = cfg.prizes.length;
      const seg = 360 / n;
      // Center angle of the winning slice (0° = top). Rotate so it lands under
      // the top pointer, plus several full turns for effect.
      const sliceCenter = seg * (r.prizeIndex + 0.5);
      const target = 360 * 5 + (360 - sliceCenter);
      setRotation((prev) => Math.floor(prev / 360) * 360 + target);
      setBalance(user!.points, r.coins);
      setTimeout(async () => {
        setResult(`🎉 ${r.prize}`);
        setSpinning(false);
        await refresh();
      }, 4200);
    } catch (err: any) {
      setResult(err.message);
      setSpinning(false);
    }
  }

  return (
    <div>
      <Header title={t('coinWheel')} />
      <div className="p-4">
        <div className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-lg font-bold text-white">
          🪙 {user?.coins ?? 0} {t('coin')}
        </div>

        <div className="mb-6 flex justify-center gap-2">
          {Object.entries(wheels).map(([key, w]) => (
            <button
              key={key}
              onClick={() => { setActive(key); setResult(''); setRotation(0); }}
              className={`rounded-xl px-3 py-2 text-xs font-bold ${active === key ? 'text-white' : 'bg-slate-100 text-slate-600'}`}
              style={active === key ? { background: w.color } : {}}
            >
              {w.name}
              <div className="text-[10px] opacity-90">{w.cost} 🪙</div>
            </button>
          ))}
        </div>

        {cfg && (
          <div className="flex flex-col items-center">
            <div className="relative">
              {/* Pointer */}
              <div
                className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2"
                style={{ borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '20px solid #0f172a' }}
              />
              <svg
                width={220}
                height={220}
                viewBox="0 0 220 220"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 4s cubic-bezier(0.15,0.85,0.2,1)' : 'none',
                }}
              >
                <circle cx={CX} cy={CY} r={R + 6} fill="#0f172a" />
                {cfg.prizes.map((label, i) => {
                  const n = cfg.prizes.length;
                  const seg = 360 / n;
                  const start = seg * i;
                  const end = seg * (i + 1);
                  const mid = start + seg / 2;
                  const [tx, ty] = pt(mid, R * 0.62);
                  const words = label.split(' ');
                  return (
                    <g key={i}>
                      <path d={slicePath(start, end)} fill={SLICE_COLORS[i % SLICE_COLORS.length]} stroke="white" strokeWidth={1.5} />
                      <text
                        x={tx}
                        y={ty}
                        fill="white"
                        fontSize={8}
                        fontWeight={700}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid}, ${tx}, ${ty})`}
                      >
                        {words.map((w, wi) => (
                          <tspan key={wi} x={tx} dy={wi === 0 ? -(words.length - 1) * 4 : 8}>
                            {w}
                          </tspan>
                        ))}
                      </text>
                    </g>
                  );
                })}
                <circle cx={CX} cy={CY} r={14} fill="white" stroke="#0f172a" strokeWidth={2} />
              </svg>
            </div>

            <button
              onClick={spin}
              disabled={spinning}
              className="mt-6 rounded-full px-10 py-3 font-bold text-white shadow-lg disabled:opacity-50"
              style={{ background: cfg.color }}
            >
              {spinning ? t('spinning') : `${t('spin')} (${cfg.cost} 🪙)`}
            </button>

            {result && <p className="mt-4 text-center text-lg font-bold text-grove-700">{result}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
