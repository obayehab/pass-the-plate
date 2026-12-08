// Creates the tables (schema.sql) and fills them with all the recipes of the dataset + 3 demo accounts.
// Run with:  npm run seed
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { pool, query } = require("./db");

async function seed() {
  // "--if-empty": used by Docker so a restart does not wipe the data
  if (process.argv.includes("--if-empty") && (await query("SELECT to_regclass('users') t"))[0].t) return console.log("database already seeded");
  await pool.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

  // demo users: one per role
  const users = [["Admin", "admin@passtheplate.app", "Admin#12345", "admin"],
                 ["Mona Moderator", "mod@passtheplate.app", "Mod#12345", "moderator"],
                 ["Sam User", "user@passtheplate.app", "User#12345", "user"]];
  for (const [name, email, pw, role] of users)
    await query("INSERT INTO users(name,email,password_hash,role) VALUES ($1,$2,$3,$4)", [name, email, bcrypt.hashSync(pw, 10), role]);

  const recipes = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/recipes.json"), "utf8"));
  const ingredients = JSON.parse(fs.readFileSync(path.join(__dirname, "../../frontend/public/ingredients/index.json"), "utf8"));
  // every ingredient that appears in any recipe (plus the pictured ones)
  const names = [...new Set([...Object.keys(ingredients), ...recipes.flatMap((r) => r.keys)])];
  await query("INSERT INTO ingredients(name) SELECT unnest($1::text[])", [names]);

  // two bulk queries (the whole list is sent as one JSON value) instead of thousands of small ones
  await query(
    `INSERT INTO recipes(id,title,title_ar,cuisine,diet,minutes,rating,votes,description,raw_ingredients,steps,image)
     SELECT id,title,title_ar,cuisine,diet,minutes,rating,votes,description,raw,steps,image
     FROM jsonb_to_recordset($1::jsonb) AS r(id int, title text, title_ar text, cuisine text, diet text, minutes int, rating numeric, votes int,
                                              description text, raw text[], steps text[], image text)`, [JSON.stringify(recipes)]);
  await query(
    `INSERT INTO recipe_ingredients(recipe_id, ingredient_id)
     SELECT r.id, i.id FROM jsonb_to_recordset($1::jsonb) AS r(id int, keys text[]), unnest(r.keys) AS k JOIN ingredients i ON i.name = k`, [JSON.stringify(recipes)]);
  await query("SELECT setval('recipes_id_seq', (SELECT max(id) FROM recipes))"); // next new recipe gets id 221
  console.log(`seeded ${recipes.length} recipes, ${users.length} users`);
}

module.exports = seed;
if (require.main === module) seed().then(() => pool.end());
