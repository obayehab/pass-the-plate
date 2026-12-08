import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../context";

// A bar chart made of plain <div>s: the width of each bar is value / biggest value.
function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="chart">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="empty">Nothing yet</p>}
      <ul>
        {rows.map((r) => (
          <li key={r.label}>
            <span className="bar-label">{r.label}</span>
            <span className="bar" style={{ width: `${(r.value / max) * 100}%` }} />
            <span className="bar-value">{r.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const { user, showToast } = useApp();
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [users, setUsers] = useState([]);
  const isAdmin = user.role === "admin";

  const load = () => {
    api("/admin/stats").then(setStats);
    api("/recipes?status=pending").then((d) => setPending(d.items));
    if (isAdmin) api("/admin/users").then((d) => setUsers(d.items));
  };
  useEffect(load, []);

  const review = async (id, status) => { await api(`/recipes/${id}/status`, { method: "PATCH", body: { status } }); showToast(`Recipe ${status}`); load(); };
  const changeRole = async (id, role) => { await api(`/admin/users/${id}/role`, { method: "PATCH", body: { role } }); showToast("Role updated"); load(); };
  const report = async () => { await api("/admin/report", { method: "POST" }); showToast("Report is being made. We will notify you."); };

  if (!stats) return <section className="page"><p>Loading…</p></section>;
  const t = stats.totals;

  return (
    <section className="page">
      <h1>Dashboard</h1>
      <ul className="stats">
        {[["Users", t.users], ["Recipes", t.recipes], ["Waiting for review", t.pending], ["Favourites", t.favorites], ["Reviews", t.reviews]].map(([label, n]) => (
          <li key={label}><strong>{n}</strong><span>{label}</span></li>
        ))}
      </ul>

      <div className="charts">
        <Bars title="Recipes by cuisine" rows={stats.byCuisine} />
        <Bars title="Recipes by diet" rows={stats.byDiet} />
        <Bars title="Most saved recipes" rows={stats.topFavorites} />
      </div>

      <h2>Waiting for review</h2>
      {pending.length === 0 && <p>Nothing to review. 🎉</p>}
      <ul className="rows">
        {pending.map((p) => (
          <li key={p.id}>
            <Link to={`/recipes/${p.id}`}>{p.title}</Link>
            <span>
              <button className="btn btn-small" onClick={() => review(p.id, "approved")}>Approve</button>{" "}
              <button className="btn btn-small btn-ghost" onClick={() => review(p.id, "rejected")}>Reject</button>
            </span>
          </li>
        ))}
      </ul>

      {isAdmin && (
        <>
          <h2>Users</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td><td>{u.email}</td>
                    <td>
                      <select aria-label={`Role of ${u.name}`} value={u.role} disabled={u.id === user.id} onChange={(e) => changeRole(u.id, e.target.value)}>
                        <option>user</option><option>moderator</option><option>admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2>Report</h2>
          <button className="btn btn-black" onClick={report}>Create CSV report</button>
        </>
      )}
    </section>
  );
}
