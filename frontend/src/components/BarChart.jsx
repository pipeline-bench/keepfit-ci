import { fmt } from "../api.js";

/** Simple responsive bar chart. data: [{label, value, sub}] */
export default function BarChart({ data = [], goal, unit = "steps", height = 190 }) {
  const max = Math.max(goal || 0, ...data.map((d) => d.value), 1) * 1.08;
  return (
    <div className="barchart">
      <div className="plot" style={{ height }}>
        {goal ? (
          <div className="goal-line" style={{ bottom: `${(goal / max) * 100}%` }}>
            <span>Goal {fmt(goal)}</span>
          </div>
        ) : null}
        {data.map((d, i) => {
          const pct = (d.value / max) * 100;
          const hit = goal && d.value >= goal;
          return (
            <div className="bar-col" key={i} title={`${d.label}: ${fmt(d.value)} ${unit}${d.sub ? ` • ${d.sub}` : ""}`}>
              <div className={`bar ${hit ? "hit" : ""}`} style={{ height: `${d.value ? Math.max(pct, 2) : 0}%` }}>
                {d.value > 0 && <span className="bar-val">{d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : fmt(d.value)}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="bar-labels">
        {data.map((d, i) => (
          <div key={i} className="bar-label">{d.label}</div>
        ))}
      </div>
    </div>
  );
}
