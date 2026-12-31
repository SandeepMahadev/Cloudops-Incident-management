import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BellRing,
  Cloud,
  ShieldCheck,
} from "lucide-react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/Auth";
import { ErrorMessage } from "../components/Ui";

export default function Login() {
  const { user, signIn } = useAuth();
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  function field(e) {
    setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(
        register ? form : { email: form.email, password: form.password },
        register,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-screen">
      <section className="auth-panel">
        <div className="brand">
          <div className="logo">
            <Cloud size={25} />
          </div>
          CloudOps
        </div>
        <div className="auth-intro">
          <div className="eyebrow">INCIDENT OPERATIONS</div>
          <h1>Keep your services running.</h1>
          <p>
            One workspace to track outages, coordinate resolution and understand
            service health.
          </p>
          <div className="feature">
            <BellRing />
            Centralized incident management
          </div>
          <div className="feature">
            <Activity />
            Automated API health checks
          </div>
          <div className="feature">
            <ShieldCheck />
            Role-based access control
          </div>
        </div>
        <small>CloudOps · MERN application</small>
      </section>
      <section className="auth-form">
        <form onSubmit={submit}>
          <h1>{register ? "Create an account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Register as a developer to report and track incidents."
              : "Sign in to your operations workspace."}
          </p>
          <ErrorMessage error={error} />
          {register && (
            <label>
              Full name
              <input
                name="name"
                value={form.name}
                onChange={field}
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={field}
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={field}
              required
              minLength={register ? 8 : undefined}
              autoComplete={register ? "new-password" : "current-password"}
              placeholder="Enter password"
            />
          </label>
          <button className="btn primary full" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>
          <div className="switch-auth">
            {register ? "Already have an account?" : "New to CloudOps?"}{" "}
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Sign in" : "Register"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
