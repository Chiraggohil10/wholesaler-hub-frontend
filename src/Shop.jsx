import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Heart,
  ChevronRight,
  Check,
  Plus,
  MapPin,
  Search,
  SlidersHorizontal,
  Play,
  X,
} from "lucide-react";
import { media, rupees, Stepper } from "./core";
export const prodUrl = (id) => "#/product/" + encodeURIComponent(id);
export const inStock = (p) => p.variants.some((v) => v.stock > 0);
export const rate = (p) => Math.min(...p.variants.map((v) => v.price));
export function ProductCard({ p, categories, saved, toggle }) {
  return (
    <article className="card">
      <div className="card-pic">
        <a href={prodUrl(p.id)} aria-label={"View " + p.name}>
          <img src={media(p.images[0])} alt={p.name} loading="lazy" />
        </a>
        <button
          className={"save " + (saved ? "saved" : "")}
          aria-label={(saved ? "Unsave " : "Save ") + p.name}
          aria-pressed={saved}
          onClick={() => toggle(p.id)}
        >
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
        {!inStock(p) && <span className="sold">Sold out</span>}
      </div>
      <div className="card-foot">
        <div>
          <small>{categories.find((c) => c.id === p.categoryId)?.name}</small>
          <h3>
            <a href={prodUrl(p.id)}>{p.name}</a>
          </h3>
          <p>
            <b>{rupees(rate(p))}</b> <small>/ piece</small>
          </p>
        </div>
        <a
          className="roundlink"
          href={prodUrl(p.id)}
          aria-label={"Choose options for " + p.name}
        >
          <ArrowUpRight size={17} />
        </a>
      </div>
    </article>
  );
}
export function Catalogue({
  data,
  saved,
  toggle,
  onlySaved = false,
  query,
  setQuery,
}) {
  const [cat, setCat] = useState("all"),
    [stock, setStock] = useState("all"),
    [sort, setSort] = useState("featured"),
    [filters, setFilters] = useState(false);
  const items = data.products.filter(
    (p) =>
      (!onlySaved || saved.includes(p.id)) &&
      (cat === "all" || p.categoryId === cat) &&
      (stock === "all" || inStock(p) === (stock === "in")) &&
      [
        p.name,
        p.sku,
        p.fabric,
        data.categories.find((c) => c.id === p.categoryId)?.name,
        ...p.variants.flatMap((v) => [v.colour, v.size]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function resetFilters() {
    setCat("all");
    setStock("all");
    setSort("featured");
    setQuery("");
  }
  const filtered =
    cat !== "all" || stock !== "all" || sort !== "featured" || !!query.trim();
  if (sort !== "featured")
    items.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : (rate(a) - rate(b)) * (sort === "high" ? -1 : 1),
    );
  return (
    <section className="catalog wrap" id="catalogue">
      <div className="section-title">
        <div>
          <div className="eyebrow">Wholesale collection</div>
          <h2>{onlySaved ? "Your wishlist" : data.settings.collectionTitle}</h2>
          <p className="muted">
            {onlySaved
              ? "Styles saved on this device."
              : data.settings.collectionIntro}
          </p>
        </div>
      </div>
      <div className="catalog-tools">
        <div className="catalog-search-row">
          <label className="catalog-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Find products"
              placeholder="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={16} />
              </button>
            )}
          </label>
          <button
            className="btn secondary"
            type="button"
            aria-expanded={filters}
            onClick={() => setFilters(!filters)}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>
        <div className="chips">
          {[
            ["all", "All styles"],
            ...data.categories.map((c) => [c.id, c.name]),
          ].map(([id, name]) => (
            <button
              key={id}
              className={"pill " + (cat === id ? "active" : "")}
              onClick={() => setCat(id)}
              aria-pressed={cat === id}
            >
              {name}
            </button>
          ))}
          <button
            className={"pill " + (stock === "out" ? "active" : "")}
            aria-pressed={stock === "out"}
            onClick={() => setStock(stock === "out" ? "all" : "out")}
          >
            Out of stock
          </button>
        </div>
      </div>
      {filters && (
        <div className="filter-bar">
          <label className="field">
            Availability
            <select
              aria-label="Availability"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            >
              <option value="all">All stock</option>
              <option value="in">In stock</option>
              <option value="out">Out of stock</option>
            </select>
          </label>
          <label className="field">
            Sort by
            <select
              aria-label="Sort by"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="low">Price · low to high</option>
              <option value="high">Price · high to low</option>
              <option value="name">Name · A to Z</option>
            </select>
          </label>
        </div>
      )}
      <div className="catalog-results">
        <span role="status">
          {items.length} {items.length === 1 ? "product" : "products"}
        </span>
        {filtered && (
          <button className="textbtn" onClick={resetFilters}>
            Reset filters
          </button>
        )}
      </div>
      {items.length ? (
        <div className="product-grid">
          {items.map((p) => (
            <ProductCard
              key={p.id}
              {...{
                p,
                categories: data.categories,
                saved: saved.includes(p.id),
                toggle,
              }}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <b>
            {onlySaved ? "No matching saved styles" : "No matching products"}
          </b>
          Try another category or search.
        </div>
      )}
    </section>
  );
}
export function Product({ p, data, saved, toggle, onAdd }) {
  const first = p.variants.find((v) => v.stock) || p.variants[0];
  const [vid, setVid] = useState(first.id),
    [pic, setPic] = useState(0),
    [qty, setQty] = useState(1);
  const v = p.variants.find((v) => v.id === vid) || first,
    c = data.categories.find((c) => c.id === p.categoryId);
  function select(v) {
    setVid(v.id);
    setQty(1);
  }
  const related = data.products.filter((x) => x.id !== p.id).slice(0, 4);
  return (
    <main className="wrap detail">
      <a className="crumb" href="#/catalogue">
        <ArrowLeft size={14} /> Catalogue <ChevronRight size={13} />
        {c?.name}
      </a>
      <div className="product-split">
        <div>
          <img
            className="detail-img"
            src={media(p.images[pic] || p.images[0])}
            alt={p.name}
          />
          {p.images.length > 1 && (
            <div className="thumbs">
              {p.images.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setPic(i)}
                  aria-label={"Product photo " + (i + 1)}
                >
                  <img src={media(src)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-info">
          <div className="eyebrow">
            {c?.name} · {p.sku}
          </div>
          <h1>{p.name}</h1>
          <p className="detail-price">
            {rupees(v.price)} <small>/ piece</small>
          </p>
          <p className="muted">{p.description}</p>
          <hr />
          <div className="stack">
            <div>
              <h3>Size</h3>
              <div className="row options">
                {[...new Set(p.variants.map((x) => x.size))].map((s) => (
                  <button
                    className={"pill " + (s === v.size ? "active" : "")}
                    key={s}
                    aria-pressed={s === v.size}
                    onClick={() =>
                      select(
                        p.variants.find((x) => x.size === s && x.stock) ||
                          p.variants.find((x) => x.size === s),
                      )
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3>Colour</h3>
              <div className="row options">
                {p.variants
                  .filter((x) => x.size === v.size)
                  .map((x) => (
                    <button
                      className={"pill " + (x.id === v.id ? "active" : "")}
                      key={x.id}
                      aria-pressed={x.id === v.id}
                      onClick={() => select(x)}
                    >
                      {x.colour}
                    </button>
                  ))}
              </div>
            </div>
            <p className={"availability " + (!v.stock ? "none" : "")}>
              {v.stock ? v.stock + " pieces available" : "Out of stock"}
            </p>
            <div className="row">
              <Stepper
                value={qty}
                max={Math.min(v.stock, 10000)}
                onChange={setQty}
              />
              <button
                className="btn"
                disabled={!v.stock || qty > v.stock}
                onClick={() => onAdd(p, v, qty)}
              >
                Add to bag <Plus size={16} />
              </button>
              <button
                className="icon"
                aria-label="Save style"
                aria-pressed={saved.includes(p.id)}
                onClick={() => toggle(p.id)}
              >
                <Heart
                  size={20}
                  fill={saved.includes(p.id) ? "currentColor" : "none"}
                />
              </button>
            </div>
          </div>
          <hr />
          <p>
            <b>Fabric</b> · {p.fabric}
          </p>
          <details>
            <summary>Size-wise wholesale rates</summary>
            <table>
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Colour</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {p.variants.map((x) => (
                  <tr key={x.id}>
                    <td>{x.size}</td>
                    <td>{x.colour}</td>
                    <td>{rupees(x.price)}</td>
                    <td>{x.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          {p.video && (
            <a
              className="textbtn"
              href={p.video}
              target="_blank"
              rel="noreferrer"
            >
              <Play size={15} /> Product video
            </a>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="related">
          <h2>More from the catalogue</h2>
          <div className="product-grid">
            {related.map((x) => (
              <ProductCard
                key={x.id}
                p={x}
                categories={data.categories}
                saved={saved.includes(x.id)}
                toggle={toggle}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
export function Hero({ s }) {
  return (
    <section className="hero wrap">
      <div className="hero-copy">
        <div className="hero-kicker">
          <i />
          {s.heroKicker}
        </div>
        <h1>
          {s.heroTitle}
          <em>{s.heroAccent}</em>
        </h1>
        <p>{s.heroBody}</p>
        <a href="#/catalogue" className="btn">
          {s.heroButton}
          <ArrowRight size={17} />
        </a>
      </div>
      <div className="hero-picture">
        <img src={media(s.heroImage)} alt="Wholesale innerwear collection" />
      </div>
    </section>
  );
}
export function Branches({ data, onSelect, current }) {
  return (
    <section className="wrap editorial">
      <div className="eyebrow">Visit the studio</div>
      <h1>Our branches</h1>
      <div className="branch-grid">
        {data.branches.map((b) => (
          <article className="branch-card" key={b.id}>
            <MapPin size={24} />
            <h2>{b.name}</h2>
            <p>{b.address}</p>
            <p className="muted">{b.hours}</p>
            <div className="row">
              <a className="textbtn" href={"https://wa.me/" + b.whatsapp}>
                WhatsApp <ArrowUpRight size={15} />
              </a>
              {b.map && (
                <a
                  className="textbtn"
                  target="_blank"
                  rel="noreferrer"
                  href={b.map}
                >
                  Directions <ArrowUpRight size={15} />
                </a>
              )}
            </div>
            <button className="btn secondary" onClick={() => onSelect(b.id)}>
              {current === b.id ? (
                <>
                  <Check size={15} /> Selected branch
                </>
              ) : (
                "Order from this branch"
              )}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Studio({ s }) {
  return (
    <section className="wrap editorial">
      <div className="eyebrow">{s.tagline}</div>
      <h1>{s.aboutTitle}</h1>
      <p className="lead">{s.about}</p>
      <div className="info-grid">
        {s.sections.map((section, i) => (
          <article key={i}>
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
