// Tiny translation system. The English text IS the key:  t("Sign in")  ->  "تسجيل الدخول" when the language is Arabic.
// Anything missing from this list simply stays in English (e.g. recipe titles and steps, which come from the dataset).
export const AR = {
  // menu + header
  "Skip to content": "تخطَّ إلى المحتوى", Menu: "القائمة", Recipes: "الوصفات", Favourites: "المفضلة", "Add recipe": "أضف وصفة", Dashboard: "لوحة التحكم",
  "Sign in": "تسجيل الدخول", "Sign out": "تسجيل الخروج", "No notifications yet": "لا توجد إشعارات", Notifications: "الإشعارات", "Pass The Plate home": "الصفحة الرئيسية",
  // footer
  "Tell us what is in your kitchen. We pass you the plate.": "أخبرنا بما في مطبخك ونحن نمرّر لك الطبق.", "All recipes": "كل الوصفات",
  // home
  "What's in your kitchen?": "ماذا يوجد في مطبخك؟", "Tick the ingredients you already have. We pass you recipes you can cook right now.": "اختر المكوّنات التي لديك وسنقترح عليك وصفات يمكنك طبخها الآن.",
  "Find my recipes": "ابحث عن وصفاتي", "Pick your ingredients": "اختر مكوّناتك", "Search ingredients": "ابحث عن المكوّنات", "e.g. mushroom, tomato, jaggery": "مثال: فطر، طماطم، جاغري",
  "No ingredient matches": "لا يوجد مكوّن مطابق", "Ingredient groups": "مجموعات المكوّنات", "Selected ingredients": "المكوّنات المختارة", selected: "مختار", Clear: "مسح",
  "Show recipes": "اعرض الوصفات", "Searching…": "جارٍ البحث…", "No match": "لا توجد نتيجة", "None of our recipes uses what you picked. Try other ingredients.": "لا توجد وصفة تستخدم ما اخترته. جرّب مكوّنات أخرى.",
  "Recipes with all your ingredients": "وصفات بكل مكوّناتك", "Closest recipes": "أقرب الوصفات", "No recipe uses all your ingredients and misses 1 or fewer. These use the most of what you picked.": "لا توجد وصفة تستخدم كل مكوّناتك وينقصها مكوّن واحد أو أقل. هذه الأقرب لما اخترته.",
  "Hungry for something?": "تشتهي شيئاً؟", "Top rated": "الأعلى تقييماً", "See all recipes": "شاهد كل الوصفات", Remove: "إزالة",
  All: "الكل", Vegetables: "خضروات", Herbs: "أعشاب", "Dairy & eggs": "ألبان وبيض", "Meat & fish": "لحوم وأسماك", "Grains & beans": "حبوب وبقوليات", "Spices & pantry": "توابل ومؤونة", "Indian & more": "هندي وغيره", "Nuts & fruit": "مكسرات وفواكه",
  // recipe card / list
  Uses: "يستخدم", "you have everything": "لديك كل شيء", missing: "ينقصك", min: "دقيقة", "No Food Pic": "لا توجد صورة", "Example photo": "صورة توضيحية",
  "All recipes ": "كل الوصفات", Search: "بحث", "e.g. paneer": "مثال: بيتزا، دجاج", Cuisine: "المطبخ", Diet: "النظام الغذائي", recipes: "وصفة", Loading: "جارٍ التحميل…",
  "No recipes match. Try fewer filters.": "لا توجد وصفات مطابقة. جرّب فلاتر أقل.", Previous: "السابق", Next: "التالي", Page: "صفحة", of: "من", Pages: "الصفحات",
  // recipe page
  Ingredients: "المكوّنات", Method: "طريقة التحضير", Reviews: "التقييمات", "♥ Saved": "♥ محفوظة", "♡ Save recipe": "♡ احفظ الوصفة", "Your rating": "تقييمك", Comment: "تعليق", "Post review": "أرسل التقييم",
  "to review this recipe.": "لتقييم هذه الوصفة.", "Thanks for your review!": "شكراً على تقييمك!", "Back to recipes": "العودة إلى الوصفات", "Your favourites": "مفضلتك",
  // login
  "Create account": "إنشاء حساب", "Sign up": "تسجيل", Name: "الاسم", Email: "البريد الإلكتروني", Password: "كلمة المرور", "New here? Create an account": "جديد هنا؟ أنشئ حساباً", "Already have an account? Sign in": "لديك حساب؟ سجّل الدخول",
  "Demo accounts": "حسابات تجريبية", "Click one to fill the form, then press Sign in.": "اضغط على حساب لملء النموذج ثم اضغط تسجيل الدخول.",
  "Page not found": "الصفحة غير موجودة", Language: "اللغة",
  // cuisines and diets (filters, cards, recipe page)
  Continental: "قارّي", Indian: "هندي", "North Indian": "شمال الهند", "South Indian": "جنوب الهند", Italian: "إيطالي", Maharashtrian: "ماهاراشترا", Bengali: "بنغالي", Kerala: "كيرالا", "Tamil Nadu": "تاميل نادو", Karnataka: "كارناتاكا", Fusion: "فيوجن", Mexican: "مكسيكي", Gujarati: "غوجاراتي", Andhra: "أندرا", Rajasthani: "راجستاني", Asian: "آسيوي", Goan: "غوا", French: "فرنسي", Thai: "تايلاندي", Chettinad: "تشيتيناد", Chinese: "صيني", "Middle Eastern": "شرق أوسطي", Other: "أخرى", Punjabi: "بنجابي", "Indo Chinese": "هندي صيني", Kashmiri: "كشميري", Mangalorean: "مانغالوري", Mediterranean: "متوسطي", Parsi: "بارسي", Konkan: "كونكان", Awadhi: "أودهي", European: "أوروبي", Sindhi: "سندي", Oriya: "أوريا", Hyderabadi: "حيدر أبادي", Mughlai: "مغولي", Assamese: "آسامي", "North East India": "شمال شرق الهند", Bihari: "بيهاري", African: "أفريقي", Greek: "يوناني", Himachal: "هيماشال", Coorg: "كورغ", Udupi: "أودوبي", "North Karnataka": "شمال كارناتاكا", "Sri Lankan": "سريلانكي", Japanese: "ياباني", Vietnamese: "فيتنامي", "Coastal Karnataka": "ساحل كارناتاكا", "Uttar Pradesh": "أوتار براديش", Malabar: "مالابار", Indonesian: "إندونيسي", "South Karnataka": "جنوب كارناتاكا", Lucknowi: "لكناوي", Pakistani: "باكستاني", Nepalese: "نيبالي", Sichuan: "سيتشوان", Malvani: "مالواني", American: "أمريكي", Cantonese: "كانتوني", Korean: "كوري", Caribbean: "كاريبي", British: "بريطاني", Malaysian: "ماليزي", Afghan: "أفغاني", Arab: "عربي", Burmese: "بورمي", Jewish: "يهودي", Bangladeshi: "بنغلاديشي", Singapore: "سنغافوري", Swedish: "سويدي",
  Vegetarian: "نباتي", "High Protein Vegetarian": "نباتي غني بالبروتين", "Non Vegetarian": "غير نباتي", Eggetarian: "نباتي مع البيض", "Diabetic Friendly": "مناسب لمرضى السكري", "High Protein Non Vegetarian": "غني بالبروتين (غير نباتي)", Vegan: "نباتي صرف (فيجن)", "No Onion No Garlic (Sattvic)": "بدون بصل وثوم (ساتفيك)", "Gluten Free": "خالٍ من الغلوتين", "Sugar Free Diet": "خالٍ من السكر",
  // ingredients (picker)
  tomato: "طماطم", onion: "بصل", garlic: "ثوم", ginger: "زنجبيل", carrot: "جزر", spinach: "سبانخ", "bell pepper": "فلفل رومي", broccoli: "بروكلي", cauliflower: "قرنبيط", cucumber: "خيار", eggplant: "باذنجان", cabbage: "كرنب", celery: "كرفس", avocado: "أفوكادو", "green pea": "بازلاء", beetroot: "بنجر", "baby corn": "ذرة صغيرة", asparagus: "هليون", "cherry tomato": "طماطم كرزية", "brussels sprout": "كرنب بروكسل", artichoke: "خرشوف", arugula: "جرجير",
  cilantro: "كزبرة", parsley: "بقدونس", basil: "ريحان", mint: "نعناع", scallion: "بصل أخضر", rosemary: "إكليل الجبل", "bay leaf": "ورق غار",
  egg: "بيض", milk: "حليب", cheese: "جبن", butter: "زبدة", yogurt: "زبادي", "cottage cheese": "جبن قريش",
  chicken: "دجاج", beef: "لحم بقري", lamb: "لحم ضأن", mince: "لحم مفروم", salmon: "سلمون", prawn: "جمبري", fish: "سمك",
  rice: "أرز", pasta: "مكرونة", bread: "خبز", "pita bread": "خبز بيتا", flour: "دقيق", "rice flour": "دقيق الأرز", oats: "شوفان", quinoa: "كينوا", chickpea: "حمص", "red lentil": "عدس أحمر", "kidney bean": "فاصوليا حمراء", "mung bean": "فاصوليا المونج", "black bean": "فاصوليا سوداء",
  salt: "ملح", "black pepper": "فلفل أسود", turmeric: "كركم", "red chilli powder": "فلفل أحمر مطحون", "dried red chilli": "فلفل أحمر مجفف", "cumin seed": "كمون", cinnamon: "قرفة", clove: "قرنفل", cardamom: "هيل", "star anise": "يانسون نجمي", "fennel seed": "شمر", "sesame seed": "سمسم", saffron: "زعفران", "olive oil": "زيت زيتون", "sunflower oil": "زيت دوار الشمس", sugar: "سكر", "brown sugar": "سكر بني",
  potato: "بطاطس", "green chilli": "فلفل أخضر حار", "curry leaves": "ورق الكاري", "mustard seeds": "بذور الخردل", coconut: "جوز الهند", lemon: "ليمون", mushroom: "فطر", okra: "بامية", "sweet corn": "ذرة حلوة", "green beans": "فاصوليا خضراء", "urad dal": "عدس أسود", "toor dal": "عدس التوور", "moong dal": "عدس مونج", tamarind: "تمر هندي", jaggery: "سكر جاغري", asafoetida: "حلتيت", "methi seeds": "حلبة", amchur: "مسحوق المانجو", semolina: "سميد", tofu: "توفو", cream: "كريمة", oregano: "أوريجانو", "baking powder": "بيكنج باودر", vinegar: "خل", honey: "عسل", peanut: "فول سوداني", mango: "مانجو", pineapple: "أناناس",
  almond: "لوز", walnut: "جوز", "cashew nut": "كاجو", pistachio: "فستق", hazelnut: "بندق", raisin: "زبيب", cranberry: "توت بري", apple: "تفاح", banana: "موز", apricot: "مشمش", "dried apricot": "مشمش مجفف",
};
// does the typed text match the START of any word of the ingredient name (English or Arabic)?  "to" -> tomato, "chi" -> chicken, green chilli
export function matches(name, q, lang) {
  q = q.trim().toLowerCase();
  if (!q) return true;
  const label = lang === "ar" ? `${name} ${AR[name] || ""}` : name;
  return label.toLowerCase().split(/\s+/).some((w) => w.startsWith(q));
}
