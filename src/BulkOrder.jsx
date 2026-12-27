import React, { useState, useMemo } from "react";
import {
  Search,
  ShoppingBag,
  Plus,
  Package,
  ArrowRight,
  CheckCircle2,
  ListPlus,
} from "lucide-react";
import { t, local } from "./i18n";
import { media, rupees } from "./core";
import { minQty, stepQty, validQty, presentation } from "./presentation";
import { unitRate } from "./pricing";
import { variantText } from "./product-options";
const key = (p, v) => p.id + "::" + v.id;
export function BulkOrder({ products, data, cart, onBatch, embedded = false }) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("all"),
    [values, setValues] = useState({}),
    [message, setMessage] = useState(""),
    [onlyAvailable, setOnlyAvailable] = useState(true);
  const cfg = presentation(data.settings);
  const all = products.flatMap((p) =>
    p.variants.map((v) => ({ p, v, k: key(p, v) })),
  );
  const rows = all.filter(
    ({ p, v }) =>
      (category === "all" || p.categoryId === category) &&
      (!cfg.showStockStatus || !onlyAvailable || v.stock >= minQty(p)) &&
      [
        p.name,
        p.originalName,
        p.sku,
        variantText(p, v),
        ...(v.options?.map((o) => o.value) || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const selected = all
    .filter((r) => Number(values[r.k]) > 0)
    .map((r) => ({
      ...r,
      qty: Number(values[r.k]),
      old:
        cart.find((x) => x.productId === r.p.id && x.variantId === r.v.id)
          ?.qty || 0,
    }));
  const invalid = selected.some(
    (r) => !validQty(r.p, r.qty + r.old) || r.qty + r.old > r.v.stock,
  );
  const total = selected.reduce(
    (sum, r) =>
      sum +
      unitRate(r.v, r.qty + r.old) * (r.qty + r.old) -
      unitRate(r.v, r.old) * r.old,
    0,
  );
  const update = (r, value) => {
    setValues((old) => ({ ...old, [r.k]: value }));
    setMessage("");
  };
  function submit() {
    if (invalid || !selected.length) return;
    if (onBatch(selected.map((r) => ({ p: r.p, v: r.v, qty: r.qty })))) {
      setMessage(t("Selected items added to your bag"));
      setValues({});
    }
  }
  return (
    <section className={"bulk-panel " + (embedded ? "is-embedded" : "")}>
      <header className="bulk-heading">
        <div>
          <h2>{t("Quick order")}</h2>
          <p>
            {t("Enter quantities for multiple variants and add them together.")}
          </p>
        </div>
        <ListPlus size={26} />
      </header>
      {!embedded && (
        <div className="bulk-filters">
          <label className="catalog-search">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Search product, SKU or variant")}
            />
          </label>
          <select
            aria-label={t("Category")}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">{t("All categories")}</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {cfg.showStockStatus && (
        <label className="bulk-availability">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          {t("Available items only")}
        </label>
      )}
      <div className="bulk-table">
        <div className="bulk-row bulk-labels">
          <span>{t("Product / variant")}</span>
          <span>{data.pricesVisible !== false ? t("Unit price") : ""}</span>
          <span>{cfg.showStockStatus ? t("Availability") : ""}</span>
          <span>{t("Quantity")}</span>
        </div>
        {rows.map((r) => {
          const { p, v, k } = r,
            old =
              cart.find((x) => x.productId === p.id && x.variantId === v.id)
                ?.qty || 0,
            q = Number(values[k]) || 0,
            remaining = Math.max(0, Math.min(v.stock, 10000) - old),
            first = old ? stepQty(p) : minQty(p);
          const error = q > 0 && (!validQty(p, old + q) || q > remaining);
          return (
            <div className={"bulk-row " + (error ? "invalid" : "")} key={k}>
              <div className="bulk-product">
                {!embedded && (
                  <img src={media(p.images[0])} alt="" loading="lazy" />
                )}
                <div>
                  {!embedded && (
                    <a href={"#/product/" + p.id}>
                      <b>{p.name}</b>
                    </a>
                  )}
                  <b className="bulk-variant">
                    {variantText(p, v) || t("Standard")}
                  </b>
                  <small>
                    {p.sku}
                    {old > 0 ? " · " + old + " " + t("In cart") : ""}
                  </small>
                </div>
              </div>
              <div className="bulk-rate">
                {data.pricesVisible !== false && (
                  <>
                    <b>{rupees(unitRate(v, q + old || minQty(p)) / 100)}</b>
                    {v.tiers?.length > 0 && (
                      <small>
                        {v.tiers
                          .map((x) => x.minQty + "+ " + rupees(x.price))
                          .join(" · ")}
                      </small>
                    )}
                  </>
                )}
              </div>
              <div className="bulk-stock">
                {cfg.showStockStatus &&
                  (remaining >= first ? (
                    <span className="stock-indicator">
                      {cfg.showStockQuantity
                        ? remaining + " " + t("pieces available")
                        : t("In stock")}
                    </span>
                  ) : (
                    <span className="out-indicator">{t("Out of stock")}</span>
                  ))}
              </div>
              <div className="bulk-qty">
                <input
                  aria-label={
                    t("Quantity") + " " + p.name + " " + variantText(p, v)
                  }
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={remaining}
                  step={1}
                  placeholder="0"
                  value={values[k] ?? ""}
                  disabled={remaining < first}
                  onChange={(e) => update(r, e.target.value)}
                />
                <button
                  className="icon"
                  aria-label={t("Increase Quantity")}
                  disabled={
                    (q + first > remaining && q === 0) ||
                    (q + stepQty(p) > remaining && q > 0)
                  }
                  onClick={() => update(r, q ? q + stepQty(p) : first)}
                >
                  <Plus size={15} />
                </button>
              </div>
              {error && (
                <small className="bulk-error">
                  {t("Quantity does not match the minimum or pack size.")}
                </small>
              )}
            </div>
          );
        })}
        {!rows.length && (
          <div className="empty">
            <Package />
            <p>{t("No matching products")}</p>
          </div>
        )}
      </div>
      <div className="bulk-bottom">
        <div>
          <b>
            {selected.reduce((n, r) => n + r.qty, 0)} {t("pieces selected")}
          </b>
          {data.pricesVisible !== false && (
            <small>
              {t("Change to cart total")}: {rupees(total / 100)}
            </small>
          )}
        </div>
        <button
          className="btn"
          disabled={!selected.length || invalid}
          onClick={submit}
        >
          <ShoppingBag size={18} />
          {t("Add selected items")}
        </button>
        <a className="textbtn" href="#/cart">
          {t("View cart")}
          <ArrowRight size={15} />
        </a>
      </div>
      {message && (
        <p className="bulk-message" role="status">
          <CheckCircle2 size={18} />
          {message}
        </p>
      )}
    </section>
  );
}
