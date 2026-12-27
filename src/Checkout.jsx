import { t } from "./i18n";
import React, { useEffect, useState } from "react";
import {
  FileDown,
  MessageCircle,
  ShoppingBag,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  UserRound,
  Eye,
  EyeOff,
  Package,
  RefreshCw,
} from "lucide-react";
import { Stepper, media, request, rupees } from "./core";
import { variantText } from "./product-options";
import { presentation, minQty, stepQty, validQty } from "./presentation";
import { unitRate, minOrderPaise } from "./pricing";
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function Bag({
  data,
  cart,
  change,
  clear,
  branch,
  setBranch,
  profile,
  token,
  requireLogin,
  onConflict,
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [result, setResult] = useState(null),
    [note, setNote] = useState(() => sessionStorage.getItem("shop-note") || ""),
    [purchaseRef, setPurchaseRef] = useState(
      () => sessionStorage.getItem("shop-po") || "",
    );
  useEffect(() => {
    sessionStorage.setItem("shop-note", note);
    sessionStorage.setItem("shop-po", purchaseRef);
  }, [note, purchaseRef]);
  const cfg = presentation(data.settings);
  const rows = cart.map((r) => {
    const p = data.products.find((p) => p.id === r.productId);
    return { ...r, p, v: p?.variants.find((v) => v.id === r.variantId) };
  });
  const total = rows.reduce(
      (n, r) => n + (r.v ? unitRate(r.v, r.qty) : 0) * r.qty,
      0,
    ),
    balance = profile?.balance || 0;
  const minimum = minOrderPaise(data.settings),
    belowMinimum = data.pricesVisible !== false && total < minimum;
  const savings = rows.reduce(
    (n, r) =>
      n +
      (r.v ? Math.round(r.v.price * 100) - unitRate(r.v, r.qty) : 0) * r.qty,
    0,
  );
  const selectedBranch = data.branches.find((b) => b.id === branch);
  const unavailable = rows.some(
    (r) => !r.v || r.v.stock < r.qty || !validQty(r.p, r.qty),
  );
  useEffect(() => setError(""), [cart, branch]);
  async function checkout(action) {
    if (!profile || !token) {
      requireLogin();
      return;
    }
    if (busy || unavailable || belowMinimum || !selectedBranch || !cart.length)
      return;
    setBusy(action);
    setError("");
    try {
      const body = {
        name: profile.name,
        branchId: branch,
        items: cart,
        note: note.trim(),
        purchaseRef: purchaseRef.trim(),
        ...(data.pricesVisible !== false
          ? {
              expected: {
                total,
                balance,
                whatsapp: cfg.defaultWhatsAppNumber || selectedBranch.whatsapp,
              },
            }
          : {}),
      };
      if (action === "pdf") {
        download(
          await request("/checkout/pdf", {
            method: "POST",
            body,
            token,
            blob: true,
          }),
          "wholesale-order-3x5.pdf",
        );
        return;
      }
      const fingerprint = JSON.stringify([profile.id, action, body]);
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
      const response = await request(
        "/checkout/" + (action === "whatsapp" ? "whatsapp" : "order"),
        { method: "POST", body: { ...body, requestId }, token },
      );
      setResult(response);
      clear();
      setNote("");
      setPurchaseRef("");
    } catch (e) {
      setError(e.message);
      if (e.status === 401) {
        await onConflict();
        requireLogin();
      } else if (e.status === 409) await onConflict();
    } finally {
      setBusy("");
    }
  }
  async function downloadSaved() {
    try {
      download(
        await request("/me/orders/" + result.id + "/pdf", {
          token,
          blob: true,
        }),
        "order-" + result.id.slice(0, 8) + ".pdf",
      );
    } catch (e) {
      setError(e.message);
    }
  }
  if (result)
    return (
      <main className="wrap checkout-page">
        <div className="success-card">
          <div className="success-icon">
            <CheckCircle2 size={36} />
          </div>
          <h1>{t("Order request saved")}</h1>
          <p>
            {t(
              "Your order is now visible to the selected branch. Stock and payment are confirmed by the branch.",
            )}
          </p>
          <p className="summary-note">
            {t(
              "Send your saved request on WhatsApp so the branch can prepare pickup or dispatch after confirmation.",
            )}
          </p>
          <div className="order-reference">
            <span>{t("Order reference")}</span>
            <strong>
              {result.orderNumber || "#" + result.id.slice(0, 8).toUpperCase()}
            </strong>
          </div>
          {result.url && (
            <a
              className="btn green full"
              href={result.url}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} />
              {t("Continue to WhatsApp")}
            </a>
          )}
          {cfg.showBillPdf && (
            <button className="btn secondary full" onClick={downloadSaved}>
              <FileDown size={18} />
              {t("Download bill PDF · 3 × 5 in")}
            </button>
          )}
          <a className="btn full" href="#/account">
            {t("My orders")} <ArrowRight size={17} />
          </a>
          <a className="textbtn" href="#/catalogue">
            {t("Back to catalogue")}
          </a>
          {error && (
            <p role="alert" className="notice">
              {t(error)}
            </p>
          )}
        </div>
      </main>
    );
  return (
    <main className="wrap checkout-page">
      <a href="#/catalogue" className="crumb">
        <ArrowLeft size={16} />
        {t("Back to catalogue")}
      </a>
      <div className="page-heading">
        <h1>{t("Your bag")}</h1>
        <p>
          {rows.length} {t("styles / variants")}
        </p>
      </div>
      {!rows.length ? (
        <div className="empty large-empty">
          <ShoppingBag size={30} />
          <h2>{t("Your bag is empty")}</h2>
          <p>{t("Choose a size and colour from the catalogue.")}</p>
          <a className="btn" href="#/catalogue">
            {t("Shop the catalogue")} <ArrowRight size={16} />
          </a>
        </div>
      ) : (
        <div className="checkout-layout">
          <section className="cart-panel">
            <div className="panel-heading">
              <h2>{t("Order items")}</h2>
              <button className="textbtn" type="button" onClick={clear}>
                {t("Clear bag")}
              </button>
            </div>
            {rows.map((r) => (
              <article className="cart-item" key={r.productId + r.variantId}>
                {r.p ? (
                  <img src={media(r.p.images[0])} alt="" />
                ) : (
                  <div className="cart-placeholder">
                    <Package />
                  </div>
                )}
                <div className="cart-item-info">
                  <a href={"#/product/" + r.productId}>
                    <h3>{r.p?.name || t("Unavailable product")}</h3>
                  </a>
                  <p>
                    {r.v ? variantText(r.p, r.v) : t("Variant unavailable")}
                  </p>
                  <small>
                    {r.v && data.pricesVisible !== false
                      ? rupees(unitRate(r.v, r.qty) / 100) + " " + t("/ piece")
                      : ""}
                  </small>
                  <div className="cart-item-controls">
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label={t("Decrease Quantity")}
                        disabled={!r.p || r.qty - stepQty(r.p) < minQty(r.p)}
                        onClick={() => change(r, r.qty - stepQty(r.p))}
                      >
                        −
                      </button>
                      <span>{r.qty}</span>
                      <button
                        type="button"
                        aria-label={t("Increase Quantity")}
                        disabled={
                          !r.v ||
                          r.qty + stepQty(r.p) > Math.min(r.v.stock, 10000)
                        }
                        onClick={() => change(r, r.qty + stepQty(r.p))}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="icon"
                      aria-label={t("Remove") + " " + (r.p?.name || t("item"))}
                      onClick={() => change(r, 0)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <strong className="cart-amount">
                  {data.pricesVisible !== false &&
                    rupees((r.v ? unitRate(r.v, r.qty) / 100 : 0) * r.qty)}
                </strong>
              </article>
            ))}
          </section>
          <aside className="summary-panel">
            <h2>{t("Order summary")}</h2>
            <div className="summary-account">
              <UserRound size={19} />
              <div>
                <b>{profile ? profile.name : t("Sign in to order")}</b>
                <small>
                  {profile
                    ? profile.email
                    : t("Your cart will be saved while you sign in.")}
                </small>
              </div>
              {!profile && (
                <button className="textbtn" onClick={requireLogin}>
                  {t("Sign in")}
                </button>
              )}
            </div>
            <label className="field">
              {t("Order branch")}
              <select
                aria-label={t("Order branch")}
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
            <div className="order-extra">
              <label className="field">
                {t("Purchase reference (optional)")}
                <input
                  maxLength={80}
                  value={purchaseRef}
                  onChange={(e) => setPurchaseRef(e.target.value)}
                  placeholder={t("Your purchase order number")}
                />
              </label>
              <label className="field">
                {t("Order notes (optional)")}
                <textarea
                  maxLength={400}
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("Pickup instructions or special requests")}
                />
              </label>
            </div>
            {data.pricesVisible !== false && savings > 0 && (
              <p className="bulk-saving">
                {t("Bulk pricing savings")}: {rupees(savings / 100)}
              </p>
            )}
            {belowMinimum && (
              <p className="notice">
                {t("Minimum order value")}: {rupees(minimum / 100)} · {t("Add")}{" "}
                {rupees((minimum - total) / 100)} {t("more to order")}
              </p>
            )}
            {data.pricesVisible !== false && (
              <div className="totals">
                <div>
                  <span>{t("Bill total")}</span>
                  <b>{rupees(total / 100)}</b>
                </div>
                <div>
                  <span>{t("Old balance")}</span>
                  <b>{profile ? rupees(balance / 100) : "—"}</b>
                </div>
                <div>
                  <strong>{t("Net payable")}</strong>
                  <strong>{rupees((total + balance) / 100)}</strong>
                </div>
              </div>
            )}
            {unavailable && (
              <p className="notice">
                {t(
                  "Stock has changed. Reduce or remove the unavailable items.",
                )}
              </p>
            )}
            {error && (
              <p className="notice" role="alert">
                {t(error)}
              </p>
            )}
            {!profile ? (
              <button className="btn full" onClick={requireLogin}>
                {t("Sign in to order")}
                <ArrowRight size={18} />
              </button>
            ) : (
              <>
                {(cfg.orderMode === "whatsapp" || cfg.orderMode === "both") && (
                  <button
                    className="btn green full"
                    onClick={() => checkout("whatsapp")}
                    disabled={
                      !!busy || unavailable || belowMinimum || !selectedBranch
                    }
                  >
                    <MessageCircle size={18} />
                    {busy === "whatsapp"
                      ? t("Preparing order…")
                      : t("Confirm on WhatsApp")}
                  </button>
                )}
                {(cfg.orderMode === "website" || cfg.orderMode === "both") && (
                  <button
                    className="btn full"
                    onClick={() => checkout("website")}
                    disabled={
                      !!busy || unavailable || belowMinimum || !selectedBranch
                    }
                  >
                    <ShoppingBag size={18} />
                    {busy === "website"
                      ? t("Preparing order…")
                      : t("Place order")}
                  </button>
                )}
                {cfg.showBillPdf && (
                  <button
                    className="btn secondary full"
                    onClick={() => checkout("pdf")}
                    disabled={
                      !!busy || unavailable || belowMinimum || !selectedBranch
                    }
                  >
                    <FileDown size={18} />
                    {busy === "pdf"
                      ? t("Preparing PDF…")
                      : t("Download bill PDF · 3 × 5 in")}
                  </button>
                )}
              </>
            )}
            <p className="summary-note">
              <ShieldCheck size={18} />
              {t(
                "No online payment. Your branch will confirm availability and payment.",
              )}
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
export function Account({
  mode = "login",
  profile,
  token,
  onLogin,
  onLogout,
  selectedBranch,
  reorder,
  config,
  returning,
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState([]),
    [showPassword, setShowPassword] = useState(false),
    [loading, setLoading] = useState(false);
  async function load() {
    if (!profile) return;
    setLoading(true);
    try {
      setOrders(await request("/me/orders", { token }));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    if (!profile) return;
    const id = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    return () => clearInterval(id);
  }, [profile?.id, token]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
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
  async function bill(o) {
    try {
      download(
        await request("/me/orders/" + o.id + "/pdf", { token, blob: true }),
        "order-" + o.id.slice(0, 8) + ".pdf",
      );
    } catch (e) {
      setError(e.message);
    }
  }
  async function resend(o) {
    try {
      const result = await request("/me/orders/" + o.id + "/whatsapp", {
        token,
      });
      window.location.assign(result.url);
    } catch (e) {
      setError(e.message);
    }
  }
  if (profile)
    return (
      <main className="wrap account-page">
        <div className="page-heading">
          <h1>{t("Your account")}</h1>
          <p>{t("My orders")}</p>
        </div>
        <div className="account-layout">
          <aside className="account-card">
            <div className="account-avatar">
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
            {profile.company && <p>{profile.company}</p>}
            {profile.phone && <p>{profile.phone}</p>}
            {config.pricesVisible && (
              <div className="account-balance">
                <span>{t("Old balance")}</span>
                <strong>{rupees(profile.balance / 100)}</strong>
              </div>
            )}
            <button className="btn secondary full" onClick={onLogout}>
              {t("Sign out")}
            </button>
          </aside>
          <section className="order-history">
            <div className="panel-heading">
              <h2>{t("My orders")}</h2>
              <button className="icon" aria-label={t("Refresh")} onClick={load}>
                <RefreshCw size={17} />
              </button>
            </div>
            {error && (
              <p role="alert" className="notice">
                {t(error)}
              </p>
            )}
            {loading ? (
              <p className="empty">{t("Loading the catalogue…")}</p>
            ) : orders.length ? (
              orders.map((o) => (
                <article className="history-card" key={o.id}>
                  <div className="history-head">
                    <div>
                      <strong>#{o.id.slice(0, 8).toUpperCase()}</strong>
                      <p>
                        {o.bill.stamp} · {o.bill.branch.name}
                      </p>
                    </div>
                    <span className={"status-tag " + o.status.toLowerCase()}>
                      {t(o.status)}
                    </span>
                  </div>
                  {o.status === "Ready for pickup" && (
                    <p className="pickup-message">
                      <CheckCircle2 size={18} />
                      {t(
                        "Your order is ready for pickup. Visit your selected branch.",
                      )}
                    </p>
                  )}
                  <div className="history-lines">
                    {o.bill.lines.map((l, i) => (
                      <div key={i}>
                        <span>
                          {l.name} · {l.qty}
                          {o.bill.showPrices !== false && config.pricesVisible
                            ? " × " + rupees(l.rate / 100)
                            : ""}
                        </span>
                        {o.bill.showPrices !== false &&
                          config.pricesVisible && (
                            <b>{rupees(l.total / 100)}</b>
                          )}
                      </div>
                    ))}
                  </div>
                  <div className="history-footer">
                    <b>
                      {o.bill.showPrices !== false && config.pricesVisible
                        ? t("Net payable") + " " + rupees(o.bill.payable / 100)
                        : t("Contact for wholesale rate")}
                    </b>
                    <div className="row">
                      {config.showBillPdf && (
                        <button
                          className="btn secondary"
                          onClick={() => bill(o)}
                        >
                          <FileDown size={15} />
                          PDF
                        </button>
                      )}
                      {config.enableCartAndCheckout && (
                        <button
                          className="btn secondary"
                          onClick={() => reorder(o.bill.lines)}
                        >
                          {t("Reorder")}
                        </button>
                      )}
                      {o.channel !== "website" &&
                        ["Requested", "Confirmed", "Ready for pickup"].includes(
                          o.status,
                        ) && (
                          <button
                            className="btn green"
                            onClick={() => resend(o)}
                          >
                            WhatsApp
                          </button>
                        )}
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty large-empty">
                <Package size={28} />
                <p>{t("Your WhatsApp order requests will appear here.")}</p>
                <a className="btn" href="#/catalogue">
                  {t("Shop the catalogue")}
                </a>
              </div>
            )}
          </section>
        </div>
      </main>
    );
  return (
    <main className="wrap auth-page">
      <div className="auth-intro">
        <div className="auth-benefits">
          <ShieldCheck size={32} />
          <h2>{t("Your wholesale account")}</h2>
          <p>
            {t(
              "Sign in to place orders, view bills and reorder your favourites.",
            )}
          </p>
          <div>
            <CheckCircle2 size={18} />
            {t("Order history")}
          </div>
          <div>
            <CheckCircle2 size={18} />
            {t("Secure account")}
          </div>
          <div>
            <CheckCircle2 size={18} />
            {t("Fast repeat ordering")}
          </div>
        </div>
      </div>
      <div className="auth-form">
        <div className="auth-tabs">
          <a href="#/login" className={mode === "login" ? "active" : ""}>
            {t("Sign in")}
          </a>
          <a href="#/register" className={mode === "register" ? "active" : ""}>
            {t("Create account")}
          </a>
        </div>
        <h1>
          {mode === "register" ? t("Create an account") : t("Customer sign in")}
        </h1>
        <p>
          {returning
            ? t("Sign in to continue your order.")
            : t("Your wholesale account")}
        </p>
        {error && (
          <p className="notice" role="alert">
            {t(error)}
          </p>
        )}
        <form className="stack" onSubmit={submit}>
          {mode === "register" && (
            <>
              <label className="field">
                {t("Your name")}
                <input
                  name="name"
                  required
                  maxLength={120}
                  autoComplete="name"
                />
              </label>
              <label className="field">
                {t("Shop / business name")}
                <input
                  name="company"
                  required
                  maxLength={120}
                  autoComplete="organization"
                />
              </label>
              <label className="field">
                {t("Mobile number")}
                <input
                  name="phone"
                  required
                  type="tel"
                  maxLength={25}
                  autoComplete="tel"
                />
              </label>
              <div className="registration-location">
                <label className="field">
                  {t("City")}
                  <input name="city" required maxLength={100} />
                </label>
                <label className="field">
                  {t("State")}
                  <input name="state" required maxLength={100} />
                </label>
              </div>
            </>
          )}
          <label className="field">
            {t("Email")}
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="field">
            {t("Password")}
            <div className="password-field">
              <input
                name="password"
                required
                minLength={8}
                maxLength={160}
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
              <button
                type="button"
                className="icon"
                aria-label={t(showPassword ? "Hide password" : "Show password")}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {mode === "login" && selectedBranch && (
            <a
              className="textbtn recovery"
              href={
                "https://wa.me/" +
                selectedBranch.whatsapp +
                "?text=" +
                encodeURIComponent(
                  t("Contact your branch for account recovery."),
                )
              }
              target="_blank"
              rel="noreferrer"
            >
              {t("Forgot password?")}
            </a>
          )}
          <button className="btn full" disabled={busy}>
            {busy
              ? t("Please wait…")
              : mode === "login"
                ? t("Sign in")
                : t("Create account")}
            <ArrowRight size={18} />
          </button>
        </form>
        <a className="textbtn" href="#/catalogue">
          <ArrowLeft size={15} />
          {t("Back to catalogue")}
        </a>
      </div>
    </main>
  );
}
