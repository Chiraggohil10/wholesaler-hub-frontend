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
  Grid2X2,
  List,
  ListPlus,
  Share2,
} from "lucide-react";
import { BulkOrder } from "./BulkOrder";
import { unitRate } from "./pricing";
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
  showStockQuantity = true,
  showQuickOrder = true,
  pricesVisible = true,
  showStockStatus = true,
  requiresLogin = false,
}) {
  const category = categories.find((c) => c.id === p.categoryId)?.name;
  const stock = p.variants.reduce((n, v) => n + v.stock, 0),
    variants = p.variants.length,
    prices = p.variants.map((v) => v.price),
    hasSlabs = p.variants.some((v) => v.tiers?.length);
  const fields = fieldsFor(p).slice(0, 2);
  return (
    <article className="card market-card">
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
        {showStockStatus && !inStock(p) && (
          <span className="sold">{t("Sold out")}</span>
        )}
        {pricesVisible && hasSlabs && inStock(p) && (
          <span className="price-badge">{t("Bulk rates")}</span>
        )}
      </div>
      <div className="card-foot">
        <div className="product-meta">
          <small>{category}</small>
          <small>{p.sku}</small>
        </div>
        <h3>
          <a href={prodUrl(p.id)}>{p.name}</a>
        </h3>
        {pricesVisible ? (
          <div className="market-price">
            <strong>{rupees(rate(p))}</strong>
            {Math.max(...prices) !== rate(p) && (
              <small>– {rupees(Math.max(...prices))}</small>
            )}
            <small>{t("/ piece")}</small>
          </div>
        ) : (
          <div className="rate-hidden">
            {requiresLogin ? (
              <a href="#/login">{t("Login to view wholesale rate")}</a>
            ) : (
              t("Contact for wholesale rate")
            )}
          </div>
        )}
        {pricesVisible && p.mrp && <small>MRP: {rupees(p.mrp)}</small>}
        <div className="market-variants">
          {fields.map((f) => {
            const values = [
              ...new Set(p.variants.map((v) => local(p, optionValue(v, f.id)))),
            ];
            return (
              <span key={f.id}>
                {local(p, f.label)}: {values.slice(0, 3).join(", ")}
                {values.length > 3 ? " +" + (values.length - 3) : ""}
              </span>
            );
          })}
          {!fields.length && <span>{p.fabric || t("Standard")}</span>}
        </div>
        <div className="market-stock">
          {showStockStatus && (
            <>
              <span className={inStock(p) ? "stock-dot" : "stock-dot out"} />
              <span>
                {inStock(p)
                  ? showStockQuantity
                    ? stock + " " + t("pieces available")
                    : t("In stock")
                  : t("Out of stock")}
              </span>
            </>
          )}
          <span className="market-moq">
            {t("MOQ")}: {minQty(p)}
          </span>
        </div>
        <a
          className="card-cta"
          href={prodUrl(p.id)}
          aria-label={t("Choose options for") + " " + p.name}
        >
          {t("Choose options")} <ArrowRight size={16} />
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
  home = false,
}) {
  const cfg = presentation(data.settings);
  const [cat, setCat] = useState(
      initialCategory === "out" ? "all" : initialCategory,
    ),
    [stock, setStock] = useState(initialCategory === "out" ? "out" : "all"),
    [sort, setSort] = useState("featured"),
    [open, setOpen] = useState(false),
    [view, setView] = useState("grid"),
    [price, setPrice] = useState("all"),
    [facets, setFacets] = useState({}),
    [page, setPage] = useState(1);
  const searchable = (p) =>
    [
      p.name,
      p.originalName,
      p.sku,
      p.fabric,
      p.originalFabric,
      data.categories.find((c) => c.id === p.categoryId)?.name,
      ...p.variants.map((v) => variantText(p, v)),
      ...p.variants.flatMap((v) => v.options?.map((o) => o.value) || []),
      ...(p.specifications || []).map((f) => f.label + " " + f.value),
    ]
      .join(" ")
      .toLowerCase();
  const base = data.products.filter(
    (p) =>
      (!onlySaved || saved.includes(p.id)) &&
      (cat === "all" || p.categoryId === cat || p.subcategoryId === cat) &&
      searchable(p).includes(query.trim().toLowerCase()),
  );
  const options = {};
  for (const p of base) {
    for (const f of fieldsFor(p)) {
      const label = local(p, f.label);
      options[label] ??= new Set();
      for (const v of p.variants)
        options[label].add(local(p, optionValue(v, f.id)));
    }
  }
  const priceMax = Math.max(
    0,
    ...base.map((p) => Math.max(...p.variants.map((v) => v.price))),
  );
  const hasFacet = (v) =>
    Object.entries(facets).every(
      ([name, values]) => !values.length || values.includes(v[name]),
    );
  function matchesVariant(p, v) {
    const details = Object.fromEntries(
      fieldsFor(p).map((f) => [
        local(p, f.label),
        local(p, optionValue(v, f.id)),
      ]),
    );
    return (
      hasFacet(details) &&
      (data.pricesVisible === false ||
        price === "all" ||
        v.price <= Number(price)) &&
      (!cfg.showStockStatus ||
        stock === "all" ||
        v.stock >= minQty(p) === (stock === "in"))
    );
  }
  const filtered = base.filter((p) =>
    p.variants.some((v) => matchesVariant(p, v)),
  );
  const items = [...filtered];
  if (sort !== "featured")
    items.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "stock"
          ? b.variants.reduce((n, v) => n + v.stock, 0) -
            a.variants.reduce((n, v) => n + v.stock, 0)
          : (rate(a) - rate(b)) * (sort === "high" ? -1 : 1),
    );
  const totalPages = Math.max(1, Math.ceil(items.length / 16)),
    current = Math.min(page, totalPages),
    visible = items.slice((current - 1) * 16, current * 16);
  const reset = () => {
    setCat("all");
    setStock("all");
    setSort("featured");
    setPrice("all");
    setFacets({});
    setQuery("");
    setPage(1);
  };
  const active =
    cat !== "all" ||
    stock !== "all" ||
    price !== "all" ||
    Object.values(facets).some((v) => v.length) ||
    query.trim();
  const selectCategory = (id) => {
    setCat(id);
    setPrice("all");
    setFacets({});
    setPage(1);
  };
  const count = (id) =>
    data.products.filter(
      (p) =>
        (id === "all" || p.categoryId === id || p.subcategoryId === id) &&
        (!onlySaved || saved.includes(p.id)),
    ).length;
  const filters = (
    <div className="market-filters">
      <div className="filter-heading">
        <h3>{t("Filters")}</h3>
        {active && (
          <button className="textbtn" onClick={reset}>
            {t("Reset filters")}
          </button>
        )}
      </div>
      <div className="filter-group">
        <h4>{t("Categories")}</h4>
        {[
          ["all", t("All categories")],
          ...data.categories.map((c) => [c.id, c.name]),
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => selectCategory(id)}
            className={"filter-category " + (cat === id ? "selected" : "")}
          >
            <span>{label}</span>
            <small>{count(id)}</small>
          </button>
        ))}
      </div>
      {cfg.showStockStatus && (
        <div className="filter-group">
          <h4>{t("Availability")}</h4>
          {[
            ["all", "All products"],
            ["in", "In stock"],
            ["out", "Out of stock"],
          ].map(([id, label]) => (
            <label key={id} className="filter-check">
              <input
                type="radio"
                name="availability"
                checked={stock === id}
                onChange={() => {
                  setStock(id);
                  setPage(1);
                }}
              />
              {t(label)}
            </label>
          ))}
        </div>
      )}
      {data.pricesVisible !== false && priceMax > 0 && (
        <div className="filter-group">
          <h4>{t("Maximum unit price")}</h4>
          <div className="price-filter">
            <span>₹0</span>
            <b>{price === "all" ? rupees(priceMax) : rupees(price)}</b>
          </div>
          <input
            aria-label={t("Maximum unit price")}
            type="range"
            min={0}
            max={priceMax}
            step={1}
            value={price === "all" ? priceMax : price}
            onChange={(e) => {
              setPrice(Number(e.target.value));
              setPage(1);
            }}
          />
        </div>
      )}
      {Object.entries(options)
        .slice(0, 6)
        .map(([label, values]) => (
          <div className="filter-group" key={label}>
            <h4>{label}</h4>
            <div className="facet-values">
              {[...values]
                .sort((a, b) =>
                  a.localeCompare(b, undefined, { numeric: true }),
                )
                .map((v) => (
                  <label className="filter-check" key={v}>
                    <input
                      type="checkbox"
                      checked={(facets[label] || []).includes(v)}
                      onChange={(e) => {
                        setFacets((old) => ({
                          ...old,
                          [label]: e.target.checked
                            ? [...(old[label] || []), v]
                            : (old[label] || []).filter((x) => x !== v),
                        }));
                        setPage(1);
                      }}
                    />
                    {v}
                  </label>
                ))}
            </div>
          </div>
        ))}
    </div>
  );
  return (
    <section
      className={"catalog wrap market-catalog " + (home ? "market-home" : "")}
      id="catalogue"
    >
      <div className="market-title">
        <div>
          <h2>
            {onlySaved ? t("Your wishlist") : data.settings.collectionTitle}
          </h2>
          <p>
            {onlySaved
              ? t("Styles saved on this device.")
              : data.settings.collectionIntro}
          </p>
        </div>
        {cfg.enableCartAndCheckout && cfg.showQuickOrder && !onlySaved && (
          <a className="btn secondary market-quick-link" href="#/quick-order">
            <ListPlus size={17} />
            {t("Quick order")}
          </a>
        )}
      </div>
      <div className="market-mobile-cats">
        {[
          ["all", t("All categories")],
          ...data.categories.map((c) => [c.id, c.name]),
        ].map(([id, label]) => (
          <button
            key={id}
            className={"pill " + (cat === id ? "active" : "")}
            onClick={() => selectCategory(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="market-layout">
        <aside className={"market-sidebar " + (open ? "is-open" : "")}>
          {filters}
        </aside>
        <div className="market-results">
          <div className="market-toolbar">
            <div className="results-count">
              <b>{items.length}</b> {t("products")}
              {query && <span> · “{query}”</span>}
            </div>
            <div className="market-toolbar-actions">
              <button
                className="btn secondary filter-toggle"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
              >
                <SlidersHorizontal size={17} />
                {t("Filters")}
              </button>
              <label className="sort-control">
                <span>{t("Sort by")}</span>
                <select
                  aria-label={t("Sort by")}
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  {[
                    ["featured", "Featured"],
                    ["low", "Price · low to high"],
                    ["high", "Price · high to low"],
                    ["name", "Name · A to Z"],
                    ["stock", "Most stock"],
                  ]
                    .filter(
                      ([id]) =>
                        (data.pricesVisible !== false ||
                          !["low", "high"].includes(id)) &&
                        (cfg.showStockStatus || id !== "stock"),
                    )
                    .map(([id, label]) => (
                      <option value={id} key={id}>
                        {t(label)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="view-switch">
                <button
                  type="button"
                  aria-label={t("Grid view")}
                  aria-pressed={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <Grid2X2 size={17} />
                </button>
                <button
                  type="button"
                  aria-label={t("List view")}
                  aria-pressed={view === "list"}
                  onClick={() => setView("list")}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>
          {active && (
            <div className="filter-summary">
              <span>{t("Filtered results")}</span>
              <button className="textbtn" onClick={reset}>
                {t("Reset filters")} <X size={14} />
              </button>
            </div>
          )}
          {visible.length ? (
            <div
              className={
                "product-grid market-grid " +
                (view === "list" ? "list-view" : "")
              }
            >
              {visible.map((p) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  categories={data.categories}
                  saved={saved.includes(p.id)}
                  toggle={toggle}
                  showWishlist={cfg.showWishlist}
                  showStockQuantity={cfg.showStockQuantity}
                  showQuickOrder={cfg.showQuickOrder}
                  pricesVisible={data.pricesVisible !== false}
                  showStockStatus={cfg.showStockStatus}
                  requiresLogin={cfg.showPrices && cfg.showPricesOnlyAfterLogin}
                />
              ))}
            </div>
          ) : (
            <div className="empty market-empty">
              <Search size={30} />
              <h3>
                {onlySaved
                  ? t("No matching saved styles")
                  : t("No matching products")}
              </h3>
              <p>{t("Try another category or search.")}</p>
              <button className="btn secondary" onClick={reset}>
                {t("Reset filters")}
              </button>
            </div>
          )}
          {totalPages > 1 && (
            <div className="catalog-pagination">
              <button
                className="btn secondary"
                disabled={current === 1}
                onClick={() => setPage(current - 1)}
              >
                {t("Previous")}
              </button>
              <span>
                {current} / {totalPages}
              </span>
              <button
                className="btn secondary"
                disabled={current === totalPages}
                onClick={() => setPage(current + 1)}
              >
                {t("Next")}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
export function Product({
  p,
  data,
  saved,
  toggle,
  onAdd,
  onBatch,
  cart = [],
  branch,
}) {
  const cfg = presentation(data.settings);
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
          {data.pricesVisible !== false ? (
            <p className="detail-price">
              {rupees(unitRate(v, qty) / 100)} <small>{t("/ piece")}</small>
            </p>
          ) : (
            <p className="rate-hidden">
              {cfg.showPrices && cfg.showPricesOnlyAfterLogin ? (
                <a href="#/login">{t("Login to view wholesale rate")}</a>
              ) : (
                t("Contact for wholesale rate")
              )}
            </p>
          )}
          {data.pricesVisible !== false && p.mrp && (
            <p className="muted">MRP: {rupees(p.mrp)}</p>
          )}
          <p className="muted">{p.description}</p>
          {data.pricesVisible !== false && !!v.tiers?.length && (
            <div className="detail-tiers">
              <h3>{t("Quantity pricing")}</h3>
              <div className="tier-chips">
                <span
                  className={
                    qty < (v.tiers[0]?.minQty || Infinity) ? "chosen" : ""
                  }
                >
                  <small>{t("Base price")}</small>
                  <b>{rupees(v.price)}</b>
                </span>
                {v.tiers.map((tier, i) => (
                  <span
                    key={tier.minQty}
                    className={
                      qty >= tier.minQty &&
                      qty < (v.tiers[i + 1]?.minQty || Infinity)
                        ? "chosen"
                        : ""
                    }
                  >
                    <small>
                      {tier.minQty}+ {t("pieces")}
                    </small>
                    <b>{rupees(tier.price)}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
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
            {cfg.showStockStatus && (
              <p className={"availability " + (!v.stock ? "none" : "")}>
                {v.stock
                  ? cfg.showStockQuantity
                    ? v.stock + " " + t("pieces available")
                    : t("In stock")
                  : t("Out of stock")}
              </p>
            )}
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
              {cfg.enableCartAndCheckout ? (
                <button
                  className="btn"
                  disabled={!validQty(p, qty) || qty > v.stock}
                  onClick={() => onAdd(p, v, qty)}
                >
                  {t("Add to bag")}
                  <Plus size={16} />
                </button>
              ) : (
                <a
                  className="btn green"
                  href={
                    "https://wa.me/" +
                    (cfg.defaultWhatsAppNumber || branch?.whatsapp || "") +
                    "?text=" +
                    encodeURIComponent(
                      p.name +
                        " · " +
                        p.sku +
                        " · " +
                        variantText(p, v) +
                        " · " +
                        qty +
                        " pcs",
                    )
                  }
                >
                  {t("Inquire on WhatsApp")}
                </a>
              )}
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
                    {data.pricesVisible !== false && <th>{t("Price")}</th>}
                    {cfg.showStockStatus && <th>{t("Stock")}</th>}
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
                      {data.pricesVisible !== false && (
                        <td>{rupees(variant.price)}</td>
                      )}
                      {cfg.showStockStatus && (
                        <td>
                          {cfg.showStockQuantity
                            ? variant.stock
                            : variant.stock >= minQty(p)
                              ? t("In stock")
                              : t("Out of stock")}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          {cfg.enableMeeshoFlipkartLinks &&
            p.marketplaceLinks?.map((l, i) => (
              <a
                key={i}
                className="btn secondary"
                href={l.url}
                target="_blank"
                rel="noreferrer"
              >
                {l.label}
              </a>
            ))}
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
      {cfg.enableCartAndCheckout && cfg.showQuickOrder && (
        <BulkOrder
          products={[p]}
          data={data}
          cart={cart}
          onBatch={onBatch}
          embedded
        />
      )}
      <div className="product-share">
        <button
          className="btn secondary"
          onClick={async () => {
            try {
              if (navigator.share)
                await navigator.share({ title: p.name, url: location.href });
              else await navigator.clipboard.writeText(location.href);
            } catch {}
          }}
        >
          <Share2 size={16} />
          {t("Share product")}
        </button>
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
                showWishlist={cfg.showWishlist}
                pricesVisible={data.pricesVisible !== false}
                showStockStatus={cfg.showStockStatus}
                showStockQuantity={cfg.showStockQuantity}
                requiresLogin={cfg.showPrices && cfg.showPricesOnlyAfterLogin}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
export function Hero({ s }) {
  const [index, setIndex] = useState(0);
  const slides = [{ image: s.heroImage }, ...(s.heroSlides || [])];
  const active = slides[index % slides.length];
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
        <img src={media(active.image)} alt={active.label || s.name} />
        {active.url && (
          <a
            className="hero-slide-link"
            href={active.url}
            target="_blank"
            rel="noreferrer"
          >
            {active.label || t("View")} <ArrowUpRight size={14} />
          </a>
        )}
        {slides.length > 1 && (
          <div className="hero-slider-controls">
            {slides.map((slide, i) => (
              <button
                type="button"
                key={i}
                aria-label={t("Product photo") + " " + (i + 1)}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        )}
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
