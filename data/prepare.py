"""Turns the big CSV into recipes.json (all recipes, cleaned).
Run once:  python prepare.py      (recipe id = row number, so id 1 matches photo 1.webp; only ids 1-220 have photos)"""
import csv, json, re
from photo_labels import example_photo
TITLES_AR = json.load(open("titles_ar.json", encoding="utf-8"))

INDEX = "../frontend/public/ingredients/index.json"
PICS = {k: v for k, v in json.load(open(INDEX)).items() if v.endswith(".webp")}   # 83 items that have an illustration
# extra pantry items without an illustration (shown with an emoji): name -> (emoji, other words that mean the same)
EXTRA = {
  "potato": ("🥔", ["potatoes"]), "lemon": ("🍋", []), "coconut": ("🥥", []), "mushroom": ("🍄", ["mushrooms"]),
  "green chilli": ("🌶️", ["green chillies", "green chilly"]), "mustard seeds": ("⚫", ["mustard seed"]), "curry leaves": ("🍃", ["curry leaf"]),
  "jaggery": ("🟫", []), "asafoetida": ("✨", ["hing"]), "tamarind": ("🟤", []), "urad dal": ("🫘", ["urad"]), "moong dal": ("🫘", []),
  "toor dal": ("🫘", ["arhar dal"]), "methi seeds": ("🌿", ["fenugreek"]), "amchur": ("🟡", []), "sweet corn": ("🌽", []),
  "oregano": ("🌿", ["mixed herbs", "dried oregano"]), "baking powder": ("🧁", []), "mango": ("🥭", []), "green beans": ("🫛", []),
  "okra": ("🫛", ["bhindi", "lady finger"]), "cream": ("🥛", ["fresh cream"]), "honey": ("🍯", []), "peanut": ("🥜", ["peanuts"]),
  "tofu": ("⬜", []), "vinegar": ("🍶", []), "semolina": ("🌾", ["sooji", "rava"]), "pineapple": ("🍍", []),
}
KEYS = list(PICS) + list(EXTRA)
# other words that mean the same pantry item
SYNONYMS = {"curd": "yogurt", "mozzarella": "cheese", "cheddar": "cheese", "parmesan": "cheese",
            "capsicum": "bell pepper", "coriander": "cilantro", "spring onion": "scallion", "chilli powder": "red chilli powder",
            "red chilli": "dried red chilli", "cumin": "cumin seed", "mutton": "lamb", "peas": "green pea", "chana": "chickpea",
            "lentil": "red lentil", "masoor": "red lentil", "rajma": "kidney bean", "atta": "flour", "maida": "flour",
            "oil": "sunflower oil", "tomatoes": "tomato"}
SYNONYMS |= {"bay leaves": "bay leaf", "peppercorn": "black pepper", "black peppercorn": "black pepper"}
for name, (_, others) in EXTRA.items():
    SYNONYMS |= {o: name for o in others}
WORDS = {w: w for w in KEYS} | SYNONYMS
PATTERNS = sorted(WORDS, key=len, reverse=True)           # longest first: "spring onion" before "onion"

FREE = re.compile(r"\b(water|ghee)\b|[^\x00-\x7F]", re.I)   # ignore "Water" and lines written in Hindi script

def pantry_keys(raw_list):
    """Every ingredient line becomes an ingredient name. Lines that match one of our pictured items use that
    item's name (so "Coriander (Dhania) Leaves" -> "cilantro"); every other line keeps its own cleaned-up name."""
    found = set()
    for text in raw_list:
        text = re.sub(r"\(.*?\)", "", text.lower())          # ignore the bracket part: "Paneer (Indian Cottage Cheese)" is paneer
        for w in PATTERNS:
            if re.search(rf"\b{w}(e?s)?\b", text):
                found.add(WORDS[w]); break                # one pantry item per ingredient line
        else:
            if not FREE.search(text):
                found.add(" ".join(text.split()))
    return sorted(found - {""})

def minutes(txt):                                          # "1 H 15 M" -> 75
    h = re.search(r"(\d+)\s*H", txt or "")
    m = re.search(r"(\d+)\s*M", txt or "")
    return (int(h.group(1)) * 60 if h else 0) + (int(m.group(1)) if m else 0)

def clean_description(title, text):             # the CSV text starts mid-sentence ("is a quick pizza..."): put the title back
    text = re.sub(r"\s+", " ", text).strip()
    text = re.split(r"If you like this recipe", text)[0].strip()
    return f"{title} {text}" if text[:3] in ("is ", "are") or text.startswith(("is ", "are ")) else text

recipes = []
with open("food_recipes.csv", encoding="utf-8") as f:
    for i, row in enumerate(csv.DictReader(f), start=1):
        title = re.sub(r"\s*Recipe\s*$", "", row["recipe_title"]).strip()
        raw = [x.strip() for x in row["ingredients"].split("|") if x.strip()]
        if not pantry_keys(raw):
            continue                                       # e.g. recipes written in Hindi script
        recipes.append({
            "id": i,
            "title": title,
            "title_ar": TITLES_AR.get(str(i)),            # Arabic title for the first 220 recipes
            "cuisine": row["cuisine"].replace("Recipes", "").strip() or "Other",
            "diet": (row["diet"] or "Other").replace("Vegeterian", "Vegetarian"),   # fixes a typo in the dataset
            "minutes": minutes(row["prep_time"]) + minutes(row["cook_time"]),
            "rating": round(float(row["rating"] or 0), 1),
            "votes": int(float(row["vote_count"] or 0)),
            "description": clean_description(title, row["description"]),
            "raw": raw,                                    # ingredients as written
            "keys": pantry_keys(raw),                      # ingredient names used for matching
            "steps": [s.strip() for s in row["instructions"].split("|") if len(s.strip()) > 25 and s.strip()[0].isupper() and "along with" not in s],
            "image": f"/dishes/{i}.webp" if i <= 220 else example_photo(i, title),   # own photo for #1-220, otherwise an example photo of the same kind of dish
        })

json.dump(PICS | {k: e for k, (e, _) in EXTRA.items()}, open(INDEX, "w"), ensure_ascii=False, indent=0)   # picker list: file name or emoji
json.dump(recipes, open("recipes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(recipes), "recipes;", sum(1 for r in recipes if r["keys"]), "have pantry matches")
