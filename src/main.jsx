import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Package,
  History,
  Plus,
  Search,
  SlidersHorizontal,
  CircleCheck,
  TriangleAlert,
  CircleX,
  Mouse,
  Notebook,
  Lamp,
  Usb,
  Coffee,
  Box,
  Armchair,
  PenLine,
  Cable,
  Monitor,
  Tag,
  ArrowLeftRight,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { categories, status } from "../shared/items";
import { request } from "./api";
import Editor from "./Editor";

const labels = ["Total items", "In stock", "Low stock", "Out of stock"];
const icons = [Package, CircleCheck, TriangleAlert, CircleX];
const art = {
  Mouse,
  Notebook,
  Lamp,
  Hub: Usb,
  Coffee,
  Chair: Armchair,
  Pens: PenLine,
  Cable,
  Cups: Coffee,
  Monitor,
  Labels: Tag,
};
function Product({ item }) {
  const Icon =
    art[item.name.split(" ").find((word) => Object.hasOwn(art, word))] || Box;
  return (
    <div className="product">
      <i className={"category" + categories.indexOf(item.category)}>
        <Icon />
      </i>
      <div>
        <b>{item.name}</b>
        <small>{item.sku}</small>
      </div>
    </div>
  );
}
function Activity({ items }) {
  const entries = items
    .flatMap((item) => item.history.map((entry) => ({ ...entry, item })))
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <section>
      {!entries.length && <p>No stock movements yet.</p>}
      {entries.map(({ item, delta, note, at }, i) => (
        <div className="entry" key={i}>
          <Product item={item} />
          <span>
            {note || "Stock adjustment"}
            <small>{new Date(at).toLocaleString()}</small>
          </span>
          <b className={delta < 0 ? "red" : "green"}>
            {delta > 0 ? "+" : ""}
            {delta}
          </b>
        </div>
      ))}
    </section>
  );
}
function App() {
  const [items, setItems] = useState([]);
  const [demo, setDemo] = useState(false);
  const [activity, setActivity] = useState(false);
  const [editor, setEditor] = useState(null);
  const [filter, setFilter] = useState(0);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function reload() {
    setLoading(true);
    setError("");
    try {
      const data = await request();
      setItems(data.items);
      setDemo(data.demo);
    } catch {
      setError(
        "Could not load inventory. Check the server and try refreshing.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    reload();
  }, []);
  function reset() {
    setFilter(0);
    setQuery("");
    setCategory("");
    setPage(0);
  }
  function saved(add) {
    setEditor(null);
    if (add) reset();
    reload();
  }
  const results = items.filter(
    (item) =>
      (!category || item.category === category) &&
      (!filter || labels[filter] === status(item)) &&
      (item.name + " " + item.sku)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const size = 8;
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(results.length / size) - 1),
  );
  const start = current * size;
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <Layers />
            Shelf
          </div>
          <button aria-pressed={!activity} onClick={() => setActivity(false)}>
            <Package />
            Inventory
          </button>
          <button aria-pressed={activity} onClick={() => setActivity(true)}>
            <History />
            Activity
          </button>
          <small>
            {import.meta.env.MODE === "pages"
              ? "Browser demo"
              : demo
                ? "Demo workspace"
                : "Local workspace"}
          </small>
        </nav>
      </header>
      <main>
        <div className="spread heading">
          <div>
            <h1>{activity ? "Stock activity" : "Inventory"}</h1>
            <span>
              {activity
                ? "Latest 50 movements per active item."
                : "Track stock levels and manage your items."}
            </span>
          </div>
          <div className="actions">
            <button
              title="Refresh"
              aria-label="Refresh"
              disabled={loading}
              onClick={reload}
            >
              <RotateCw />
            </button>
            {!activity && (
              <button
                className="primary"
                onClick={() => setEditor({ mode: "Add item" })}
              >
                <Plus />
                Add item
              </button>
            )}
          </div>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : loading ? (
          <p>Loading inventory…</p>
        ) : activity ? (
          <Activity items={items} />
        ) : (
          <>
            <div className="stats">
              {labels.map((label, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={label}
                    className={"tone" + i}
                    aria-pressed={filter === i}
                    onClick={() => {
                      setFilter(filter === i ? 0 : i);
                      setPage(0);
                    }}
                  >
                    <i>
                      <Icon />
                    </i>
                    <div>
                      {label}
                      <strong>
                        {i
                          ? items.filter((item) => status(item) === label)
                              .length
                          : items.length}
                      </strong>
                    </div>
                  </button>
                );
              })}
            </div>
            <section>
              <div className="tools">
                <label>
                  <Search />
                  <input
                    aria-label="Search inventory"
                    type="search"
                    placeholder="Search by name or SKU"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                  />
                </label>
                <label>
                  <SlidersHorizontal />
                  <select
                    aria-label="Category filter"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
              <table>
                <thead>
                  <tr>
                    {[
                      "Item",
                      "Category",
                      "On hand",
                      "Threshold",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.slice(start, start + size).map((item) => (
                    <tr key={item._id}>
                      <td>
                        <Product item={item} />
                      </td>
                      <td>{item.category}</td>
                      <td>
                        <b>{item.quantity}</b>
                      </td>
                      <td>{item.minimum}</td>
                      <td>
                        <span
                          className={"pill tone" + labels.indexOf(status(item))}
                        >
                          {status(item)}
                        </span>
                      </td>
                      <td>
                        <div className="actions">
                          {["Adjust stock", "Edit item", "Delete item"].map(
                            (mode, i) => {
                              const Icon = [ArrowLeftRight, Pencil, Trash2][i];
                              return (
                                <button
                                  title={mode}
                                  aria-label={mode + " " + item.name}
                                  key={mode}
                                  onClick={() => setEditor({ mode, item })}
                                >
                                  <Icon />
                                  {i === 0 && "Adjust"}
                                </button>
                              );
                            },
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!results.length ? (
                <p>
                  {items.length ? (
                    <>
                      No matching items.{" "}
                      <button onClick={reset}>Clear filters</button>
                    </>
                  ) : (
                    "Add your first item to start tracking stock."
                  )}
                </p>
              ) : (
                <footer className="spread">
                  Showing {start + 1}–{Math.min(start + size, results.length)}{" "}
                  of {results.length} items
                  <div className="actions">
                    <button
                      aria-label="Previous page"
                      disabled={!current}
                      onClick={() => setPage(current - 1)}
                    >
                      <ChevronLeft />
                    </button>
                    {current + 1}
                    <button
                      aria-label="Next page"
                      disabled={start + size >= results.length}
                      onClick={() => setPage(current + 1)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                </footer>
              )}
            </section>
          </>
        )}
      </main>
      {editor && (
        <Editor {...editor} saved={saved} close={() => setEditor(null)} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
