import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import RecipeCard from "../components/RecipeCard";
import { useApp } from "../context";

export default function Recipes() {
  const { t } = useApp();
  const [params, setParams] = useSearchParams();      // filters live in the URL: /recipes?cuisine=Italian&page=2
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ cuisines: [], diets: [] });
  const [error, setError] = useState("");
  const q = params.get("q") || "", cuisine = params.get("cuisine") || "", diet = params.get("diet") || "", page = Number(params.get("page") || 1);

  useEffect(() => { api("/recipes/filters").then(setFilters).catch(() => {}); }, []);
  // live search: re-ask the server after every key press (the old list stays on screen until the new one arrives)
  useEffect(() => {
    let stale = false;                                   // ignore an old answer if the user kept typing
    setError("");
    api(`/recipes?${new URLSearchParams({ q, cuisine, diet, page })}`).then((d) => { if (!stale) setData(d); }).catch((e) => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [q, cuisine, diet, page]);

  // change one filter and go back to page 1
  const set = (key, value) => { const p = new URLSearchParams(params); value ? p.set(key, value) : p.delete(key); p.delete("page"); setParams(p); };
  const goTo = (n) => { const p = new URLSearchParams(params); p.set("page", n); setParams(p); window.scrollTo(0, 0); };

  return (
    <section className="page">
      <h1>{t("All recipes")}</h1>
      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <label>{t("Search")}<input type="search" value={q} onChange={(e) => set("q", e.target.value)} placeholder={t("e.g. paneer")} /></label>
        <label>{t("Cuisine")}
          <select value={cuisine} onChange={(e) => set("cuisine", e.target.value)}>
            <option value="">{t("All")}</option>
            {filters.cuisines.map((c) => <option key={c.v} value={c.v}>{t(c.v.trim())} ({c.n})</option>)}
          </select>
        </label>
        <label>{t("Diet")}
          <select value={diet} onChange={(e) => set("diet", e.target.value)}>
            <option value="">{t("All")}</option>
            {filters.diets.map((d) => <option key={d.v} value={d.v}>{t(d.v)} ({d.n})</option>)}
          </select>
        </label>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p>{t("Loading")}</p>}
      {data && (
        <>
          <p className="count">{data.total} {t("recipes")}</p>
          {data.items.length === 0 && <p>{t("No recipes match. Try fewer filters.")}</p>}
          <div className="grid">{data.items.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
          <nav className="pager" aria-label={t("Pages")}>
            <button className="btn btn-small" disabled={page <= 1} onClick={() => goTo(page - 1)}>{t("Previous")}</button>
            <span>{t("Page")} {data.page} {t("of")} {data.pages}</span>
            <button className="btn btn-small" disabled={page >= data.pages} onClick={() => goTo(page + 1)}>{t("Next")}</button>
          </nav>
        </>
      )}
    </section>
  );
}
