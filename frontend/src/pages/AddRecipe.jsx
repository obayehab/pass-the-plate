import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../context";

export default function AddRecipe() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      // FormData lets us send text fields AND the image file in one request
      const res = await api("/recipes", { method: "POST", form: new FormData(e.target) });
      showToast(res.status === "pending" ? "Sent! A moderator will review your recipe." : "Recipe published!");
      navigate(res.status === "pending" ? "/" : `/recipes/${res.id}`);
    } catch (err) { setError(err.message); }
  }

  return (
    <section className="page narrow">
      <h1>Add your recipe</h1>
      {user.role === "user" && <p>New recipes are checked by a moderator before they go live.</p>}
      <form onSubmit={submit} className="form">
        <label>Title<input name="title" required minLength={3} maxLength={120} /></label>
        <label>Cuisine<input name="cuisine" placeholder="Italian" /></label>
        <label>Diet<input name="diet" placeholder="Vegetarian" /></label>
        <label>Total minutes<input name="minutes" type="number" min="0" max="1000" defaultValue="30" /></label>
        <label>Ingredients (one per line)<textarea name="ingredients" rows={5} required /></label>
        <label>Method (one step per line)<textarea name="steps" rows={5} required /></label>
        <label>Photo (JPG, PNG or WebP, max 2 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-black">Submit recipe</button>
      </form>
    </section>
  );
}
