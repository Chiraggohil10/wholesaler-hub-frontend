import { t, setDisplayLanguage, displayCatalogue } from "./i18n";
import { ContentPage, HomeContent, PriceList } from "./Content";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  MapPin,
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  Grid2X2,
  House,
  Menu,
} from "lucide-react";
import { read, request, Dialog, media } from "./core";
import { Hero, Catalogue, Product, Studio, Branches } from "./Shop";
import { Bag, Account } from "./Checkout";
import "./base.css";
import "./shop.css";
function useSaved(key, initial) {
  const [v, set] = useState(() => read(key, initial));
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(v));
  }, [v, key]);
  return [v, set];
}
const routeNow = () => location.hash.slice(1) || "/";
function App() {
  const [route, setRoute] = useState(routeNow),
    [rawData, setData] = useState(null),
    [error, setError] = useState(""),
    [modal, setModal] = useState(""),
    [query, setQuery] = useState(""),
    [toast, setToast] = useState("");
  const [lang, setLang] = useSaved("apexa-language", "gu");
  setDisplayLanguage(lang);
  const data = React.useMemo(
    () => (rawData ? displayCatalogue(rawData) : null),
    [rawData, lang],
  );
  const [cart, setCart] = useSaved("apexa-bag", []),
    [saved, setSaved] = useSaved("apexa-saved", []),
    [preferred, setBranch] = useSaved("apexa-branch", "");
  const [token, setToken] = useState(
      () => sessionStorage.getItem("shop-token") || "",
    ),
    [profile, setProfile] = useState(null);
  async function refresh() {
    try {
      setData(await request("/catalog"));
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
  }, []);
  useEffect(() => {
    const fn = () => {
      setRoute(routeNow());
      setModal("");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  async function refreshProfile() {
    if (!token) return;
    try {
      const result = await request("/auth/me", { token });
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
  }, [token]);
  useEffect(() => {
    if (modal === "bag" || modal === "account") refreshProfile();
  }, [modal]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 2500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    if (data)
      document.title =
        (route.startsWith("/product/")
          ? (data.products.find((p) => "/product/" + p.id === route)?.name ||
              t("Product")) + " · "
          : "") + data.settings.name;
  }, [route, data]);
  if (!data)
    return (
      <main className="loading">
        <h1>{t("Wholesale studio")}</h1>
        {error ? (
          <>
            <p>{t(error)}</p>
            <button className="btn" onClick={refresh}>
              {t("Retry connection")}
            </button>
          </>
        ) : (
          <p>{t("Loading the catalogue…")}</p>
        )}
      </main>
    );
  const s = data.settings,
    branch = data.branches.some((b) => b.id === preferred)
      ? preferred
      : data.branches[0]?.id || "";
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
  function add(p, v, qty) {
    const old = cart.find((r) => r.productId === p.id && r.variantId === v.id),
      sum = (old?.qty || 0) + qty;
    if (sum > Math.min(v.stock, 10000)) {
      setToast("Requested quantity exceeds available stock.");
      return;
    }
    if (old) change(old, sum);
    else setCart([...cart, { productId: p.id, variantId: v.id, qty }]);
    setToast("Added to your bag");
  }
  const go = (path) => {
    setModal("");
    if (route !== path) location.hash = path;
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const nav = [
    ["/catalogue", s.catalogueLabel],
    ["/studio", s.studioLabel],
    ["/branches", s.branchesLabel],
  ];
  const selectedBranch = data.branches.find((b) => b.id === branch);
  const sectionNav = s.sections
    .filter((x) =>
      [
        "manufacturing",
        "range",
        "seller-services",
        "sell-online",
        "social",
      ].includes(x.key),
    )
    .map((x) => ["/section/" + x.key, x.title]);
  const bagCount = cart.reduce((n, r) => n + r.qty, 0);
  const merchant = (
    <a className="brand" href="#/">
      <img src={s.logo ? media(s.logo) : "/mark.svg"} alt="" />
      <span>
        <strong>{s.name}</strong>
        <small>{s.tagline}</small>
      </span>
    </a>
  );
  const product =
    route.startsWith("/product/") &&
    data.products.find((x) => "/product/" + x.id === route);
  return (
    <>
      <div className="ribbon">
        <div className="wrap">
          <span>
            <i /> {s.announcement}
          </span>
          <a href="#/branches">
            <MapPin size={12} />
            {s.location}
          </a>
          <label className="lang-switch">
            <span>{t("Language")}</span>
            <select
              aria-label={t("Language")}
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="gu">ગુજરાતી</option>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </label>
        </div>
      </div>
      <header className="mast">
        <div className="wrap mast-inner">
          {merchant}
          <nav>
            {nav.map(([url, label]) => (
              <a
                key={url}
                className={route === url ? "current" : ""}
                href={"#" + url}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="row actions">
            <button
              className="icon"
              aria-label={t("Search catalogue")}
              onClick={() => setModal("search")}
            >
              <Search size={20} />
            </button>
            <button
              className="icon optional"
              aria-label={t("Wishlist")}
              onClick={() => go("/wishlist")}
            >
              <Heart size={20} />
            </button>
            <button
              className="icon optional"
              aria-label={t("Customer account")}
              onClick={() => setModal("account")}
            >
              <UserRound size={20} />
            </button>
            <button
              className="bag-button"
              aria-label={t("Open bag") + ", " + bagCount + " " + t("items")}
              onClick={() => setModal("bag")}
            >
              <ShoppingBag size={17} />
              <span>{t("Bag")}</span>
              <b>{bagCount}</b>
            </button>
            <button
              className="icon mobile-menu"
              aria-label={t("Menu")}
              onClick={() => setModal("menu")}
            >
              <Menu size={21} />
            </button>
          </div>
        </div>
      </header>
      <div className="wrap branch-toolbar">
        <label>
          <MapPin size={16} />
          <span>{t("Order branch")}</span>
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
        </label>
        {selectedBranch && (
          <a className="textbtn" href={"tel:+" + selectedBranch.whatsapp}>
            {t("Call branch")} · +{selectedBranch.whatsapp}
          </a>
        )}
      </div>
      <nav className="wrap category-nav" aria-label={t("Catalogue")}>
        <a href="#/">{t("Home")}</a>
        {data.categories.map((c) => (
          <a key={c.id} href={"#/catalogue/" + c.id}>
            {c.name}
          </a>
        ))}
        <a href="#/catalogue/out">{t("Out of stock")}</a>
        {sectionNav.map(([url, label]) => (
          <a key={url} href={"#" + url}>
            {label}
          </a>
        ))}
      </nav>
      {error && (
        <p className="wrap notice">
          {t("Catalogue update failed.")}
          <button onClick={refresh}>{t("Retry")}</button>
        </p>
      )}
      {route === "/" ||
      route.startsWith("/catalogue") ||
      route === "/wishlist" ? (
        <main>
          {route === "/" && <Hero s={s} />}
          <Catalogue
            key={route}
            {...{
              data,
              initialCategory: route.startsWith("/catalogue/")
                ? route.split("/")[2]
                : "all",
              saved,
              toggle,
              query,
              setQuery,
              onlySaved: route === "/wishlist",
            }}
          />
          <div className="wrap price-list-row">
            <PriceList />
          </div>
          {route === "/" && (
            <>
              <section className="wrap studio-band">
                <div>
                  <div className="eyebrow">{s.tagline}</div>
                  <h2>{s.aboutTitle}</h2>
                  <p>{s.about}</p>
                </div>
                <a href="#/studio" className="btn secondary">
                  {t("Explore our studio")}
                  <ArrowRight size={16} />
                </a>
              </section>
              <HomeContent data={data} branch={branch} />
            </>
          )}
        </main>
      ) : product ? (
        <Product
          key={product.id}
          p={product}
          {...{ data, saved, toggle, onAdd: add }}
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
          <a className="textbtn" href="#/catalogue">
            {t("Back to catalogue")}
          </a>
        </main>
      )}
      <footer>
        <div className="wrap footer-inner">
          <div>
            {merchant}
            <p>{s.footer}</p>
          </div>
          <div className="footer-links">
            {nav.map(([url, label]) => (
              <a key={url} href={"#" + url}>
                {label}
              </a>
            ))}
            {s.sections.map((x) => (
              <a key={x.key} href={"#/section/" + x.key}>
                {x.title}
              </a>
            ))}
            {s.links.map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            ))}
          </div>
        </div>
      </footer>
      <div className="bottom-nav">
        {[
          [House, t("Home"), () => go("/"), "/"],
          [Grid2X2, t("Catalogue"), () => go("/catalogue"), "/catalogue"],
          [Heart, t("Saved"), () => go("/wishlist"), "/wishlist"],
          [
            ShoppingBag,
            t("Bag") + (bagCount ? " · " + bagCount : ""),
            () => setModal("bag"),
          ],
          [UserRound, t("Account"), () => setModal("account")],
        ].map(([Icon, label, fn, path]) => (
          <button
            key={label}
            onClick={fn}
            aria-current={path === route ? "page" : undefined}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>
      {modal === "bag" && (
        <Bag
          {...{
            data,
            cart,
            change,
            clear: () => {
              setCart([]);
              sessionStorage.removeItem("shop-order");
            },
            branch,
            setBranch,
            profile,
            token,
            onConflict: async () => {
              await Promise.all([refresh(), refreshProfile()]);
            },
            close: () => setModal(""),
          }}
        />
      )}
      {modal === "account" && (
        <Account
          {...{
            profile,
            token,
            selectedBranch,
            close: () => setModal(""),
            onLogin: (r) => {
              sessionStorage.setItem("shop-token", r.token);
              setToken(r.token);
              setProfile(r.customer);
            },
            onLogout: async () => {
              try {
                await request("/auth/logout", { method: "POST", token });
              } finally {
                sessionStorage.removeItem("shop-token");
                setToken("");
                setProfile(null);
                setModal("");
              }
            },
          }}
        />
      )}
      {modal === "menu" && (
        <Dialog title={t("Menu")} onClose={() => setModal("")}>
          <div className="pad stack">
            {[
              ["/", t("Home")],
              ...nav,
              ...sectionNav,
              ["/wishlist", t("Wishlist")],
            ].map(([url, label]) => (
              <button
                className="btn secondary"
                key={url}
                onClick={() => go(url)}
              >
                {label}
              </button>
            ))}
            <button
              className="btn secondary"
              onClick={() => setModal("account")}
            >
              {t("Your account")}
            </button>
          </div>
        </Dialog>
      )}
      {modal === "search" && (
        <Dialog title={t("Search the catalogue")} onClose={() => setModal("")}>
          <form
            className="pad stack"
            onSubmit={(e) => {
              e.preventDefault();
              go("/catalogue");
            }}
          >
            <label className="field">
              {t("Product, fabric or SKU")}
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Try Rib Sporty")}
              />
            </label>
            <button className="btn">
              {t("Search catalogue")}
              <Search size={16} />
            </button>
          </form>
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
