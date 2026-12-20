import { lines, stationName } from "@/lib/network";
import type { TrainState } from "@/lib/traffic";

const W = 1000;
const PAD = 60;

export default function LineDiagram({ lineId, trains }: { lineId: string; trains: TrainState[] }) {
  const line = lines.find((l) => l.id === lineId)!;
  const total = line.stops[line.stops.length - 1].km;
  const x = (km: number) => PAD + (km / total) * (W - PAD * 2);
  const live = trains.filter((t) => t.lineId === lineId && t.km !== null);
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} 170`} className="min-w-[760px] w-full" role="img" aria-label={`${line.name} live train positions`}>
        <line x1={PAD} x2={W - PAD} y1={80} y2={80} stroke="#0b4fb3" strokeWidth={6} strokeLinecap="round" />
        {line.stops.map((s) => (
          <g key={s.station}>
            <circle cx={x(s.km)} cy={80} r={s.major ? 8 : 5} fill="#fff" stroke="#10202e" strokeWidth={3} />
            <text x={x(s.km)} y={150} textAnchor="middle" fontSize={13} fontWeight={s.major ? 700 : 400} fill="#10202e">
              {stationName(s.station)}
            </text>
          </g>
        ))}
        {live.map((t) => {
          const cx = x(t.km as number);
          const up = t.dir === 1;
          const cy = up ? 48 : 112;
          const fill = t.delay >= 5 ? "#ffb000" : "#14804a";
          const pts = up
            ? `${cx - 9},${cy - 8} ${cx + 9},${cy} ${cx - 9},${cy + 8}`
            : `${cx + 9},${cy - 8} ${cx - 9},${cy} ${cx + 9},${cy + 8}`;
          return (
            <g key={t.id}>
              <line x1={cx} x2={cx} y1={up ? cy + 8 : cy - 8} y2={80} stroke={fill} strokeWidth={2} />
              <polygon points={pts} fill={fill} />
              <text x={cx} y={up ? cy - 14 : cy + 24} textAnchor="middle" fontSize={12} fontWeight={700} fill="#10202e">{t.id}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
