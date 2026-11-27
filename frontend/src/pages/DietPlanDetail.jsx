import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, fmt } from "../api.js";
import Icon from "../components/Icon.jsx";
import { ACTIVITY, GOALS } from "./DietPlans.jsx";

const SLOTS = [
  { key: "breakfast", label: "Breakfast", sub: "Morning", icon: "sun" },
  { key: "lunch", label: "Lunch", sub: "Midday", icon: "cloudSun" },
  { key: "dinner", label: "Dinner", sub: "Evening", icon: "moon" },
];

const BLANK_MEAL = { name: "", items: "", calories: "", protein_g: "", carbs_g: "", fat_g: "" };

function MealForm({ initial, onSave, onCancel, target }) {
  const [m, setM] = useState({ ...BLANK_MEAL, ...initial });
  const [error, setError] = useState("");
  const set = (k) => (e) => setM({ ...m, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await onSave({
        name: m.name,
        items: m.items,
        calories: Number(m.calories || 0),
        protein_g: Number(m.protein_g || 0),
        carbs_g: Number(m.carbs_g || 0),
        fat_g: Number(m.fat_g || 0),
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="meal-form form" onSubmit={submit}>
      <label>Meal name<input value={m.name} onChange={set("name")} placeholder="e.g. Grilled chicken salad" required autoFocus /></label>
      <label>Foods <span className="optional">(one per line)</span>
        <textarea rows={4} value={m.items} onChange={set("items")} placeholder={"Chicken breast - 150 g\nMixed greens - 100 g"} />
      </label>
      <div className="row four">
        <label>kcal<input type="number" min="0" value={m.calories} onChange={set("calories")} placeholder={target ? String(target) : ""} /></label>
        <label>Protein g<input type="number" min="0" step="0.1" value={m.protein_g} onChange={set("protein_g")} /></label>
        <label>Carbs g<input type="number" min="0" step="0.1" value={m.carbs_g} onChange={set("carbs_g")} /></label>
        <label>Fat g<input type="number" min="0" step="0.1" value={m.fat_g} onChange={set("fat_g")} /></label>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary btn-sm">Save meal</button>
      </div>
    </form>
  );
}

function MealCard({ meal, onToggle, onEdit, onDelete }) {
  const lines = (meal.items || "").split("\n").filter(Boolean);
  const portion = lines[0] && /portion/i.test(lines[0]) ? lines.shift() : null;
  return (
    <div className={`meal ${meal.completed ? "done" : ""}`}>
      <div className="meal-top">
        <button className={`checkbox ${meal.completed ? "on" : ""}`} onClick={onToggle} title={meal.completed ? "Mark as not eaten" : "Mark as eaten"}>
          {meal.completed && <Icon name="check" size={14} strokeWidth={3} />}
        </button>
        <h4>{meal.name}</h4>
        <div className="meal-actions">
          <button className="icon-btn" title="Edit" onClick={onEdit}><Icon name="edit" size={15} /></button>
          <button className="icon-btn danger" title="Delete" onClick={onDelete}><Icon name="trash" size={15} /></button>
        </div>
      </div>
      {portion && <div className="portion">{portion}</div>}
      {lines.length > 0 && <ul className="foods">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      <div className="macros">
        <span className="kcal-chip">{fmt(meal.calories)} kcal</span>
        <span>P {fmt(meal.protein_g)}g</span>
        <span>C {fmt(meal.carbs_g)}g</span>
        <span>F {fmt(meal.fat_g)}g</span>
      </div>
    </div>
  );
}

export default function DietPlanDetail() {
  const { id } = useParams();
  const [plan, setPlan] = useState(null);
  const [day, setDay] = useState(1);
  const [editing, setEditing] = useState(null); // {slot} for new, {meal} for edit
  const [error, setError] = useState("");

  const load = () => api(`/diet-plans/${id}`).then(setPlan).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  if (error && !plan) return <div className="page"><div className="alert error">{error}</div><Link to="/diet" className="link">← Back to diet plans</Link></div>;
  if (!plan) return <div className="splash small"><div className="spinner" /></div>;

  const dayMeals = plan.meals.filter((m) => m.day_number === day);
  const total = dayMeals.reduce(
    (t, m) => ({ cal: t.cal + m.calories, p: t.p + m.protein_g, c: t.c + m.carbs_g, f: t.f + m.fat_g, eaten: t.eaten + (m.completed ? m.calories : 0) }),
    { cal: 0, p: 0, c: 0, f: 0, eaten: 0 }
  );
  const pct = Math.min((total.cal / plan.target_calories) * 100, 100);

  const saveNew = async (slot, data) => {
    await api(`/diet-plans/${id}/meals`, { method: "POST", body: { ...data, day_number: day, meal_type: slot } });
    setEditing(null);
    load();
  };
  const saveEdit = async (meal, data) => {
    await api(`/diet-plans/${id}/meals/${meal.id}`, { method: "PATCH", body: data });
    setEditing(null);
    load();
  };
  const toggle = async (meal) => {
    await api(`/diet-plans/${id}/meals/${meal.id}`, { method: "PATCH", body: { completed: !meal.completed } }).catch((e) => setError(e.message));
    load();
  };
  const remove = async (meal) => {
    if (!confirm(`Delete "${meal.name}"?`)) return;
    await api(`/diet-plans/${id}/meals/${meal.id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    load();
  };
  const addDay = () => {
    setPlan({ ...plan, days: plan.days + 1 });
    setDay(plan.days + 1);
  };

  const days = Array.from({ length: plan.days }, (_, i) => i + 1);

  return (
    <div className="page">
      <Link to="/diet" className="back-link"><Icon name="back" size={16} /> All diet plans</Link>
      <header className="page-head">
        <div>
          <h1>{plan.title}</h1>
          <p className="muted">
            {plan.person_name ? `For ${plan.person_name} • ` : ""}{plan.height_cm} cm • {plan.weight_kg} kg • {plan.age} y • {plan.sex === "male" ? "Male" : "Female"} • {ACTIVITY[plan.activity_level]}
          </p>
        </div>
        <button className="btn btn-outline no-print" onClick={() => window.print()}>Print plan</button>
      </header>

      <div className="grid stats-grid">
        <div className="card mini"><span>BMI</span><b>{plan.bmi}</b><em>{plan.bmi_category}</em></div>
        <div className="card mini"><span>Maintenance (TDEE)</span><b>{fmt(plan.tdee)}</b><em>kcal/day</em></div>
        <div className="card mini hl"><span>Daily target</span><b>{fmt(plan.target_calories)}</b><em>{GOALS[plan.goal]}</em></div>
        <div className="card mini"><span>Macro targets</span><b className="sm">P {plan.macro_targets.protein_g}g • C {plan.macro_targets.carbs_g}g • F {plan.macro_targets.fat_g}g</b><em>per day</em></div>
      </div>

      {plan.notes && <div className="alert info"><b>Notes:</b>&nbsp;{plan.notes}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="day-tabs no-print">
        {days.map((d) => (
          <button key={d} className={d === day ? "active" : ""} onClick={() => { setDay(d); setEditing(null); }}>Day {d}</button>
        ))}
        {plan.days < 31 && <button className="add-day" onClick={addDay} title="Add a day"><Icon name="plus" size={16} /></button>}
      </div>

      <div className="card day-summary">
        <div>
          <h3>Day {day} total</h3>
          <p className="muted">{fmt(total.cal)} of {fmt(plan.target_calories)} kcal planned • {fmt(total.eaten)} kcal eaten</p>
        </div>
        <div className="day-bar"><div style={{ width: `${pct}%` }} /></div>
        <div className="macros big">
          <span>Protein <b>{fmt(total.p)}g</b></span>
          <span>Carbs <b>{fmt(total.c)}g</b></span>
          <span>Fat <b>{fmt(total.f)}g</b></span>
        </div>
      </div>

      <div className="grid meals-grid">
        {SLOTS.map((s) => {
          const meals = dayMeals.filter((m) => m.meal_type === s.key);
          const slotTarget = plan.meal_split[s.key];
          const slotCal = meals.reduce((t, m) => t + m.calories, 0);
          return (
            <div className={`card slot slot-${s.key}`} key={s.key}>
              <div className="slot-head">
                <div className="slot-icon"><Icon name={s.icon} /></div>
                <div>
                  <h3>{s.label}</h3>
                  <span className="muted">{s.sub} • target {fmt(slotTarget)} kcal</span>
                </div>
                <span className="slot-kcal">{fmt(slotCal)}</span>
              </div>

              {meals.map((m) =>
                editing?.meal?.id === m.id ? (
                  <MealForm key={m.id} initial={m} target={slotTarget} onSave={(d) => saveEdit(m, d)} onCancel={() => setEditing(null)} />
                ) : (
                  <MealCard key={m.id} meal={m} onToggle={() => toggle(m)} onEdit={() => setEditing({ meal: m })} onDelete={() => remove(m)} />
                )
              )}

              {meals.length === 0 && editing?.slot !== s.key && <p className="muted empty-slot">No meal planned yet.</p>}

              {editing?.slot === s.key ? (
                <MealForm target={slotTarget} onSave={(d) => saveNew(s.key, d)} onCancel={() => setEditing(null)} />
              ) : (
                <button className="btn btn-ghost btn-sm add-meal no-print" onClick={() => setEditing({ slot: s.key })}>
                  <Icon name="plus" size={16} /> Add {s.label.toLowerCase()} item
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="tiny muted center">Calorie and macro values are estimates and not medical advice. Consult a dietitian for clinical needs.</p>
    </div>
  );
}
