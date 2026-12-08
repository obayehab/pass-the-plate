import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../context";

const DEMO = { user: ["user@passtheplate.app", "User#12345"], moderator: ["mod@passtheplate.app", "Mod#12345"], admin: ["admin@passtheplate.app", "Admin#12345"] };

export default function Login() {
  const { setUser, t } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");        // "login" or "register"
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const user = await api(`/auth/${mode}`, { method: "POST", body: form });
      setUser(user);
      navigate("/");
    } catch (err) { setError(err.message); }
  }

  return (
    <section className="page narrow">
      <h1>{mode === "login" ? t("Sign in") : t("Create account")}</h1>
      <form onSubmit={submit} className="form">
        {mode === "register" && <label>{t("Name")}<input name="name" value={form.name} onChange={change} autoComplete="name" required /></label>}
        <label>{t("Email")}<input name="email" type="email" value={form.email} onChange={change} autoComplete="email" required /></label>
        <label>{t("Password")}<input name="password" type="password" value={form.password} onChange={change} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : 1} required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-black">{mode === "login" ? t("Sign in") : t("Sign up")}</button>
      </form>
      <button className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? t("New here? Create an account") : t("Already have an account? Sign in")}
      </button>

      <div className="demo">
        <h2>{t("Demo accounts")}</h2>
        <p>{t("Click one to fill the form, then press Sign in.")}</p>
        <div className="pills">
          {Object.entries(DEMO).map(([role, [email, password]]) => (
            <button key={role} type="button" className="pill" onClick={() => { setMode("login"); setForm({ ...form, email, password }); }}>{role}</button>
          ))}
        </div>
      </div>
    </section>
  );
}
