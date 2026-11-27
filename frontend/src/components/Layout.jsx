import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import Icon from "./Icon.jsx";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: "home" },
  { to: "/steps", label: "Steps", icon: "steps" },
  { to: "/diet", label: "Diet Plans", icon: "diet" },
  { to: "/profile", label: "Profile", icon: "user" },
];

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark"><Icon name="heart" size={18} strokeWidth={2.2} /></span>
      <span>Keep<b>Fit</b></span>
    </div>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const doLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Logo />
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon name={n.icon} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{(user?.full_name || user?.username || "?").charAt(0).toUpperCase()}</div>
            <div>
              <div className="user-name">{user?.full_name || user?.username}</div>
              <div className="user-sub">{user?.is_guest ? "Guest session" : "Member"}</div>
            </div>
          </div>
          <button className="nav-link logout" onClick={doLogout}>
            <Icon name="logout" /> {user?.is_guest ? "Exit guest mode" : "Log out"}
          </button>
        </div>
      </aside>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <main className="main">
        <div className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <Logo />
        </div>
        {user?.is_guest && (
          <div className="guest-banner">
            <span>You are using Keep Fit as a <b>guest</b>. Create an account to keep your data safe.</span>
            <NavLink to="/profile" className="btn btn-sm btn-light">Create account</NavLink>
          </div>
        )}
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
