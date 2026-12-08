import { useApp } from "../context";
// A dish photo, or a grey "No Food Pic" box when the recipe has no photo.
export default function Photo({ src, alt = "", ...props }) {
  const { t } = useApp();
  if (!src) return <div className="nopic" role="img" aria-label={alt ? `${alt}: ${t("No Food Pic")}` : t("No Food Pic")}>{t("No Food Pic")}</div>;
  return <img src={src} alt={alt} {...props} />;
}
