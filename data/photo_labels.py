"""Example photos for recipes after #220 (those 220 have their own photo).
A photo is only given when the recipe TITLE names the same kind of dish as the photo (pizza -> pizza photo,
cheesecake -> cheesecake photo ...). Anything else gets no photo and the site shows "No Food Pic" - a wrong photo is worse than none.
Each rule: (regex that must match the title, the photos of that dish). The first rule that matches wins."""
import re

def P(*names):                                       # "s7-2-3" -> "/dishes/extra/s7-2-3.webp"
    return [f"/dishes/extra/{n}.webp" for n in names]

RULES = [
  (r"stuffed mushroom",                      P("s11-3-1", "s7-6-6")),
  (r"mushroom soup|cream of mushroom",       P("s3-3-2", "s6-3-1", "s7-3-0")),
  (r"tomato soup",                           P("s3-3-5", "s6-3-0", "s7-2-7")),
  (r"vegetable soup|veg soup|minestrone",    P("s3-3-4")),
  (r"pizza",                                 P("s7-2-3")),
  (r"lasagn",                                P("s7-2-5")),
  (r"risotto",                               P("s7-2-6")),
  (r"pasta|spaghetti|penne|macaroni|fettuccine|tagliatelle|noodle|conchiglie", P("s7-2-0", "s7-2-1", "s7-2-2", "s7-3-1")),
  (r"quesadilla",                            P("s11-3-4")),
  (r"falafel",                               P("s7-5-2")),
  (r"dolma|vine leaves",                     P("s7-5-3")),
  (r"bruschetta|crostini",                   P("s7-5-4")),
  (r"spring roll",                           P("s7-5-1")),
  (r"kebab|skewer|tikka|yakitori|satay",     P("s7-6-2")),
  (r"caprese",                               P("s7-3-2")),
  (r"greek salad",                           P("s7-3-3")),
  (r"samosa",                                P("s6-4-1", "s11-2-0")),
  (r"pani puri|golgappa",                    P("s11-3-3")),
  (r"dabeli|vada pav|burger|slider",         P("s11-2-4")),
  (r"kofta",                                 P("s11-1-3", "s11-5-3")),
  (r"biryani|mandi",                         P("s7-4-0", "s11-1-4")),
  (r"pulao|pulav|fried rice|vegetable rice|veg rice", P("s6-5-0", "s6-5-1", "s7-4-1", "s7-4-2")),
  (r"lemon rice|chitranna|khichdi|pongal|\bpoha\b|\bupma\b", P("s11-1-2", "s11-3-2", "s11-5-4", "s11-4-1")),
  (r"paneer",                                P("s3-2-3", "s7-4-3", "s7-4-5")),
  (r"butter masala|makhani",                 P("s3-2-4", "s7-4-4")),
  (r"chana|chole|chickpea",                  P("s3-3-0", "s11-1-0", "s7-3-6", "s11-0-1")),
  (r"rajma|kidney bean",                     P("s3-3-1")),
  (r"\bdal\b|dhal|lentil",                   P("s7-4-6", "s6-5-2", "s11-2-1")),
  (r"kaju|cashew",                           P("s11-4-3")),
  (r"bhindi|okra",                           P("s7-6-5")),
  (r"\baloo\b|\bbatata\b",                           P("s11-5-0", "s11-0-0", "s11-0-4")),
  (r"naan",                                  P("s3-2-5", "s7-5-7")),
  (r"thalipeeth|paratha|parantha",           P("s11-5-1", "s7-5-6")),
  (r"roti|chapati|flat ?bread|pita",         P("s6-4-0", "s7-5-6")),
  (r"garlic bread|toast",                    P("s7-5-5")),
  (r"croissant",                             P("s7-0-7")),
  (r"red velvet",                            P("s3-1-2", "s6-0-2", "s7-0-2")),
  (r"carrot cake",                           P("s3-0-2", "s6-0-3", "s7-0-3")),
  (r"lava",                                  P("s3-0-3")),
  (r"mug cake|chocolate cake",               P("s11-5-2", "s3-0-0", "s6-0-0", "s7-0-0")),
  (r"cheesecake",                            P("s3-0-1", "s6-0-1", "s7-0-1", "s6-1-4", "s3-1-4")),
  (r"plum cake|fruit cake|christmas cake",   P("s6-0-4")),
  (r"lemon (tart|pie|meringue)|key lime",    P("s7-1-5", "s3-1-3")),
  (r"\btart\b",                              P("s3-0-4", "s6-0-7")),
  (r"pancake|dutch baby",                    P("s3-0-5")),
  (r"muffin",                                P("s3-0-6", "s6-1-3")),
  (r"tiramisu",                              P("s3-0-7", "s6-1-6", "s7-1-7")),
  (r"ice cream",                             P("s3-1-0", "s3-1-1")),
  (r"gulab jamun",                           P("s3-1-7")),
  (r"cookie",                                P("s6-1-0", "s7-1-0")),
  (r"macaron",                               P("s6-1-1", "s7-1-2")),
  (r"brownie",                               P("s6-1-2", "s7-1-1")),
  (r"panna cotta",                           P("s6-1-7")),
  (r"flan|creme caramel|caramel custard",    P("s6-1-5")),
  (r"cupcake",                               P("s7-1-6")),
]
SKIP = re.compile(r"\b(batter|idli|dosa|sauce|dip|salsa|chutney|masala powder|garam masala|dressing|oil)\b", re.I)   # a sauce for pizza is not a pizza

def example_photo(recipe_id, title):
    """a photo of the same kind of dish, or None (-> "No Food Pic")"""
    if SKIP.search(title):
        return None
    for pattern, photos in RULES:
        if re.search(pattern, title, re.I):
            return photos[recipe_id % len(photos)]
    return None
