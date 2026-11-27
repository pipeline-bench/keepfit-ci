import { useEffect, useState } from "react";
import { api, fmt } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import Icon from "../components/Icon.jsx";
import { ACTIVITY } from "./DietPlans.jsx";

function bmiPosition(bmi) {
  // Map BMI 15–40 onto 0–100%
  return Math.max(0, Math.min(100, ((bmi - 15) / 25) * 100));
}

export default function Profile() {
  const { user, upgrade, setUser } = useAuth();
  const [p, setP] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [acc, setAcc] = useState({ username: "", password: "", email: "", full_name: "" });
  const [accMsg, setAccMsg] = useState("");
  const [accErr, setAccErr] = useState("");

  const apply = (data) => {
    setP(data);
    setForm({
      full_name: data.full_name || "",
      height_cm: data.height_cm ?? "",
      weight_kg: data.weight_kg ?? "",
      age: data.age ?? "",
      sex: data.sex || "",
      activity_level: data.activity_level,
      daily_step_goal: data.daily_step_goal,
    });
  };

  useEffect(() => { api("/profile").then(apply).catch((e) => setError(e.message)); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const body = {};
    for (const [k, v] of Object.entries(form)) {
      if (v === "" || v === null) continue;
      body[k] = ["height_cm", "weight_kg"].includes(k) ? Number(v) : ["age", "daily_step_goal"].includes(k) ? parseInt(v, 10) : v;
    }
    try {
      const data = await api("/profile", { method: "PUT", body });
      apply(data);
      if (!user.is_guest) setUser({ ...user, full_name: data.full_name });
      setMsg("Profile saved.");
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const doUpgrade = async (e) => {
    e.preventDefault();
    setAccErr("");
    try {
      await upgrade(acc);
      setAccMsg("Your account is ready! All your guest data has been kept.");
    } catch (err) {
      setAccErr(err.message);
    }
  };

  if (!p) return <div className="splash small"><div className="spinner" /></div>;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="muted">Your body details are used to estimate calories and to prefill diet plans.</p>
        </div>
      </header>

      <div className="grid two">
        <form className="card form" onSubmit={save}>
          <h3>Personal details</h3>
          <label>Full name<input value={form.full_name} onChange={set("full_name")} placeholder="Your name" /></label>
          <div className="row">
            <label>Height (cm)<input type="number" min="80" max="250" step="0.1" value={form.height_cm} onChange={set("height_cm")} /></label>
            <label>Weight (kg)<input type="number" min="25" max="350" step="0.1" value={form.weight_kg} onChange={set("weight_kg")} /></label>
          </div>
          <div className="row">
            <label>Age<input type="number" min="10" max="110" value={form.age} onChange={set("age")} /></label>
            <label>Sex
              <select value={form.sex} onChange={set("sex")}>
                <option value="">Select…</option>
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
          <label>Daily step goal<input type="number" min="500" max="100000" step="500" value={form.daily_step_goal} onChange={set("daily_step_goal")} /></label>
          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}
          <button className="btn btn-primary btn-block">Save profile</button>
        </form>

        <div className="stack">
          <div className="card">
            <h3>Your metrics</h3>
            {p.bmi ? (
              <>
                <div className="bmi-big">
                  <b>{p.bmi}</b>
                  <span className={`tag bmi-${p.bmi_category.split(" ")[0].toLowerCase()}`}>{p.bmi_category}</span>
                </div>
                <div className="bmi-scale">
                  <div className="bmi-marker" style={{ left: `${bmiPosition(p.bmi)}%` }} />
                </div>
                <div className="bmi-legend"><span>Under</span><span>Normal</span><span>Over</span><span>Obese</span></div>
                <div className="metrics compact">
                  <div><span>BMR</span><b>{p.bmr ? `${fmt(p.bmr)} kcal` : "—"}</b><em>at rest</em></div>
                  <div><span>TDEE</span><b>{p.tdee ? `${fmt(p.tdee)} kcal` : "—"}</b><em>with activity</em></div>
                </div>
                {!p.bmr && <p className="tiny muted">Add age and sex to see BMR and TDEE.</p>}
              </>
            ) : (
              <div className="empty"><Icon name="scale" size={32} /><p>Enter height and weight to see your BMI.</p></div>
            )}
          </div>

          {user.is_guest ? (
            <form className="card form accent" onSubmit={doUpgrade}>
              <h3>Create your account</h3>
              <p className="muted">You're a guest. Sign up to keep your steps and diet plans — nothing will be lost.</p>
              {accMsg ? (
                <div className="alert success">{accMsg}</div>
              ) : (
                <>
                  <label>Full name<input value={acc.full_name} onChange={(e) => setAcc({ ...acc, full_name: e.target.value })} /></label>
                  <label>Username<input value={acc.username} onChange={(e) => setAcc({ ...acc, username: e.target.value })} required /></label>
                  <label>Email <span className="optional">(optional)</span><input type="email" value={acc.email} onChange={(e) => setAcc({ ...acc, email: e.target.value })} /></label>
                  <label>Password<input type="password" minLength={6} value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} required /></label>
                  {accErr && <div className="alert error">{accErr}</div>}
                  <button className="btn btn-primary btn-block">Create account</button>
                </>
              )}
            </form>
          ) : (
            <div className="card">
              <h3>Account</h3>
              <div className="metrics compact">
                <div><span>Username</span><b>{user.username}</b></div>
                <div><span>Email</span><b className="sm">{user.email || "—"}</b></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
