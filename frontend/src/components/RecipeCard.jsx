// A coloured tile with the dish photo on top: used on the home page, recipe list and favourites.
import { Link } from "react-router-dom";
import Photo from "./Photo";
import { useApp } from "../context";

const COLORS = ["tile-yellow", "tile-orange", "tile-green", "tile-mint"];   // same recipe always gets the same colour

export default function RecipeCard({ recipe }) {
  const { t, lang } = useApp();
  const { id, title, title_ar, cuisine, minutes, rating, image, score, used, missing } = recipe;
  return (
    <Link to={`/recipes/${id}`} className={`tile ${COLORS[id % COLORS.length]}`}>
      <Photo src={image} loading="lazy" width="300" height="300" />
      {image?.startsWith("/dishes/extra/") && <p className="example">{t("Example photo")}</p>}
      <h3>{(lang === "ar" && title_ar) || title}</h3>
      <p className="tile-meta">
        {t(cuisine.trim())}{minutes ? ` · ${minutes} ${t("min")}` : ""} · ★ {rating}
      </p>
      {used && (
        <p className="tile-match">
          <strong>{t("Uses")} {used.map(t).join(", ")}</strong>
          <span> · {missing.length === 0 ? t("you have everything") : `${t("missing")} ${missing.map(t).join(", ")}`}</span>
        </p>
      )}
    </Link>
  );
}
