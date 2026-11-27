import { useEffect, useState } from "react";
import { api, fmt, todayISO } from "../api.js";
import BarChart from "../components/BarChart.jsx";
import Icon from "../components/Icon.jsx";
import { StatCard } from "./Dashboard.jsx";

const RANGES = [7, 14, 30];

export default function Steps() {
  const [entries, setEntries] = useState([]);
  const [range, setRange] = useState(14);
  const [form, setForm] = useState({ date: todayISO(), steps: "", note: "" });
  const [preview, setPreview] = useState(null);
  const [goal, setGoal] = useState(10000);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    api(`/steps?days=${range}`).then(setEntries).catch((e) => setError(e.message));
  };
  useEffect(load, [range]);
  useEffect(() => {
    api("/profile").then((p) => setGoal(p.daily_step_goal)).catch(() => {});
  }, []);

  // Live calorie preview while typing
  useEffect(() => {
    const steps = Number(form.steps);
    if (!form.steps || steps < 0 || steps > 150000) {
      setPreview(null);
      return;
    }
    const t = setTimeout(() => {
      api(`/steps/preview?steps=${steps}`).then(setPreview).catch(() => setPreview(null));
    }, 250);
    return () => clearTimeout(t);
  }, [form.steps]);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const entry = await api("/steps", {
        method: "POST",
        body: { date: form.date, steps: Number(form.steps), note: form.note },
      });
      setMsg(`${entry.date}: ${fmt(entry.steps)} steps saved — you burned ${fmt(entry.calories, 1)} kcal.`);
      setForm({ ...form, steps: "", note: "" });
      load();
      setTimeout(() => setMsg(""), 4000);
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this entry?")) return;
    await api(`/steps/${id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    load();
  };

  const edit = (e) => setForm({ date: e.date, steps: String(e.steps), note: e.note });

  // Build chart data covering the whole range (including days without entries)
  const byDate = Object.fromEntries(entries.map((e) => [e.date, e]));
  const chart = [];
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    const iso = d.toISOString().slice(0, 10);
    const e = byDate[iso];
    chart.push({
      label: range <= 7 ? d.toLocaleDateString("en-US", { weekday: "short" }) : String(d.getUTCDate()),
      value: e ? e.steps : 0,
      sub: e ? `${fmt(e.calories, 1)} kcal` : "",
    });
  }

  const totalSteps = entries.reduce((s, e) => s + e.steps, 0);
  const totalCal = entries.reduce((s, e) => s + e.calories, 0);
  const totalKm = entries.reduce((s, e) => s + e.distance_km, 0);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Steps</h1>
          <p className="muted">Log your daily steps and see the calories you burned.</p>
        </div>
      </header>

      <div className="grid steps-layout">
        <form className="card form" onSubmit={save}>
          <h3>Log your steps</h3>
          <label>Date
            <input type="date" value={form.date} max={todayISO()} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label>Steps
            <input type="number" min="0" max="150000" placeholder="e.g. 8500" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} required />
          </label>
          <label>Note <span className="optional">(optional)</span>
            <input value={form.note} maxLength={200} placeholder="Morning walk in the park" onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>

          <div className="preview">
            <div><Icon name="flame" className="c-orange" /><b>{preview ? fmt(preview.calories, 1) : "0"}</b><span>kcal</span></div>
            <div><Icon name="route" className="c-blue" /><b>{preview ? fmt(preview.distance_km, 2) : "0"}</b><span>km</span></div>
          </div>
          <p className="tiny muted">If you already logged this date, the entry will be updated.</p>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}
          <button className="btn btn-primary btn-block">Save steps</button>
        </form>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h3>Activity</h3>
              <div className="seg">
                {RANGES.map((r) => (
                  <button key={r} className={range === r ? "active" : ""} onClick={() => setRange(r)}>{r}d</button>
                ))}
              </div>
            </div>
            <BarChart data={chart} goal={goal} />
          </div>
          <div className="grid stats-grid three">
            <StatCard icon="steps" label={`Steps (${range}d)`} value={fmt(totalSteps)} unit="" />
            <StatCard icon="flame" label="Calories burned" value={fmt(totalCal)} unit=" kcal" tone="orange" />
            <StatCard icon="route" label="Distance" value={fmt(totalKm, 1)} unit=" km" tone="blue" />
          </div>
        </div>
      </div>

      <div className="card">
        <h3>History</h3>
        {entries.length === 0 ? (
          <div className="empty"><Icon name="steps" size={32} /><p>No steps logged in this period yet.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Steps</th><th>Distance</th><th>Calories</th><th>Note</th><th></th></tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</td>
                    <td><b>{fmt(e.steps)}</b> {e.steps >= goal && <span className="tag goal-maintain">goal ✓</span>}</td>
                    <td>{fmt(e.distance_km, 2)} km</td>
                    <td>{fmt(e.calories, 1)} kcal</td>
                    <td className="muted">{e.note || "—"}</td>
                    <td className="row-actions">
                      <button className="icon-btn" title="Edit" onClick={() => edit(e)}><Icon name="edit" size={16} /></button>
                      <button className="icon-btn danger" title="Delete" onClick={() => remove(e.id)}><Icon name="trash" size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
