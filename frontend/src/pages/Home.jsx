import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { AISLES, ALL, emojiFor, isPicture, spriteFor } from "../ingredients";
import { matches } from "../i18n";
import { useApp } from "../context";
import Wave from "../components/Wave";
import RecipeCard from "../components/RecipeCard";

export default function Home() {
  const { t, lang } = useApp();
  const [aisle, setAisle] = useState("All");        // which group of ingredients is shown
  const [picked, setPicked] = useState([]);         // ingredients the user ticked
  const [results, setResults] = useState(null);     // null = not searched yet
  const [exact, setExact] = useState(true);         // false = no perfect match, showing the closest recipes
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");          // text typed in the "search all ingredients" box
  const [found, setFound] = useState([]);            // ingredients matching that text
  const [top, setTop] = useState([]);
  const [cuisines, setCuisines] = useState([]);
  const resultsRef = useRef(null);

  useEffect(() => {
    api("/recipes").then((d) => setTop(d.items.slice(0, 4))).catch(() => {});
    api("/recipes/filters").then((d) => setCuisines(d.cuisines.slice(0, 10))).catch(() => {});
  }, []);

  // live search: the tiles are filtered on every key press; ingredients that have no tile come from the server
  useEffect(() => {
    if (search.trim().length < 2) return setFound([]);
    let stale = false;                                   // ignore an old answer if the user kept typing
    api(`/ingredients?q=${encodeURIComponent(search.trim())}`).then((d) => { if (!stale) setFound(d.items.filter((f) => !ALL.includes(f.name))); }).catch(() => {});
    return () => { stale = true; };
  }, [search]);

  const searching = search.trim() !== "";
  const shown = (searching || aisle === "All" ? ALL : AISLES[aisle]).filter((n) => matches(n, search, lang));
  const toggle = (name) => setPicked(picked.includes(name) ? picked.filter((p) => p !== name) : [...picked, name]);

  async function findRecipes() {
    setLoading(true); setError("");
    try {
      const data = await api("/recommend", { method: "POST", body: { ingredients: picked } });
      setResults(data.items);
      setExact(data.exact);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  return (
    <>
      {/* 1. HERO */}
      <section className="hero">
        <div className="hero-text">
          <h1>{t("What's in your kitchen?")}</h1>
          <p>{t("Tick the ingredients you already have. We pass you recipes you can cook right now.")}</p>
          <a href="#finder" className="btn btn-black">{t("Find my recipes")}</a>
        </div>
        <div className="hero-dishes" aria-hidden="true">
          <img src="/dishes/1.webp" alt="" className="d1" />
          <img src="/dishes/9.webp" alt="" className="d2" />
          <img src="/dishes/10.webp" alt="" className="d3" />
        </div>
      </section>
      <Wave color="var(--cream)" />

      {/* 2. INGREDIENT FINDER */}
      <section className="finder" id="finder">
        <h2>{t("Pick your ingredients")}</h2>
        <label className="ing-search">{t("Search ingredients")}
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("e.g. mushroom, tomato, jaggery")} />
        </label>
        <div className="pills" role="group" aria-label={t("Ingredient groups")}>
          {["All", ...Object.keys(AISLES)].map((a) => (
            <button key={a} className={a === aisle ? "pill on" : "pill"} aria-pressed={a === aisle && !searching} onClick={() => { setSearch(""); setAisle(a); }}>{t(a)}</button>
          ))}
        </div>

        {found.length > 0 && (
          <ul className="pills found">
            {found.map((f) => (
              <li key={f.name}><button className={picked.includes(f.name) ? "pill on" : "pill"} aria-pressed={picked.includes(f.name)} onClick={() => toggle(f.name)}>{f.name} ({f.recipes})</button></li>
            ))}
          </ul>
        )}

        {searching && shown.length === 0 && found.length === 0 && <p>{t("No ingredient matches")}</p>}
        <ul className="ing-grid">
          {shown.map((name) => (
            <li key={name}>
              <button className={picked.includes(name) ? "ing on" : "ing"} aria-pressed={picked.includes(name)} onClick={() => toggle(name)}>
                {isPicture(name) ? <img src={spriteFor(name)} alt="" width="64" height="64" loading="lazy" /> : <span className="emoji" aria-hidden="true">{emojiFor(name)}</span>}
                <span>{t(name)}</span>
              </button>
            </li>
          ))}
        </ul>

        {picked.length > 0 && (
          <ul className="pills picked" aria-label={t("Selected ingredients")}>
            {picked.map((p) => <li key={p}><button className="pill on" onClick={() => toggle(p)} aria-label={`${t("Remove")} ${t(p)}`}>{t(p)} ×</button></li>)}
          </ul>
        )}
        <div className="tray">
          <p><strong>{picked.length}</strong> {t("selected")}{picked.length > 0 && <button className="link" onClick={() => setPicked([])}>{t("Clear")}</button>}</p>
          <button className="btn btn-black" disabled={picked.length === 0 || loading} onClick={findRecipes}>
            {loading ? t("Searching…") : t("Show recipes")}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {/* 3. RESULTS: exact matches, or (if there are none) the closest recipes */}
      {results && (
        <section className="results" ref={resultsRef} aria-live="polite">
          {results.length === 0 && <><h2>{t("No match")}</h2><p>{t("None of our recipes uses what you picked. Try other ingredients.")}</p></>}
          {results.length > 0 && exact && <h2>{t("Recipes with all your ingredients")}</h2>}
          {results.length > 0 && !exact && (
            <>
              <h2>{t("Closest recipes")}</h2>
              <p>{t("No recipe uses all your ingredients and misses 1 or fewer. These use the most of what you picked.")}</p>
            </>
          )}
          <div className="grid">{results.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
        </section>
      )}

      {/* 4. CUISINES */}
      <section className="band-yellow">
        <h2>{t("Hungry for something?")}</h2>
        <div className="pills">
          {cuisines.map((c) => <Link key={c.v} className="pill" to={`/recipes?cuisine=${encodeURIComponent(c.v)}`}>{c.v}</Link>)}
        </div>
      </section>
      <Wave color="var(--cream)" />

      {/* 5. TOP RATED */}
      <section className="top">
        <h2>{t("Top rated")}</h2>
        <div className="grid">{top.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
        <Link to="/recipes" className="btn btn-black center">{t("See all recipes")}</Link>
      </section>
    </>
  );
}
