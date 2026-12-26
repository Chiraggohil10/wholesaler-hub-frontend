import React, { useEffect, useState } from "react";
import {
  FileDown,
  MessageCircle,
  ShoppingBag,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { Dialog, Stepper, media, request, rupees } from "./core";
import { variantText } from "./product-options";
export function Bag({
  data,
  cart,
  change,
  clear,
  branch,
  setBranch,
  close,
  profile,
  token,
  onConflict,
}) {
  const [name, setName] = useState(
      profile?.name || sessionStorage.getItem("shop-name") || "",
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [link, setLink] = useState("");
  const rows = cart.map((row) => {
    const p = data.products.find((p) => p.id === row.productId);
    return { ...row, p, v: p?.variants.find((v) => v.id === row.variantId) };
  });
  const total = rows.reduce(
      (n, r) => n + Math.round((r.v?.price || 0) * 100) * r.qty,
      0,
    ),
    balance = profile?.balance || 0;
  const selectedBranch = data.branches.find((b) => b.id === branch);
  const unavailable = rows.some((r) => !r.v || r.v.stock < r.qty);
  useEffect(() => {
    setLink("");
    setError("");
  }, [cart, branch, name]);
  async function checkout(e) {
    e.preventDefault();
    const action = e.nativeEvent.submitter?.value || "pdf";
    setError("");
    setBusy(action);
    try {
      const body = {
        name: (profile?.name || name).trim(),
        branchId: branch,
        items: cart,
        expected: { total, balance, whatsapp: selectedBranch.whatsapp },
      };
      sessionStorage.setItem("shop-name", body.name);
      if (action === "pdf") {
        const blob = await request("/checkout/pdf", {
            method: "POST",
            body,
            token,
            blob: true,
          }),
          url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "wholesale-order-3x5.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const fingerprint = JSON.stringify([profile?.id || "guest", body]);
        let last;
        try {
          last = JSON.parse(sessionStorage.getItem("shop-order"));
        } catch {}
        const requestId =
          last?.fingerprint === fingerprint ? last.id : crypto.randomUUID();
        sessionStorage.setItem(
          "shop-order",
          JSON.stringify({ fingerprint, id: requestId }),
        );
        const result = await request("/checkout/whatsapp", {
          method: "POST",
          token,
          body: { ...body, requestId },
        });
        setLink(result.url);
        window.location.assign(result.url);
      }
    } catch (e) {
      setError(e.message);
      if (e.status === 409 || e.status === 401) await onConflict();
    } finally {
      setBusy("");
    }
  }
  return (
    <Dialog drawer title="Your bag" onClose={close}>
      {!rows.length ? (
        <div className="pad">
          <div className="empty">
            <ShoppingBag />
            <b>Your bag is empty</b>Choose a size and colour from the catalogue.
          </div>
        </div>
      ) : (
        <div className="pad stack">
          <p className="muted">
            {rows.length}{" "}
            {rows.length === 1 ? "style / variant" : "styles / variants"}
          </p>
          {rows.map((r) => (
            <article className="bag-row" key={r.variantId + r.productId}>
              {r.p && <img src={media(r.p.images[0])} alt="" />}
              <div>
                <h3>{r.p?.name || "Unavailable product"}</h3>
                <small>
                  {r.v
                    ? [variantText(r.p, r.v), rupees(r.v.price) + " / piece"]
                        .filter(Boolean)
                        .join(" · ")
                    : "Variant unavailable"}
                </small>
                <div className="row">
                  <Stepper
                    value={r.qty}
                    max={r.v?.stock || 0}
                    onChange={(q) => change(r, q)}
                  />
                  <button
                    className="icon"
                    aria-label={"Remove " + (r.p?.name || "item")}
                    onClick={() => change(r, 0)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <b>{rupees((r.v?.price || 0) * r.qty)}</b>
            </article>
          ))}
          <form onSubmit={checkout} className="stack checkout-form">
            <label className="field">
              Customer name
              <input
                required
                maxLength="120"
                value={profile?.name || name}
                readOnly={!!profile}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
            <label className="field">
              Order branch
              <select
                aria-label="Order branch"
                value={branch}
                required
                onChange={(e) => setBranch(e.target.value)}
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · +{b.whatsapp}
                  </option>
                ))}
              </select>
            </label>
            {data.branches.find((b) => b.id === branch) && (
              <p className="checkout-branch-note">
                Your order will open a WhatsApp conversation with the selected
                branch.
              </p>
            )}
            <div className="totals">
              <div>
                <span>Bill total</span>
                {rupees(total / 100)}
              </div>
              <div>
                <span>Old balance</span>
                {rupees(balance / 100)}
              </div>
              <div>
                <strong>Net payable</strong>
                <strong>{rupees((total + balance) / 100)}</strong>
              </div>
            </div>
            {unavailable && (
              <p className="notice">
                Stock has changed. Reduce or remove the unavailable items.
              </p>
            )}
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            <button
              className="btn green full"
              value="whatsapp"
              disabled={
                !!busy ||
                unavailable ||
                !selectedBranch ||
                (!!token && !profile)
              }
            >
              <MessageCircle size={18} />
              {busy === "whatsapp" ? "Preparing order…" : "Confirm on WhatsApp"}
            </button>
            <button
              className="btn teal full"
              value="pdf"
              disabled={
                !!busy ||
                unavailable ||
                !selectedBranch ||
                (!!token && !profile)
              }
            >
              <FileDown size={17} />
              {busy === "pdf"
                ? "Preparing PDF…"
                : "Download bill PDF · 3 × 5 in"}
            </button>
            {link && (
              <a href={link} className="textbtn">
                Open WhatsApp again <ArrowUpRight size={15} />
              </a>
            )}
            <button type="button" className="textbtn" onClick={clear}>
              Clear bag
            </button>
          </form>
        </div>
      )}
    </Dialog>
  );
}
export function Account({ close, profile, token, onLogin, onLogout }) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState([]);
  useEffect(() => {
    if (profile)
      request("/me/orders", { token })
        .then(setOrders)
        .catch((e) => setError(e.message));
  }, [profile, token]);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await request("/auth/" + mode, {
        method: "POST",
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      onLogin(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        profile
          ? "Your account"
          : mode === "login"
            ? "Customer sign in"
            : "Create an account"
      }
      onClose={close}
    >
      <div className="pad stack">
        {error && <p className="notice">{error}</p>}
        {profile ? (
          <>
            <p>
              <b>{profile.name}</b>
              <br />
              {profile.email}
            </p>
            <h3>My orders</h3>
            {orders.length ? (
              orders.map((o) => (
                <article className="order-line" key={o.id}>
                  <strong>
                    {o.bill.branch.name} · {rupees(o.bill.payable / 100)}
                  </strong>
                  <p>
                    {o.bill.stamp} · {o.status}
                  </p>
                </article>
              ))
            ) : (
              <p className="muted">
                Your WhatsApp order requests will appear here.
              </p>
            )}
            <button className="btn secondary" onClick={onLogout}>
              Sign out
            </button>
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            {mode === "register" && (
              <label className="field">
                Your name
                <input
                  required
                  name="name"
                  maxLength="120"
                  autoComplete="name"
                />
              </label>
            )}
            <label className="field">
              Email
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label className="field">
              Password
              <input
                name="password"
                type="password"
                required
                minLength="8"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </label>
            <button className="btn" disabled={busy}>
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
            <button
              type="button"
              className="textbtn"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login"
                ? "New customer? Create an account"
                : "Already registered? Sign in"}
            </button>
          </form>
        )}
      </div>
    </Dialog>
  );
}
