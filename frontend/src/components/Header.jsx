import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../context";

export default function Header() {
  const { user, setUser, showToast, lang, setLang, t } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);           // mobile menu
  const [notes, setNotes] = useState({ items: [], unread: 0 });
  const [showNotes, setShowNotes] = useState(false);
  const staff = user && ["moderator", "admin"].includes(user.role);

  // load notifications + listen for new ones over a WebSocket (live updates)
  useEffect(() => {
    if (!user) return setNotes({ items: [], unread: 0 });
    api("/notifications").then(setNotes).catch(() => {});
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
    ws.onmessage = (e) => {
      const n = JSON.parse(e.data);
      setNotes((old) => ({ items: [n, ...old.items], unread: old.unread + 1 }));
      showToast(n.text);
    };
    return () => ws.close();
  }, [user]);

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
    navigate("/");
  }

  async function openNotes() {
    setShowNotes(!showNotes);
    if (notes.unread) { await api("/notifications/read", { method: "POST" }); setNotes({ ...notes, unread: 0 }); }
  }

  return (
    <header className="header">
      <Link to="/" className="logo" aria-label={t("Pass The Plate home")}><img src="/logo-sm.png" alt="Pass The Plate" width="96" height="60" /></Link>

      <button className="menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{t("Menu")}</button>

      <nav id="nav" className={open ? "nav open" : "nav"} onClick={() => setOpen(false)}>
        <NavLink to="/recipes">{t("Recipes")}</NavLink>
        {user && <NavLink to="/favorites">{t("Favourites")}</NavLink>}
        {user && <NavLink to="/add">{t("Add recipe")}</NavLink>}
        {staff && <NavLink to="/dashboard">{t("Dashboard")}</NavLink>}
      </nav>

      <div className="header-right">
        {user && (
          <div className="bell-wrap">
            <button className="bell" onClick={openNotes} aria-label={`${t("Notifications")}: ${notes.unread}`} aria-expanded={showNotes}>
              🔔{notes.unread > 0 && <span className="badge">{notes.unread}</span>}
            </button>
            {showNotes && (
              <ul className="notes">
                {notes.items.length === 0 && <li>{t("No notifications yet")}</li>}
                {notes.items.map((n) => (
                  <li key={n.id}>{n.link ? <Link to={n.link} onClick={() => setShowNotes(false)}>{n.text}</Link> : n.text}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <button className="btn btn-small btn-ghost" lang={lang === "ar" ? "en" : "ar"} title={t("Language")} onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          {lang === "ar" ? "English" : "العربية"}
        </button>
        {user ? <button className="btn btn-small" onClick={logout}>{t("Sign out")}</button> : <Link className="btn btn-small" to="/login">{t("Sign in")}</Link>}
      </div>
    </header>
  );
}
