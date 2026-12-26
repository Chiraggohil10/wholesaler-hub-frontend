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
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [modal, setModal] = useState(""),
    [query, setQuery] = useState(""),
    [toast, setToast] = useState("");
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
              "Product") + " · "
          : "") + data.settings.name;
  }, [route, data]);
  if (!data)
    return (
      <main className="loading">
        <h1>Wholesale studio</h1>
        {error ? (
          <>
            <p>{error}</p>
            <button className="btn" onClick={refresh}>
              Retry connection
            </button>
          </>
        ) : (
          <p>Loading the catalogue…</p>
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
              aria-label="Search catalogue"
              onClick={() => setModal("search")}
            >
              <Search size={20} />
            </button>
            <button
              className="icon optional"
              aria-label="Wishlist"
              onClick={() => go("/wishlist")}
            >
              <Heart size={20} />
            </button>
            <button
              className="icon optional"
              aria-label="Customer account"
              onClick={() => setModal("account")}
            >
              <UserRound size={20} />
            </button>
            <button
              className="bag-button"
              aria-label={"Open bag, " + bagCount + " items"}
              onClick={() => setModal("bag")}
            >
              <ShoppingBag size={17} />
              <span>Bag</span>
              <b>{bagCount}</b>
            </button>
            <button
              className="icon mobile-menu"
              aria-label="Menu"
              onClick={() => setModal("menu")}
            >
              <Menu size={21} />
            </button>
          </div>
        </div>
      </header>
      {error && (
        <p className="wrap notice">
          Catalogue update failed. <button onClick={refresh}>Retry</button>
        </p>
      )}
      {route === "/" || route === "/catalogue" || route === "/wishlist" ? (
        <main>
          {route === "/" && <Hero s={s} />}
          <Catalogue
            key={route}
            {...{
              data,
              saved,
              toggle,
              query,
              setQuery,
              onlySaved: route === "/wishlist",
            }}
          />
          {route === "/" && (
            <section className="wrap studio-band">
              <div>
                <div className="eyebrow">{s.tagline}</div>
                <h2>{s.aboutTitle}</h2>
                <p>{s.about}</p>
              </div>
              <a href="#/studio" className="btn secondary">
                Explore our studio <ArrowRight size={16} />
              </a>
            </section>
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
        <Studio s={s} />
      ) : (
        <main className="wrap editorial">
          <h1>Page unavailable</h1>
          <a className="textbtn" href="#/catalogue">
            Back to catalogue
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
          [House, "Home", () => go("/"), "/"],
          [Grid2X2, "Catalogue", () => go("/catalogue"), "/catalogue"],
          [Heart, "Saved", () => go("/wishlist"), "/wishlist"],
          [
            ShoppingBag,
            "Bag" + (bagCount ? " · " + bagCount : ""),
            () => setModal("bag"),
          ],
          [UserRound, "Account", () => setModal("account")],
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
        <Dialog title="Menu" onClose={() => setModal("")}>
          <div className="pad stack">
            {[["/", "Home"], ...nav, ["/wishlist", "Wishlist"]].map(
              ([url, label]) => (
                <button
                  className="btn secondary"
                  key={url}
                  onClick={() => go(url)}
                >
                  {label}
                </button>
              ),
            )}
            <button
              className="btn secondary"
              onClick={() => setModal("account")}
            >
              Your account
            </button>
          </div>
        </Dialog>
      )}
      {modal === "search" && (
        <Dialog title="Search the catalogue" onClose={() => setModal("")}>
          <form
            className="pad stack"
            onSubmit={(e) => {
              e.preventDefault();
              go("/catalogue");
            }}
          >
            <label className="field">
              Product, fabric or SKU
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try Rib Sporty"
              />
            </label>
            <button className="btn">
              Search catalogue <Search size={16} />
            </button>
          </form>
        </Dialog>
      )}
      {toast && (
        <div role="status" className="flash">
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
