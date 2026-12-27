import React, { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  ListPlus,
  MapPin,
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  Grid2X2,
  House,
  Menu,
  X,
  ArrowRight,
  Phone,
  ChevronDown,
} from "lucide-react";
import { read, request, media, Dialog } from "./core";
import { t, setDisplayLanguage, displayCatalogue } from "./i18n";
import { presentation, applyTheme, validQty } from "./presentation";
import { Hero, Catalogue, Product, Branches } from "./Shop";
import { ContentPage, HomeContent, PriceList } from "./Content";
import { Bag, Account } from "./Checkout";
import "./base.css";
import "./shop.css";
import "./design.css";
import "./market.css";
import { BulkOrder } from "./BulkOrder";
function useSaved(key, initial) {
  const [value, set] = useState(() => read(key, initial));
  useEffect(
    () => localStorage.setItem(key, JSON.stringify(value)),
    [key, value],
  );
  return [value, set];
}
const routeNow = () =>
  location.hash.slice(1) ||
  (location.pathname !== "/" ? location.pathname : "/");
function App() {
  const [route, setRoute] = useState(routeNow),
    [raw, setRaw] = useState(null),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState("");
  const [lang, setLang] = useSaved("apexa-language", null),
    [cart, setCart] = useSaved("apexa-bag", []),
    [saved, setSaved] = useSaved("apexa-saved", []),
    [preferred, setBranch] = useSaved("apexa-branch", "");
  const [token, setToken] = useState(
      () => sessionStorage.getItem("shop-token") || "",
    ),
    [profile, setProfile] = useState(null),
    [authReturn, setAuthReturn] = useState(
      () => sessionStorage.getItem("shop-return") || "/account",
    );
  const cfg = presentation(raw?.settings),
    chosenLang = lang || cfg.defaultLanguage;
  setDisplayLanguage(chosenLang);
  if (raw) applyTheme(raw.settings);
  useEffect(() => {
    if (!raw) return;
    let icon = document.querySelector("link[rel=icon]");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.append(icon);
    }
    if (raw.settings.favicon || raw.settings.logo)
      icon.href = media(raw.settings.favicon || raw.settings.logo);
  }, [raw]);
  const data = useMemo(
    () => (raw ? displayCatalogue(raw) : null),
    [raw, chosenLang],
  );
  async function refresh() {
    try {
      setRaw(await request("/catalog", { token }));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    refresh();
    const focus = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener("focus", focus);
    const id = setInterval(focus, 45000);
    return () => {
      window.removeEventListener("focus", focus);
      clearInterval(id);
    };
  }, [token]);
  useEffect(() => {
    const fn = () => {
      setRoute(routeNow());
      setMenu(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  async function refreshProfile() {
    if (!token) return;
    try {
      const result = await request("/auth/me", { token });
      if (!result.customer)
        throw Object.assign(new Error("Please sign in."), { status: 401 });
      setProfile(result.customer);
    } catch (e) {
      if (e.status === 401) {
        sessionStorage.removeItem("shop-token");
        setToken("");
        setProfile(null);
      }
    }
  }
  useEffect(() => {
    refreshProfile();
  }, [token, route]);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(""), 2800);
      return () => clearTimeout(id);
    }
  }, [toast]);
  useEffect(() => {
    if (data)
      document.title =
        data.settings.name +
        " · " +
        (route.startsWith("/product/")
          ? data.products.find((p) => "/product/" + p.id === route)?.name ||
            t("Product")
          : data.settings.catalogueLabel);
  }, [route, data]);
  const go = (path) => {
    setMenu(false);
    if (route !== path) location.hash = path;
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const requireLogin = (path) => {
    setAuthReturn(path);
    sessionStorage.setItem("shop-return", path);
    go("/login");
  };
  const login = (r) => {
    sessionStorage.setItem("shop-token", r.token);
    setToken(r.token);
    setProfile(r.customer);
    sessionStorage.removeItem("shop-return");
    go(authReturn || "/account");
    setAuthReturn("/account");
  };
  async function logout() {
    try {
      await request("/auth/logout", { method: "POST", token });
    } finally {
      sessionStorage.removeItem("shop-token");
      setToken("");
      setProfile(null);
      go("/login");
    }
  }
  if (!data)
    return (
      <main className="loading">
        <div className="loading-card">
          <div className="loading-mark">
            <ShoppingBag />
          </div>
          <h1>{t("Wholesale studio")}</h1>
          <p>{error ? t(error) : t("Loading the catalogue…")}</p>
          {error && (
            <button className="btn" onClick={refresh}>
              {t("Retry connection")}
            </button>
          )}
        </div>
      </main>
    );
  const s = data.settings,
    branch = data.branches.some((b) => b.id === preferred)
      ? preferred
      : data.branches[0]?.id || "",
    selectedBranch = data.branches.find((b) => b.id === branch);
  const toggle = (id) =>
    setSaved((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  const change = (item, qty) =>
    setCart((old) =>
      old
        .map((r) =>
          r.productId === item.productId && r.variantId === item.variantId
            ? { ...r, qty }
            : r,
        )
        .filter((r) => r.qty > 0),
    );
  function batchAdd(entries) {
    if (!cfg.enableCartAndCheckout) return false;
    const next = cart.map((r) => ({ ...r }));
    for (const { p, v, qty } of entries) {
      const old = next.find(
        (r) => r.productId === p.id && r.variantId === v.id,
      );
      const sum = (old?.qty || 0) + qty;
      if (
        !Number.isInteger(qty) ||
        qty <= 0 ||
        !validQty(p, sum) ||
        sum > Math.min(v.stock, 10000)
      ) {
        setToast("Quantity does not match the minimum or pack size.");
        return false;
      }
      if (old) old.qty = sum;
      else next.push({ productId: p.id, variantId: v.id, qty: sum });
    }
    if (next.length > 150) {
      setToast("Too many distinct variants in cart");
      return false;
    }
    setCart(next);
    setToast("Added to your bag");
    return true;
  }
  function add(p, v, qty) {
    return batchAdd([{ p, v, qty }]);
  }
  const nav = [
    ["/catalogue", s.catalogueLabel],
    ...(cfg.showQuickOrder && cfg.enableCartAndCheckout
      ? [["/quick-order", t("Quick order")]]
      : []),
    ...(s.sections.length ? [["/studio", s.studioLabel]] : []),
    ...(data.branches.length ? [["/branches", s.branchesLabel]] : []),
  ];
  const sectionNav = s.sections
    .filter(
      (x) =>
        x.showInNav ??
        [
          "manufacturing",
          "range",
          "seller-services",
          "sell-online",
          "social",
        ].includes(x.key),
    )
    .map((x) => ["/section/" + x.key, x.title]);
  const bagCount = cart.reduce((n, r) => n + r.qty, 0),
    product =
      route.startsWith("/product/") &&
      data.products.find((x) => "/product/" + x.id === route);
  const brand = (
    <a className="brand" href="#/">
      {s.logo ? (
        <img src={media(s.logo)} alt="" />
      ) : (
        <span className="brand-mark">
          {s.name.trim().slice(0, 1).toUpperCase()}
        </span>
      )}
      <span>
        <strong>{s.name}</strong>
        <small>{s.tagline}</small>
      </span>
    </a>
  );
  function reorder(items) {
    const lines = items
      .filter((r) =>
        data.products.some(
          (p) =>
            p.id === r.productId &&
            p.variants.some((v) => v.id === r.variantId && v.stock >= r.qty) &&
            validQty(p, r.qty),
        ),
      )
      .map((r) => ({
        productId: r.productId,
        variantId: r.variantId,
        qty: r.qty,
      }));
    if (!lines.length) {
      setToast("No matching products");
      return;
    }
    setCart(lines);
    if (lines.length !== items.length)
      setToast("Some items are no longer available.");
    go("/cart");
  }
  return (
    <>
      <header className="site-header">
        <div className="utility">
          <div className="wrap utility-inner">
            <span>{cfg.showAnnouncement ? s.announcement : s.location}</span>
            <div className="utility-actions">
              {selectedBranch && (
                <a href={"tel:+" + selectedBranch.whatsapp}>
                  <Phone size={13} />
                  <span>{t("Call branch")}</span>
                </a>
              )}
              <label className="lang-switch">
                <select
                  aria-label={t("Language")}
                  value={chosenLang}
                  onChange={(e) => setLang(e.target.value)}
                >
                  <option value="gu">ગુજરાતી</option>
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
            </div>
          </div>
        </div>
        <div className="wrap header-main">
          {brand}
          <form
            className="global-search"
            onSubmit={(e) => {
              e.preventDefault();
              go("/catalogue");
            }}
          >
            <Search size={19} />
            <input
              aria-label={t("Search catalogue")}
              placeholder={t("Search products")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              className="search-submit"
              type="submit"
              aria-label={t("Search catalogue")}
            >
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="header-actions">
            {cfg.showWishlist && (
              <a
                className="header-action desktop-action"
                href="#/wishlist"
                aria-label={t("Wishlist")}
              >
                <Heart size={21} />
                <span>{t("Saved")}</span>
              </a>
            )}
            <a
              className="header-action desktop-action"
              href={profile ? "#/account" : "#/login"}
              aria-label={t("Customer account")}
            >
              <UserRound size={21} />
              <span>{profile ? t("Account") : t("Sign in")}</span>
            </a>
            {cfg.enableCartAndCheckout && (
              <a
                className="header-cart"
                href="#/cart"
                aria-label={t("Open bag") + ", " + bagCount}
              >
                <ShoppingBag size={21} />
                <span>{t("Bag")}</span>
                <b>{bagCount}</b>
              </a>
            )}
            <button
              className="mobile-toggle icon"
              onClick={() => setMenu(true)}
              aria-label={t("Menu")}
            >
              <Menu size={23} />
            </button>
          </div>
        </div>
        <div className="nav-divider">
          <nav className="wrap primary-nav">
            <a className={route === "/" ? "active" : ""} href="#/">
              {t("Home")}
            </a>
            {nav.map(([url, label]) => (
              <a
                key={url}
                href={"#" + url}
                className={route.startsWith(url) ? "active" : ""}
              >
                {label}
              </a>
            ))}
            {!!sectionNav.length && (
              <details className="nav-more">
                <summary>
                  {t("Information")} <ChevronDown size={14} />
                </summary>
                <div>
                  {sectionNav.map(([url, label]) => (
                    <a
                      key={url}
                      href={"#" + url}
                      onClick={(e) =>
                        (e.currentTarget.closest("details").open = false)
                      }
                    >
                      {label}
                    </a>
                  ))}
                </div>
              </details>
            )}
            {cfg.showBranchBar && selectedBranch && (
              <label className="header-branch">
                <MapPin size={15} />
                <select
                  aria-label={t("Choose branch")}
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                >
                  {data.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} />
              </label>
            )}
          </nav>
        </div>
      </header>
      {error && (
        <p className="wrap notice">
          {t("Catalogue update failed.")}{" "}
          <button onClick={refresh}>{t("Retry")}</button>
        </p>
      )}
      {route === "/" ||
      route.startsWith("/catalogue") ||
      route === "/wishlist" ? (
        <main>
          {route === "/" && cfg.showHero && <Hero s={s} />}
          {route === "/" && s.trustBadges?.length > 0 && (
            <div className="wrap trust-strip">
              {s.trustBadges.map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
          )}
          {route === "/" && (
            <section className="wrap category-strip">
              <div className="category-strip-head">
                <h2>{t("Shop by category")}</h2>
                <a className="textbtn" href="#/catalogue">
                  {t("View all")} <ArrowRight size={15} />
                </a>
              </div>
              <div className="category-tiles">
                {data.categories
                  .filter(
                    (c) =>
                      c.image ||
                      data.products.some((p) => p.categoryId === c.id),
                  )
                  .map((c) => {
                    const photo =
                      c.image ||
                      data.products.find((p) => p.categoryId === c.id)
                        ?.images[0];
                    return (
                      <a
                        className="category-tile"
                        key={c.id}
                        href={"#/catalogue/" + c.id}
                      >
                        {photo ? (
                          <img src={media(photo)} alt="" />
                        ) : (
                          <span className="category-symbol">
                            <Grid2X2 size={25} />
                          </span>
                        )}
                        <strong>{c.name}</strong>
                      </a>
                    );
                  })}
              </div>
            </section>
          )}
          <Catalogue
            key={route}
            data={data}
            initialCategory={
              route.startsWith("/catalogue/") ? route.split("/")[2] : "all"
            }
            saved={saved}
            toggle={toggle}
            query={query}
            setQuery={setQuery}
            onlySaved={route === "/wishlist"}
            home={route === "/"}
          />
          {cfg.showPriceList &&
            data.pricesVisible !== false &&
            route !== "/wishlist" && (
              <div className="wrap price-list-row">
                <PriceList token={token} />
              </div>
            )}
          {route === "/" && (
            <>
              {cfg.showAbout && (
                <section className="wrap studio-band">
                  <div>
                    <h2>{s.aboutTitle}</h2>
                    <p>{s.about}</p>
                  </div>
                  <a className="btn secondary" href="#/studio">
                    {t("Explore our studio")} <ArrowRight size={16} />
                  </a>
                </section>
              )}
              <HomeContent data={data} branch={branch} />
            </>
          )}
        </main>
      ) : product ? (
        <Product
          key={product.id}
          p={product}
          data={data}
          saved={saved}
          toggle={toggle}
          onAdd={add}
          onBatch={batchAdd}
          cart={cart}
          branch={selectedBranch}
        />
      ) : route === "/quick-order" &&
        cfg.showQuickOrder &&
        cfg.enableCartAndCheckout ? (
        <main className="wrap quick-page">
          <a className="crumb" href="#/catalogue">
            {t("Back to catalogue")}
          </a>
          <BulkOrder
            products={data.products}
            data={data}
            cart={cart}
            onBatch={batchAdd}
          />
        </main>
      ) : route === "/cart" && cfg.enableCartAndCheckout ? (
        <Bag
          data={data}
          cart={cart}
          change={change}
          clear={() => {
            setCart([]);
            sessionStorage.removeItem("shop-order");
          }}
          branch={branch}
          setBranch={setBranch}
          profile={profile}
          token={token}
          requireLogin={() => requireLogin("/cart")}
          onConflict={async () => {
            await Promise.all([refresh(), refreshProfile()]);
          }}
        />
      ) : ["/login", "/register", "/account"].includes(route) ? (
        <Account
          key={route}
          mode={route === "/register" ? "register" : "login"}
          profile={profile}
          token={token}
          selectedBranch={selectedBranch}
          onLogin={login}
          onLogout={logout}
          reorder={reorder}
          config={{ ...cfg, pricesVisible: data.pricesVisible !== false }}
          returning={authReturn === "/cart"}
        />
      ) : route === "/branches" ? (
        <Branches
          data={data}
          current={branch}
          onSelect={(id) => {
            setBranch(id);
            setToast("Order branch updated");
          }}
        />
      ) : route === "/studio" ? (
        <ContentPage data={data} branch={branch} />
      ) : route.startsWith("/section/") ? (
        <ContentPage
          data={data}
          branch={branch}
          sectionKey={route.split("/")[2]}
        />
      ) : (
        <main className="wrap editorial">
          <h1>{t("Page unavailable")}</h1>
          <a href="#/catalogue" className="btn">
            {t("Back to catalogue")}
          </a>
        </main>
      )}
      <footer className="site-footer">
        <div className="wrap footer-main">
          <div className="footer-brand">
            {brand}
            <p>{s.footer}</p>
          </div>
          <div>
            <h3>{s.catalogueLabel}</h3>
            {nav.map(([url, label]) => (
              <a href={"#" + url} key={url}>
                {label}
              </a>
            ))}
            {data.categories.slice(0, 6).map((c) => (
              <a href={"#/catalogue/" + c.id} key={c.id}>
                {c.name}
              </a>
            ))}
          </div>
          <div>
            <h3>{t("Information")}</h3>
            {s.sections.map((x) => (
              <a key={x.key} href={"#/section/" + x.key}>
                {x.title}
              </a>
            ))}
          </div>
          <div>
            <h3>{t("Contact us")}</h3>
            {data.branches.map((b) => (
              <a href={"tel:+" + b.whatsapp} key={b.id}>
                {b.name} · +{b.whatsapp}
              </a>
            ))}
            {s.supportPhone && (
              <a href={"tel:" + s.supportPhone}>{s.supportPhone}</a>
            )}
            {s.supportEmail && (
              <a href={"mailto:" + s.supportEmail}>{s.supportEmail}</a>
            )}
            {s.address && <p>{s.address}</p>}
            {s.map && (
              <a href={s.map} target="_blank" rel="noreferrer">
                {t("View map")}
              </a>
            )}
            {s.links.map((l, i) => (
              <a href={l.url} key={i} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            ))}
          </div>
        </div>
      </footer>
      <nav className="bottom-nav">
        {[
          [House, t("Home"), "/"],
          [Grid2X2, t("Catalogue"), "/catalogue"],
          ...(cfg.showQuickOrder && cfg.enableCartAndCheckout
            ? [[ListPlus, t("Quick order"), "/quick-order"]]
            : cfg.showWishlist
              ? [[Heart, t("Saved"), "/wishlist"]]
              : []),
          ...(cfg.enableCartAndCheckout
            ? [
                [
                  ShoppingBag,
                  t("Bag") + (bagCount ? " · " + bagCount : ""),
                  "/cart",
                ],
              ]
            : []),
          [UserRound, t("Account"), profile ? "/account" : "/login"],
        ].map(([Icon, label, path]) => (
          <a
            key={path}
            href={"#" + path}
            aria-current={route === path ? "page" : undefined}
          >
            <Icon size={19} />
            <span>{label}</span>
          </a>
        ))}
      </nav>
      {menu && (
        <Dialog title={t("Menu")} onClose={() => setMenu(false)}>
          <div className="pad stack">
            {[
              ["/", t("Home")],
              ...nav,
              ...sectionNav,
              ...(cfg.showWishlist ? [["/wishlist", t("Saved")]] : []),
              ["/account", t("Account")],
              ...(cfg.enableCartAndCheckout ? [["/cart", t("Bag")]] : []),
            ].map(([path, label]) => (
              <button
                key={path}
                className="btn secondary"
                onClick={() => go(path)}
              >
                {label}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {toast && (
        <div role="status" className="flash">
          {t(toast)}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
