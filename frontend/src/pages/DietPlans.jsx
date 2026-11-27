import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, fmt } from "../api.js";
import Icon from "../components/Icon.jsx";

export const ACTIVITY = {
  sedentary: "Sedentary (little or no exercise)",
  light: "Lightly active (1–3 days/week)",
  moderate: "Moderately active (3–5 days/week)",
  active: "Very active (6–7 days/week)",
  extra: "Extra active (athlete / physical job)",
};
export const GOALS = { lose: "Lose weight", maintain: "Maintain weight", gain: "Gain weight" };

const EMPTY = {
  person_name: "", title: "", height_cm: "", weight_kg: "", age: "", sex: "male",
  activity_level: "light", goal: "maintain", days: 7, mode: "auto", vegetarian: false, notes: "",
};

export default function DietPlans() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [forSelf, setForSelf] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api("/diet-plans").then(setPlans).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    api("/profile").then((p) => {
      setForm((f) => ({
        ...f,
        height_cm: p.height_cm ?? "",
        weight_kg: p.weight_kg ?? "",
        age: p.age ?? "",
        sex: p.sex || "male",
        activity_level: p.activity_level || "light",
      }));
    }).catch(() => {});
  }, []);

  // Live metric preview
  useEffect(() => {
    const { height_cm, weight_kg, age, sex, activity_level, goal } = form;
    if (!height_cm || !weight_kg || !age) {
      setMetrics(null);
      return;
    }
    const t = setTimeout(() => {
      api("/profile/metrics", {
        method: "POST",
        body: { height_cm: Number(height_cm), weight_kg: Number(weight_kg), age: Number(age), sex, activity_level, goal },
      }).then(setMetrics).catch(() => setMetrics(null));
    }, 300);
    return () => clearTimeout(t);
  }, [form.height_cm, form.weight_kg, form.age, form.sex, form.activity_level, form.goal]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const plan = await api("/diet-plans", {
        method: "POST",
        body: {
          ...form,
          person_name: forSelf ? "" : form.person_name,
          height_cm: Number(form.height_cm),
          weight_kg: Number(form.weight_kg),
          age: Number(form.age),
          days: Number(form.days),
        },
      });
      navigate(`/diet/${plan.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this diet plan?")) return;
    await api(`/diet-plans/${id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    load();
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Diet Plans</h1>
          <p className="muted">Enter height and weight, pick a goal, and get a daily program with breakfast, lunch and dinner.</p>
        </div>
      </header>

      <div className="grid diet-layout">
        <form className="card form" onSubmit={create}>
          <h3>New diet program</h3>

          <div className="seg wide">
            <button type="button" className={forSelf ? "active" : ""} onClick={() => setForSelf(true)}>For me</button>
            <button type="button" className={!forSelf ? "active" : ""} onClick={() => setForSelf(false)}>For someone else</button>
          </div>

          {!forSelf && (
            <label>Person's name
              <input value={form.person_name} onChange={set("person_name")} placeholder="e.g. Ahmet Yilmaz" required />
            </label>
          )}

          <div className="row">
            <label>Height (cm)<input type="number" min="80" max="250" step="0.1" value={form.height_cm} onChange={set("height_cm")} required /></label>
            <label>Weight (kg)<input type="number" min="25" max="350" step="0.1" value={form.weight_kg} onChange={set("weight_kg")} required /></label>
          </div>
          <div className="row">
            <label>Age<input type="number" min="10" max="110" value={form.age} onChange={set("age")} required /></label>
            <label>Sex
              <select value={form.sex} onChange={set("sex")}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
          </div>
          <label>Activity level
            <select value={form.activity_level} onChange={set("activity_level")}>
              {Object.entries(ACTIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Goal</label>
          <div className="goal-pick">
            {Object.entries(GOALS).map(([k, v]) => (
              <button type="button" key={k} className={`goal-opt ${form.goal === k ? "active" : ""}`} onClick={() => setForm({ ...form, goal: k })}>{v}</button>
            ))}
          </div>
          <div className="row">
            <label>Number of days
              <select value={form.days} onChange={set("days")}>
                {[1, 3, 5, 7, 10,14,21].map((d) => <option key={d} value={d}>{d} {d === 1 ? "day" : "days"}</option>)}
              </select>
            </label>
            <label>How to fill meals
              <select value={form.mode} onChange={set("mode")}>
                <option value="auto">Suggest meals for me</option>
                <option value="manual">I'll write the meals</option>
              </select>
            </label>
          </div>
          {form.mode === "auto" && (
            <label className="check"><input type="checkbox" checked={form.vegetarian} onChange={set("vegetarian")} /> Vegetarian meals only</label>
          )}
          <label>Plan title <span className="optional">(optional)</span>
            <input value={form.title} onChange={set("title")} placeholder="Generated automatically if empty" />
          </label>
          <label>Notes <span className="optional">(optional)</span>
            <textarea rows={2} value={form.notes} onChange={set("notes")} placeholder="Allergies, preferences, water intake..." />
          </label>

          {metrics && (
            <div className="metric-preview">
              <div><span>BMI</span><b>{metrics.bmi}</b><em>{metrics.bmi_category}</em></div>
              <div><span>Maintenance</span><b>{fmt(metrics.tdee)}</b><em>kcal/day</em></div>
              <div className="hl"><span>Target</span><b>{fmt(metrics.target_calories)}</b><em>kcal/day</em></div>
            </div>
          )}

          {error && <div className="alert error">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Creating..." : "Create diet program"}</button>
        </form>

        <div className="stack">
          {plans.length === 0 ? (
            <div className="card empty big">
              <Icon name="diet" size={40} />
              <h3>No diet plans yet</h3>
              <p className="muted">Fill in the form to create your first program. You can edit every meal afterwards.</p>
            </div>
          ) : (
            plans.map((p) => (
              <div className="card plan-card" key={p.id}>
                <Link to={`/diet/${p.id}`} className="plan-main">
                  <div className="plan-icon"><Icon name="diet" /></div>
                  <div>
                    <h3>{p.title}</h3>
                    <p className="muted">
                      {p.person_name ? `For ${p.person_name} • ` : ""}{p.days} {p.days === 1 ? "day" : "days"} • {p.meal_count} meals • BMI {p.bmi}
                    </p>
                  </div>
                </Link>
                <div className="plan-side">
                  <div className="kcal"><b>{fmt(p.target_calories)}</b><span>kcal/day</span></div>
                  <span className={`tag goal-${p.goal}`}>{GOALS[p.goal]}</span>
                  <button className="icon-btn danger" title="Delete plan" onClick={() => remove(p.id)}><Icon name="trash" size={16} /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
