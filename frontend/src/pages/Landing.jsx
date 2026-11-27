import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import Icon from "../components/Icon.jsx";
import { Logo } from "../components/Layout.jsx";

const FEATURES = [
  { icon: "steps", title: "Track daily steps", text: "Log your steps every day and watch your progress grow." },
  { icon: "flame", title: "See calories burned", text: "Steps are turned into distance and calories using your height and weight." },
  { icon: "diet", title: "Personal diet plans", text: "Breakfast, lunch and dinner programs built from height, weight and goal." },
];

export default function Landing() {
  const { login, register, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ username: "", password: "", email: "", full_name: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async (fn) => {
    setError("");
    setBusy(true);
    try {
      await fn();
      navigate("/dashboard");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(() => (tab === "login" ? login(form.username, form.password) : register(form)));
  };

  return (
    <div className="landing">
      <section className="hero">
        <Logo />
        <div className="hero-copy">
          <span className="pill"><Icon name="bolt" size={14} /> Your daily health companion</span>
          <h1>Move more.<br />Eat smarter.<br /><span className="grad-text">Keep fit.</span></h1>
          <p>Track your steps, see how many calories you burn, and follow a diet program made for your body and your goals.</p>
        </div>
        <div className="features">
          {FEATURES.map((f) => (
            <div className="feature" key={f.title}>
              <div className="feature-icon"><Icon name={f.icon} /></div>
              <div>
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="auth-side">
        <div className="auth-card">
          <h2>{tab === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="muted">{tab === "login" ? "Log in to continue your journey." : "It only takes a minute."}</p>

          <div className="tabs">
            <button className={tab === "login" ? "active" : ""} onClick={() => { setTab("login"); setError(""); }}>Log in</button>
            <button className={tab === "register" ? "active" : ""} onClick={() => { setTab("register"); setError(""); }}>Sign up</button>
          </div>

          <form onSubmit={submit} className="form">
            {tab === "register" && (
              <label>Full name
                <input value={form.full_name} onChange={set("full_name")} placeholder="Jane Doe" />
              </label>
            )}
            <label>{tab === "login" ? "Username or email" : "Username"}
              <input value={form.username} onChange={set("username")} placeholder={tab === "login" ? "janedoe or jane@example.com" : "janedoe"} required autoComplete="username" />
            </label>
            {tab === "register" && (
              <label>Email <span className="optional">(optional)</span>
                <input type="email" value={form.email} onChange={set("email")} placeholder="jane@example.com" />
              </label>
            )}
            <label>Password
              <input type="password" value={form.password} onChange={set("password")} placeholder="At least 6 characters" required minLength={tab === "register" ? 6 : undefined} autoComplete={tab === "login" ? "current-password" : "new-password"} />
            </label>
            {error && <div className="alert error">{error}</div>}
            <button className="btn btn-primary btn-block" disabled={busy}>
              {busy ? "Please wait..." : tab === "login" ? "Log in" : "Create account"}
            </button>
          </form>

          <div className="divider"><span>or</span></div>
          <button className="btn btn-outline btn-block" disabled={busy} onClick={() => run(continueAsGuest)}>
            <Icon name="user" size={18} /> Continue as guest
          </button>
          <p className="tiny muted center">Guest mode lets you try everything. You can create an account later and keep your data.</p>
        </div>
      </section>
    </div>
  );
}
