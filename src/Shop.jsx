import { presentation, minQty, stepQty, validQty } from "./presentation";
import { t, local } from "./i18n";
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
import { fieldsFor, optionValue, variantText } from "./product-options";
export const prodUrl = (id) => "#/product/" + encodeURIComponent(id);
export const inStock = (p) => p.variants.some((v) => v.stock >= minQty(p));
export const rate = (p) => Math.min(...p.variants.map((v) => v.price));
export function ProductCard({
  p,
  categories,
  saved,
  toggle,
  showWishlist = true,
}) {
  return (
    <article className="card">
      <div className="card-pic">
        <a href={prodUrl(p.id)} aria-label={t("View") + " " + p.name}>
          <img src={media(p.images[0])} alt={p.name} loading="lazy" />
        </a>
        {showWishlist && (
          <button
            className={"save " + (saved ? "saved" : "")}
            aria-label={t(saved ? "Unsave" : "Save") + " " + p.name}
            aria-pressed={saved}
            onClick={() => toggle(p.id)}
          >
            <Heart size={17} fill={saved ? "currentColor" : "none"} />
          </button>
        )}
        {!inStock(p) && <span className="sold">{t("Sold out")}</span>}
      </div>
      <div className="card-foot">
        <div>
          <small>{categories.find((c) => c.id === p.categoryId)?.name}</small>
          <h3>
            <a href={prodUrl(p.id)}>{p.name}</a>
          </h3>
          <p>
            <b>{rupees(rate(p))}</b> <small>{t("/ piece")}</small>
          </p>
        </div>
        <a
          className="card-cta"
          href={prodUrl(p.id)}
          aria-label={t("Choose options for") + " " + p.name}
        >
          {t("Choose options")} <ArrowRight size={15} />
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
  initialCategory = "all",
  query,
  setQuery,
}) {
  const [cat, setCat] = useState(
      initialCategory === "out" ? "all" : initialCategory,
    ),
    [stock, setStock] = useState(initialCategory === "out" ? "out" : "all"),
    [sort, setSort] = useState("featured"),
    [filters, setFilters] = useState(false);
  const items = data.products.filter(
    (p) =>
      (!onlySaved || saved.includes(p.id)) &&
      (cat === "all" || p.categoryId === cat) &&
      (stock === "all" || inStock(p) === (stock === "in")) &&
      [
        p.name,
        p.originalName,
        p.originalFabric,
        p.sku,
        p.fabric,
        data.categories.find((c) => c.id === p.categoryId)?.name,
        ...p.variants.map((v) => variantText(p, v)),
        ...p.variants.flatMap((v) => v.options?.map((o) => o.value) || []),
        ...(p.specifications ?? []).map((f) => f.label + " " + f.value),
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
          <div className="eyebrow">{t("Wholesale collection")}</div>
          <h2>
            {onlySaved ? t("Your wishlist") : data.settings.collectionTitle}
          </h2>
          <p className="muted">
            {onlySaved
              ? t("Styles saved on this device.")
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
              aria-label={t("Find products")}
              placeholder={t("Search products")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon"
                aria-label={t("Clear search")}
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
            <SlidersHorizontal size={16} />
            {t("Filters")}
          </button>
        </div>
        <div className="chips">
          {[
            ["all", t("All styles")],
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
            {t("Out of stock")}
          </button>
        </div>
      </div>
      {filters && (
        <div className="filter-bar">
          <label className="field">
            {t("Availability")}
            <select
              aria-label={t("Availability")}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            >
              <option value="all">{t("All stock")}</option>
              <option value="in">{t("In stock")}</option>
              <option value="out">{t("Out of stock")}</option>
            </select>
          </label>
          <label className="field">
            {t("Sort by")}
            <select
              aria-label={t("Sort by")}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">{t("Featured")}</option>
              <option value="low">{t("Price · low to high")}</option>
              <option value="high">{t("Price · high to low")}</option>
              <option value="name">{t("Name · A to Z")}</option>
            </select>
          </label>
        </div>
      )}
      <div className="catalog-results">
        <span role="status">
          {items.length} {t(items.length === 1 ? "product" : "products")}
        </span>
        {filtered && (
          <button className="textbtn" onClick={resetFilters}>
            {t("Reset filters")}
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
                showWishlist: presentation(data.settings).showWishlist,
              }}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <b>
            {onlySaved
              ? t("No matching saved styles")
              : t("No matching products")}
          </b>
          {t("Try another category or search.")}
        </div>
      )}
    </section>
  );
}
export function Product({ p, data, saved, toggle, onAdd }) {
  const first = p.variants.find((v) => v.stock >= minQty(p)) || p.variants[0];
  const [vid, setVid] = useState(first.id),
    [pic, setPic] = useState(0),
    [qty, setQty] = useState(minQty(p));
  const v = p.variants.find((v) => v.id === vid) || first,
    c = data.categories.find((c) => c.id === p.categoryId);
  function select(v) {
    setVid(v.id);
    setQty(minQty(p));
  }
  const fields = fieldsFor(p);
  function choices(index) {
    const preceding = fields.slice(0, index);
    return p.variants.filter((candidate) =>
      preceding.every(
        (field) =>
          optionValue(candidate, field.id) === optionValue(v, field.id),
      ),
    );
  }
  function chooseOption(index, value) {
    const field = fields[index];
    const matching = choices(index).filter(
      (candidate) => optionValue(candidate, field.id) === value,
    );
    const keep = matching.find((candidate) =>
      fields
        .slice(index + 1)
        .every(
          (next) => optionValue(candidate, next.id) === optionValue(v, next.id),
        ),
    );
    select(
      keep?.stock
        ? keep
        : matching.find((candidate) => candidate.stock) || keep || matching[0],
    );
  }
  const related = data.products.filter((x) => x.id !== p.id).slice(0, 4);
  return (
    <main className="wrap detail">
      <a className="crumb" href="#/catalogue">
        <ArrowLeft size={14} />
        {t("Catalogue")}
        <ChevronRight size={13} />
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
                  aria-label={t("Product photo") + " " + (i + 1)}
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
            {rupees(v.price)} <small>{t("/ piece")}</small>
          </p>
          <p className="muted">{p.description}</p>
          <hr />
          <div className="stack">
            {fields.map((field, index) => (
              <div key={field.id}>
                <h3>{local(p, field.label)}</h3>
                <div
                  className="row options"
                  role="group"
                  aria-label={local(p, field.label)}
                >
                  {[
                    ...new Set(
                      choices(index).map((candidate) =>
                        optionValue(candidate, field.id),
                      ),
                    ),
                  ].map((value) => (
                    <button
                      key={value}
                      className={
                        "pill " +
                        (value === optionValue(v, field.id) ? "active" : "")
                      }
                      aria-pressed={value === optionValue(v, field.id)}
                      onClick={() => chooseOption(index, value)}
                    >
                      {local(p, value)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p className={"availability " + (!v.stock ? "none" : "")}>
              {v.stock
                ? v.stock + " " + t("pieces available")
                : t("Out of stock")}
            </p>
            {(minQty(p) > 1 || stepQty(p) > 1) && (
              <p className="muted">
                {t("Minimum quantity")}: {minQty(p)} · {t("Pack increment")}:{" "}
                {stepQty(p)}
              </p>
            )}
            <div className="row purchase-actions">
              <div className="stepper">
                <button
                  type="button"
                  aria-label={t("Decrease Quantity")}
                  disabled={qty - stepQty(p) < minQty(p)}
                  onClick={() => setQty(qty - stepQty(p))}
                >
                  −
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  aria-label={t("Increase Quantity")}
                  disabled={qty + stepQty(p) > Math.min(v.stock, 10000)}
                  onClick={() => setQty(qty + stepQty(p))}
                >
                  +
                </button>
              </div>
              <button
                className="btn"
                disabled={!validQty(p, qty) || qty > v.stock}
                onClick={() => onAdd(p, v, qty)}
              >
                {t("Add to bag")}
                <Plus size={16} />
              </button>
              {presentation(data.settings).showWishlist && (
                <button
                  className="icon"
                  aria-label={t("Save style")}
                  aria-pressed={saved.includes(p.id)}
                  onClick={() => toggle(p.id)}
                >
                  <Heart
                    size={20}
                    fill={saved.includes(p.id) ? "currentColor" : "none"}
                  />
                </button>
              )}
            </div>
          </div>
          <hr />
          {(p.fabric || p.specifications?.length > 0) && (
            <dl className="product-specifications">
              {p.fabric && (
                <div>
                  <dt>{t("Fabric")}</dt>
                  <dd>{p.fabric}</dd>
                </div>
              )}
              {(p.specifications ?? []).map((f, i) => (
                <div key={i}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {fields.length > 0 && (
            <details>
              <summary>{t("Variant wholesale rates")}</summary>
              <table>
                <thead>
                  <tr>
                    {fields.map((field) => (
                      <th key={field.id}>{local(p, field.label)}</th>
                    ))}
                    <th>{t("Price")}</th>
                    <th>{t("Stock")}</th>
                  </tr>
                </thead>
                <tbody>
                  {p.variants.map((variant) => (
                    <tr key={variant.id}>
                      {fields.map((field) => (
                        <td key={field.id}>
                          {local(p, optionValue(variant, field.id))}
                        </td>
                      ))}
                      <td>{rupees(variant.price)}</td>
                      <td>{variant.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          {p.video && (
            <a
              className="textbtn"
              href={p.video}
              target="_blank"
              rel="noreferrer"
            >
              <Play size={15} />
              {t("Product video")}
            </a>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="related">
          <h2>{t("More from the catalogue")}</h2>
          <div className="product-grid">
            {related.map((x) => (
              <ProductCard
                key={x.id}
                p={x}
                categories={data.categories}
                saved={saved.includes(x.id)}
                toggle={toggle}
                showWishlist={presentation(data.settings).showWishlist}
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
        <img
          src={media(s.heroImage)}
          alt={t("Wholesale innerwear collection")}
        />
      </div>
    </section>
  );
}
export function Branches({ data, onSelect, current }) {
  return (
    <section className="wrap editorial">
      <div className="eyebrow">{t("Visit the studio")}</div>
      <h1>{t("Our branches")}</h1>
      <div className="branch-grid">
        {data.branches.map((b) => (
          <article className="branch-card" key={b.id}>
            <MapPin size={24} />
            <h2>{b.name}</h2>
            {b.designation && (
              <small className="eyebrow">{b.designation}</small>
            )}
            <p>{b.address}</p>
            <p className="muted">{b.hours}</p>
            <a href={"tel:+" + b.whatsapp} className="textbtn">
              +{b.whatsapp}
            </a>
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
                  {t("Directions")}
                  <ArrowUpRight size={15} />
                </a>
              )}
            </div>
            <button className="btn secondary" onClick={() => onSelect(b.id)}>
              {current === b.id ? (
                <>
                  <Check size={15} />
                  {t("Selected branch")}
                </>
              ) : (
                t("Order from this branch")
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
