"""Pass The Plate – machine-learning service (FastAPI + scikit-learn).
Model 1  TF-IDF ingredient matcher  -> /recommend    (which recipes can I cook with what I have?)
Model 2  Logistic regression        -> /predict-diet (vegetarian or not, from the ingredients)"""
import json, pathlib
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

RECIPES = json.loads((pathlib.Path(__file__).parent.parent / "data" / "recipes.json").read_text(encoding="utf-8"))
STAPLES = {"salt", "black pepper", "olive oil", "sunflower oil", "sugar"}   # assumed to be in every kitchen
MAX_MISSING = 1                                                              # a recipe may miss at most 1 thing

# ---- Model 1: TF-IDF gives every ingredient a weight (rare = high, common = low).
docs = [",".join(r["keys"]) for r in RECIPES]
tfidf = TfidfVectorizer(tokenizer=lambda t: t.split(","), token_pattern=None, lowercase=False)
matrix = tfidf.fit_transform(docs).toarray()                # recipes x ingredients
weight = dict(zip(tfidf.get_feature_names_out(), tfidf.idf_))

def rank(picked, limit=24):
    """Returns (exact, recipes).
    exact=True : recipes that use ALL picked ingredients and miss at most 1 other thing (fewest missing first).
    exact=False: nothing matched that well, so the closest recipes (use the most picked ingredients, miss the fewest)."""
    have = set(picked) | STAPLES
    required = [p for p in picked if p not in STAPLES] or picked      # salt alone should not match every recipe
    out = []
    for r in RECIPES:
        mains = [k for k in r["keys"] if k not in STAPLES]
        used = [k for k in required if k in r["keys"]]
        if not used:
            continue                                                  # uses nothing you picked
        missing = [k for k in mains if k not in have]
        got = sum(weight[k] for k in mains if k in have)              # TF-IDF weighted share of the recipe you already have
        total = sum(weight[k] for k in mains)
        out.append({"id": r["id"], "score": round(float(got / total), 3) if total else 0, "used": used, "missing": missing,
                    "photo": r["image"] is not None})
    gap = lambda x: len(x["missing"])
    exact = [x for x in out if len(x["used"]) == len(required) and gap(x) <= MAX_MISSING]
    if exact:                                                         # fewest missing first, then recipes with a photo, then best score
        return True, sorted(exact, key=lambda x: (gap(x), not x["photo"], -x["score"], x["id"]))[:limit]
    return False, sorted(out, key=lambda x: (-len(x["used"]), gap(x), not x["photo"], -x["score"], x["id"]))[:12]

# ---- Model 2: guess vegetarian / non-vegetarian from the ingredients (trained at start-up in a few seconds).
y = np.array(["Vegetarian" if "Veg" in r["diet"] and "Non" not in r["diet"] else "Non-vegetarian" for r in RECIPES])
vec = TfidfVectorizer(tokenizer=lambda t: t.split(","), token_pattern=None, lowercase=False)
X = vec.fit_transform(docs)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=1, stratify=y)
clf = LogisticRegression(max_iter=500, class_weight="balanced").fit(Xtr, ytr)
ACCURACY = round(float(clf.score(Xte, yte)), 3)

app = FastAPI(title="Pass The Plate ML")

class Ingredients(BaseModel):
    ingredients: list[str]

@app.get("/health")
def health():
    return {"status": "ok", "recipes": len(RECIPES), "diet_accuracy": ACCURACY}

@app.post("/recommend")
def recommend(body: Ingredients):
    exact, results = rank([i.lower().strip() for i in body.ingredients])
    return {"exact": exact, "results": results}

@app.post("/predict-diet")
def predict_diet(body: Ingredients):
    p = clf.predict_proba(vec.transform([",".join(i.lower().strip() for i in body.ingredients)]))[0]
    return {"diet": str(clf.classes_[p.argmax()]), "confidence": round(float(p.max()), 3), "model_accuracy": ACCURACY}
