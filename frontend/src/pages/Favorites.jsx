import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import RecipeCard from "../components/RecipeCard";
import { useApp } from "../context";

export default function Favorites() {
  const { t } = useApp();
  const [items, setItems] = useState(null);
  useEffect(() => { api("/favorites").then((d) => setItems(d.items)); }, []);
  return (
    <section className="page">
      <h1>{t("Your favourites")}</h1>
      {items && items.length === 0 && <p>Nothing saved yet. <Link to="/recipes">Browse recipes</Link> and tap Save.</p>}
      <div className="grid">{items?.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
    </section>
  );
}
