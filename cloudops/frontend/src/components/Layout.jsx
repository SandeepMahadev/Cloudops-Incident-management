import {
  Activity,
  BellRing,
  ChevronDown,
  Cloud,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/Auth";

const links = [
  { to: "/", label: "Overview", Icon: LayoutDashboard },
  { to: "/incidents", label: "Incidents", Icon: BellRing },
  { to: "/monitors", label: "API health", Icon: Activity },
];
export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const page = location.pathname.startsWith("/incidents")
    ? "Incidents"
    : location.pathname.startsWith("/monitors")
      ? "API health"
      : "Overview";
  return (
    <div className="shell">
      {open && (
        <button
          className="overlay"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="primary-navigation"
        className={"sidebar " + (open ? "open" : "")}
      >
        <div className="brand">
          <div className="logo">
            <Cloud size={25} />
          </div>
          <div>
            CloudOps<span>Operations workspace</span>
          </div>
          <button
            className="mobile-close icon-btn"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {links.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="side-status">
            <span className="status-dot" /> Incident operations
          </div>
          <button className="logout" onClick={logout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-btn mobile-menu"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-controls="primary-navigation"
              aria-expanded={open}
            >
              <Menu />
            </button>
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{page}</strong>
          </div>
          <div className="user">
            <div className="avatar">{user.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
            <ChevronDown size={15} className="muted" />
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
