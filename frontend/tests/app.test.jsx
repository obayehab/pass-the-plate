import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi, beforeEach } from "vitest";
import RecipeCard from "../src/components/RecipeCard";
import Login from "../src/pages/Login";
import Home from "../src/pages/Home";
import App from "../src/App";
import { api } from "../src/api";
import { AppProvider } from "../src/context";

// every test fakes the network: fetch returns whatever we tell it
const fakeFetch = (routes) => vi.fn(async (url, opts = {}) => {
  const key = Object.keys(routes).find((k) => url.includes(k));
  const body = key ? routes[key] : {};
  if (body instanceof Error) return { ok: false, status: 400, json: async () => ({ error: body.message }) };
  return { ok: true, status: 200, json: async () => body };
});
beforeEach(() => { global.fetch = fakeFetch({}); });

const wrap = (ui, path = "/") => render(<MemoryRouter initialEntries={[path]}><AppProvider>{ui}</AppProvider></MemoryRouter>);

const recipe = { id: 7, title: "Test Pasta", cuisine: "Italian", minutes: 20, rating: 4.5, image: "/dishes/7.webp" };

test("RecipeCard shows title, cuisine, time and links to the recipe", () => {
  wrap(<RecipeCard recipe={recipe} />);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/recipes/7");
  expect(screen.getByText("Test Pasta")).toBeInTheDocument();
  expect(screen.getByText(/Italian · 20 min/)).toBeInTheDocument();
});

test("RecipeCard shows what it uses and what is missing ingredients", () => {
  wrap(<RecipeCard recipe={{ ...recipe, used: ["tomato"], missing: ["salt", "egg"] }} />);
  expect(screen.getByText("Uses tomato")).toBeInTheDocument();
  expect(screen.getByText(/missing salt, egg/)).toBeInTheDocument();
});

test("api() throws the server's error message", async () => {
  global.fetch = fakeFetch({ "/x": new Error("Nope") });
  await expect(api("/x")).rejects.toThrow("Nope");
});

test("Login shows the error from the server", async () => {
  global.fetch = fakeFetch({ "/auth/login": new Error("Wrong email or password") });
  wrap(<Login />);
  await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
  await userEvent.type(screen.getByLabelText("Password"), "whatever1");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password");
});

test("Login can switch to the register form", async () => {
  wrap(<Login />);
  await userEvent.click(screen.getByText(/Create an account/));
  expect(screen.getByLabelText("Name")).toBeInTheDocument();
});

test("Finder: button is disabled until an ingredient is picked, then it toggles", async () => {
  wrap(<Home />);
  const show = screen.getByRole("button", { name: "Show recipes" });
  expect(show).toBeDisabled();
  const tomato = screen.getByRole("button", { name: /^tomato/i });
  await userEvent.click(tomato);
  expect(screen.getByRole("button", { name: /^tomato/i })).toHaveAttribute("aria-pressed", "true");
  expect(show).toBeEnabled();
});

test("Finder sends the picked ingredients and shows the results", async () => {
  global.fetch = fakeFetch({ "/recommend": { exact: true, items: [{ ...recipe, used: ["tomato"], missing: [] }] } });
  wrap(<Home />);
  await userEvent.click(screen.getByRole("button", { name: /^tomato/i }));
  await userEvent.click(screen.getByRole("button", { name: "Show recipes" }));
  expect(await screen.findByText("Test Pasta")).toBeInTheDocument();
  const call = global.fetch.mock.calls.find((c) => c[0].includes("/recommend"));
  expect(JSON.parse(call[1].body)).toEqual({ ingredients: ["tomato"] });
});

test("route guard: guests cannot open the dashboard, they see the sign-in page", async () => {
  global.fetch = fakeFetch({ "/auth/me": null });
  window.history.pushState({}, "", "/dashboard");
  render(<MemoryRouter initialEntries={["/dashboard"]}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument());
});

test("a recipe without a photo shows the No Food Pic box", () => {
  wrap(<RecipeCard recipe={{ ...recipe, image: null }} />);
  expect(screen.getByText("No Food Pic")).toBeInTheDocument();
});

test("Finder shows the Closest recipes heading when there is no exact match", async () => {
  global.fetch = fakeFetch({ "/recommend": { exact: false, items: [{ ...recipe, used: ["tomato"], missing: ["basil", "garlic"] }] } });
  wrap(<Home />);
  await userEvent.click(screen.getByRole("button", { name: /^tomato/i }));
  await userEvent.click(screen.getByRole("button", { name: "Show recipes" }));
  expect(await screen.findByRole("heading", { name: "Closest recipes" })).toBeInTheDocument();
});

test("typing in the ingredient search hides the tiles that do not match", async () => {
  wrap(<Home />);
  expect(screen.getByRole("button", { name: /^tomato$/i })).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Search ingredients"), "chi");
  expect(screen.getByRole("button", { name: /^chicken$/i })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^tomato$/i })).not.toBeInTheDocument();
});

test("the language button switches the page to Arabic and right-to-left", async () => {
  wrap(<App />);
  await userEvent.click(await screen.findByRole("button", { name: "العربية" }));
  expect(document.documentElement.dir).toBe("rtl");
  expect(screen.getByRole("link", { name: "الوصفات" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "English" }));
  expect(document.documentElement.dir).toBe("ltr");
});

test("in Arabic mode the card shows the Arabic title when there is one", async () => {
  wrap(<RecipeCard recipe={{ ...recipe, title_ar: "معكرونة تجريبية" }} />);
  expect(screen.getByText("Test Pasta")).toBeInTheDocument();
  localStorage.setItem("lang", "ar");
  wrap(<RecipeCard recipe={{ ...recipe, title_ar: "معكرونة تجريبية" }} />);
  expect(await screen.findByText("معكرونة تجريبية")).toBeInTheDocument();
  localStorage.removeItem("lang");
});
