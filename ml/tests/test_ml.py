from fastapi.testclient import TestClient
from app import app, RECIPES, ACCURACY, rank
c = TestClient(app)
reply = lambda items: c.post("/recommend", json={"ingredients": items}).json()
ask = lambda items: reply(items)["results"]

BY_ID = {r["id"]: r for r in RECIPES}

def test_health():
    assert c.get("/health").json()["recipes"] == len(RECIPES) > 6000

def test_recipe_you_fully_have_has_nothing_missing():
    r = next(r for r in RECIPES if len(r["keys"]) >= 3)
    top = [x for x in ask(r["keys"]) if x["id"] == r["id"]][0]
    assert top["missing"] == []

def test_every_result_uses_all_picked_ingredients():
    res = ask(["tomato", "onion"])
    assert res
    for x in res:
        assert "tomato" in BY_ID[x["id"]]["keys"] and "onion" in BY_ID[x["id"]]["keys"]

def test_never_more_than_1_missing_and_fewest_missing_first():
    res = ask(["tomato", "onion", "garlic"])
    gaps = [len(x["missing"]) for x in res]
    assert gaps and max(gaps) <= 1 and gaps == sorted(gaps)

def test_no_exact_match_falls_back_to_closest_recipes():
    body = reply(["beef", "salt", "cinnamon", "tofu", "mango", "saffron"])   # no recipe uses all of these
    assert body["exact"] is False and body["results"]
    assert all(x["used"] for x in body["results"])                       # each closest recipe still uses something you picked

def test_exact_flag_is_true_when_a_good_match_exists():
    assert reply(["tomato", "onion", "garlic"])["exact"] is True

def test_unknown_ingredient_gives_nothing():
    assert reply(["unobtainium"]) == {"exact": False, "results": []}

def test_diet_model_is_better_than_guessing():
    assert ACCURACY > 0.7
    assert c.post("/predict-diet", json={"ingredients": ["chicken", "garlic"]}).json()["diet"] == "Non-vegetarian"
