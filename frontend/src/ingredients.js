// The pantry items. index.json maps  name -> illustration file (.webp)  or an emoji when there is no illustration.
import files from "../public/ingredients/index.json";

export const isPicture = (name) => files[name].endsWith(".webp");
export const spriteFor = (name) => `/ingredients/${files[name]}`;
export const emojiFor = (name) => files[name];

// How the picker groups the items (like aisles in a shop)
export const AISLES = {
  Vegetables: ["tomato", "onion", "garlic", "ginger", "carrot", "spinach", "bell pepper", "broccoli", "cauliflower", "cucumber", "eggplant", "cabbage", "celery", "avocado", "green pea", "beetroot", "baby corn", "asparagus", "cherry tomato", "brussels sprout", "artichoke", "arugula"],
  Herbs: ["cilantro", "parsley", "basil", "mint", "scallion", "rosemary", "bay leaf"],
  "Dairy & eggs": ["egg", "milk", "cheese", "butter", "yogurt", "cottage cheese"],
  "Meat & fish": ["chicken", "beef", "lamb", "mince", "salmon", "prawn", "fish"],
  "Grains & beans": ["rice", "pasta", "bread", "pita bread", "flour", "rice flour", "oats", "quinoa", "chickpea", "red lentil", "kidney bean", "mung bean", "black bean"],
  "Spices & pantry": ["salt", "black pepper", "turmeric", "red chilli powder", "dried red chilli", "cumin seed", "cinnamon", "clove", "cardamom", "star anise", "fennel seed", "sesame seed", "saffron", "olive oil", "sunflower oil", "sugar", "brown sugar"],
  "Indian & more": ["potato", "green chilli", "curry leaves", "mustard seeds", "coconut", "lemon", "mushroom", "okra", "sweet corn", "green beans", "urad dal", "toor dal", "moong dal", "tamarind", "jaggery", "asafoetida", "methi seeds", "amchur", "semolina", "tofu", "cream", "oregano", "baking powder", "vinegar", "honey", "peanut", "mango", "pineapple"],
  "Nuts & fruit": ["almond", "walnut", "cashew nut", "pistachio", "hazelnut", "raisin", "cranberry", "apple", "banana", "apricot", "dried apricot"],
};
export const ALL = Object.values(AISLES).flat().filter((n) => files[n]);
