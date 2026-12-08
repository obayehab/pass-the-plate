import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../context";
import Photo from "../components/Photo";

export default function Recipe() {
  const { id } = useParams();
  const { user, showToast, t, lang } = useApp();
  const navigate = useNavigate();
  const [r, setR] = useState(null);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");

  const load = () => api(`/recipes/${id}`).then(setR).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id, user]);

  async function toggleFavorite() {
    if (!user) return navigate("/login");
    await api(`/favorites/${id}`, { method: r.favorite ? "DELETE" : "PUT" });
    setR({ ...r, favorite: !r.favorite });
  }

  async function sendReview(e) {
    e.preventDefault();
    try {
      await api(`/recipes/${id}/reviews`, { method: "POST", body: { rating: Number(rating), body } });
      setBody(""); showToast(t("Thanks for your review!")); load();
    } catch (err) { showToast(err.message); }
  }

  if (error) return <section className="page"><h1>{error}</h1><Link to="/recipes">{t("Back to recipes")}</Link></section>;
  if (!r) return <section className="page"><p>{t("Loading")}</p></section>;

  return (
    <article className="recipe">
      <div className="recipe-top">
        <Photo src={r.image} alt={r.title} width="420" height="420" />
        {r.image?.startsWith("/dishes/extra/") && <p className="example">{t("Example photo")}</p>}
        <div>
          <h1>{(lang === "ar" && r.title_ar) || r.title}</h1>
          <ul className="chips">
            <li>{t(r.cuisine.trim())}</li><li>{t(r.diet)}</li>{r.minutes > 0 && <li>{r.minutes} {t("min")}</li>}<li>★ {r.rating}</li>
          </ul>
          {r.status !== "approved" && <p className="notice">This recipe is {r.status}. Only you and moderators can see it.</p>}
          {r.description && <p>{r.description}</p>}
          <button className="btn btn-black" aria-pressed={r.favorite} onClick={toggleFavorite}>{r.favorite ? t("♥ Saved") : t("♡ Save recipe")}</button>
        </div>
      </div>

      <div className="recipe-body">
        <section>
          <h2>{t("Ingredients")}</h2>
          <ul className="ingredients">{r.raw_ingredients.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
        <section>
          <h2>{t("Method")}</h2>
          <ol className="steps">{r.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </section>
      </div>

      <section className="reviews">
        <h2>{t("Reviews")} ({r.reviews.length})</h2>
        {user && r.status === "approved" && (
          <form onSubmit={sendReview} className="form">
            <label>{t("Your rating")}
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
              </select>
            </label>
            <label>{t("Comment")}<textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} rows={3} /></label>
            <button className="btn btn-black">{t("Post review")}</button>
          </form>
        )}
        {!user && <p><Link to="/login">{t("Sign in")}</Link> {t("to review this recipe.")}</p>}
        <ul className="review-list">
          {r.reviews.map((v) => <li key={v.id}><strong>{v.name}</strong> · {"★".repeat(v.rating)}<p>{v.body}</p></li>)}
        </ul>
      </section>
    </article>
  );
}
