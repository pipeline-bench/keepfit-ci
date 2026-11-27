import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, fmt, todayISO } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import BarChart from "../components/BarChart.jsx";
import Icon from "../components/Icon.jsx";
import ProgressRing from "../components/ProgressRing.jsx";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function StatCard({ icon, label, value, unit, tone = "brand" }) {
  return (
    <div className="card stat">
      <div className={`stat-icon tone-${tone}`}><Icon name={icon} /></div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}<span>{unit}</span></div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [profile, setProfile] = useState(null);
  const [plans, setPlans] = useState([]);
  const [quick, setQuick] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    api("/steps/summary").then(setSummary).catch((e) => setError(e.message));
    api("/profile").then(setProfile).catch(() => {});
    api("/diet-plans").then(setPlans).catch(() => {});
  };
  useEffect(load, []);

  const addToday = async (e) => {
    e.preventDefault();
    if (!quick) return;
    setError("");
    try {
      const entry = await api("/steps", { method: "POST", body: { date: todayISO(), steps: Number(quick) } });
      setMsg(`Saved ${fmt(entry.steps)} steps • ${fmt(entry.calories, 1)} kcal burned`);
      setQuick("");
      load();
      setTimeout(() => setMsg(""), 3500);
    } catch (err) {
      setError(err.message);
    }
  };

  const name = user?.is_guest ? "there" : (user?.full_name || user?.username || "").split(" ")[0];
  const needsProfile = profile && (!profile.height_cm || !profile.weight_kg);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{greeting()}, {name} 👋</h1>
          <p className="muted">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <Link to="/steps" className="btn btn-primary"><Icon name="plus" size={18} /> Log steps</Link>
      </header>

      {needsProfile && (
        <div className="alert info">
          <Icon name="scale" /> Add your height and weight in your <Link to="/profile">profile</Link> for accurate calorie estimates. Until then we use 170 cm / 70 kg.
        </div>
      )}
      {error && <div className="alert error">{error}</div>}

      {summary && (
        <>
          <div className="grid hero-grid">
            <div className="card today-card">
              <ProgressRing value={summary.goal_progress}>
                <div className="ring-num">{fmt(summary.today_steps)}</div>
                <div className="ring-sub">of {fmt(summary.daily_goal)} steps</div>
              </ProgressRing>
              <div className="today-side">
                <h3>Today</h3>
                <div className="today-stats">
                  <div><Icon name="flame" className="c-orange" /><b>{fmt(summary.today_calories, 1)}</b><span>kcal burned</span></div>
                  <div><Icon name="route" className="c-blue" /><b>{fmt(summary.today_distance_km, 2)}</b><span>km walked</span></div>
                  <div><Icon name="trophy" className="c-purple" /><b>{summary.goal_progress}%</b><span>of daily goal</span></div>
                </div>
                <form className="quick-add" onSubmit={addToday}>
                  <input type="number" min="0" max="150000" placeholder="Today's steps" value={quick} onChange={(e) => setQuick(e.target.value)} />
                  <button className="btn btn-primary">Save</button>
                </form>
                {msg && <div className="alert success slim">{msg}</div>}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Last 7 days</h3>
                <Link to="/steps" className="link">View all</Link>
              </div>
              <BarChart
                data={summary.last_7_days.map((d) => ({ label: d.label, value: d.steps, sub: `${fmt(d.calories, 1)} kcal` }))}
                goal={summary.daily_goal}
              />
            </div>
          </div>

          <div className="grid stats-grid">
            <StatCard icon="steps" label="This week" value={fmt(summary.week_steps)} unit=" steps" />
            <StatCard icon="flame" label="Weekly calories" value={fmt(summary.week_calories)} unit=" kcal" tone="orange" />
            <StatCard icon="bolt" label="Goal streak" value={summary.streak_days} unit={summary.streak_days === 1 ? " day" : " days"} tone="purple" />
            <StatCard icon="trophy" label="Best day" value={summary.best_day ? fmt(summary.best_day.steps) : "—"} unit={summary.best_day ? " steps" : ""} tone="blue" />
          </div>
        </>
      )}

      <div className="grid two">
        <div className="card">
          <div className="card-head">
            <h3>Your diet plans</h3>
            <Link to="/diet" className="link">Manage</Link>
          </div>
          {plans.length === 0 ? (
            <div className="empty">
              <Icon name="diet" size={32} />
              <p>No diet plan yet. Create one based on your height, weight and goal.</p>
              <Link to="/diet" className="btn btn-outline btn-sm">Create a plan</Link>
            </div>
          ) : (
            <ul className="plan-mini">
              {plans.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link to={`/diet/${p.id}`}>
                    <div>
                      <b>{p.title}</b>
                      <span className="muted">{p.days} days • {fmt(p.target_calories)} kcal/day</span>
                    </div>
                    <span className={`tag goal-${p.goal}`}>{p.goal}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-head"><h3>Body metrics</h3><Link to="/profile" className="link">Edit</Link></div>
          {profile?.bmi ? (
            <div className="metrics">
              <div><span>BMI</span><b>{profile.bmi}</b><em>{profile.bmi_category}</em></div>
              <div><span>Weight</span><b>{profile.weight_kg} kg</b><em>Height {profile.height_cm} cm</em></div>
              <div><span>Daily energy</span><b>{profile.tdee ? `${fmt(profile.tdee)} kcal` : "—"}</b><em>{profile.tdee ? "Maintenance (TDEE)" : "Add age & sex"}</em></div>
            </div>
          ) : (
            <div className="empty">
              <Icon name="scale" size={32} />
              <p>Add your body details to see BMI and daily energy needs.</p>
              <Link to="/profile" className="btn btn-outline btn-sm">Complete profile</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
