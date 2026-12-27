import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  FileDown,
  Phone,
  MessageCircle,
  MapPin,
} from "lucide-react";
import { t } from "./i18n";
import { request, rupees } from "./core";
export function PriceList({ token }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function download() {
    setBusy(true);
    setError("");
    try {
      const blob = await request("/catalog/price-list", { blob: true, token });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "wholesale-price-list.pdf";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="price-list-action">
      <button className="btn secondary" disabled={busy} onClick={download}>
        <FileDown size={17} />
        {busy ? t("Preparing PDF…") : t("Download price list")}
      </button>
      {error && <small role="alert">{t(error)}</small>}
    </div>
  );
}
function Contact({ branch }) {
  return (
    <form
      className="stack contact-form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        window.open(
          "https://wa.me/" +
            branch.whatsapp +
            "?text=" +
            encodeURIComponent(
              "Wholesale enquiry\nName: " +
                f.name +
                "\nPhone: " +
                f.phone +
                "\nEmail: " +
                f.email +
                "\nMessage: " +
                f.message,
            ),
          "_blank",
          "noopener,noreferrer",
        );
      }}
    >
      <div className="contact-fields">
        <label className="field">
          {t("Your name")}
          <input name="name" required maxLength={120} />
        </label>
        <label className="field">
          {t("Phone")}
          <input name="phone" type="tel" required maxLength={25} />
        </label>
        <label className="field">
          {t("Email")}
          <input name="email" type="email" maxLength={160} />
        </label>
      </div>
      <label className="field">
        {t("Message")}
        <textarea name="message" required maxLength={1500} />
      </label>
      <button className="btn green" disabled={!branch}>
        <MessageCircle size={17} />
        {t("Send enquiry")}
      </button>
    </form>
  );
}
function ContactLinks({ data, branch }) {
  return (
    <div className="content-actions">
      {branch && (
        <>
          <a
            className="btn green"
            href={"https://wa.me/" + branch.whatsapp}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={16} />
            {t("Contact on WhatsApp")}
          </a>
          <a className="btn secondary" href={"tel:+" + branch.whatsapp}>
            <Phone size={16} />
            {t("Call branch")}
          </a>
        </>
      )}
    </div>
  );
}
export function Section({ section, data, branch, preview = false }) {
  const b = data.branches.find((x) => x.id === branch);
  return (
    <article
      className={"cms-section " + (preview ? "cms-preview" : "")}
      id={section.key}
    >
      <div className="cms-heading">
        <div>
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </div>
        {preview && (
          <a
            className="section-arrow"
            aria-label={t("Read more") + " " + section.title}
            href={"#/section/" + section.key}
          >
            <ArrowUpRight size={21} />
          </a>
        )}
      </div>
      {!preview && (
        <>
          {!!section.cards?.length && (
            <div className="cms-cards">
              {section.cards.map((c, i) => (
                <div className="cms-card" key={i}>
                  <h3>{c.title}</h3>
                  {section.showPrices !== false && c.price != null && (
                    <strong className="service-price">{rupees(c.price)}</strong>
                  )}
                  <p>{c.body}</p>
                  {c.items?.length > 0 && (
                    <ul>
                      {c.items.map((item, j) => (
                        <li key={j}>{item}</li>
                      ))}
                    </ul>
                  )}
                  {c.url && (
                    <a
                      className="textbtn"
                      target="_blank"
                      rel="noreferrer"
                      href={c.url}
                    >
                      {t("Read more")} <ArrowUpRight size={15} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
          {section.key === "social" && (
            <div className="content-actions">
              {data.settings.links.map((l, i) => (
                <a
                  className="btn secondary"
                  key={i}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {l.label}
                  <ArrowUpRight size={16} />
                </a>
              ))}
            </div>
          )}
          {section.key === "reviews" && (
            <div className="cms-cards">
              {data.branches
                .filter((x) => x.map)
                .map((x) => (
                  <div className="cms-card" key={x.id}>
                    <h3>{x.name}</h3>
                    {x.rating != null && (
                      <>
                        <strong className="service-price">
                          ★ {x.rating.toFixed(1)}
                        </strong>
                        <p>
                          {x.reviewCount ?? 0} {t("reviews")} ·{" "}
                          {t("Reference snapshot")}
                        </p>
                      </>
                    )}
                    <a
                      className="textbtn"
                      href={x.map}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("View Google reviews")}
                      <ArrowUpRight size={16} />
                    </a>
                  </div>
                ))}
            </div>
          )}
          {section.key === "contact" && <Contact branch={b} />}
          {[
            "seller-services",
            "sell-online",
            "social",
            "contact",
            "manufacturing",
          ].includes(section.key) && <ContactLinks data={data} branch={b} />}
        </>
      )}
    </article>
  );
}
export function ContentPage({ data, branch, sectionKey }) {
  const sections = sectionKey
    ? data.settings.sections.filter((s) => s.key === sectionKey)
    : data.settings.sections;
  return (
    <main className="wrap editorial cms-page">
      <a className="crumb" href="#/catalogue">
        {t("Back to catalogue")}
      </a>
      {!sections.length ? (
        <h1>{t("Page unavailable")}</h1>
      ) : (
        sections.map((s) => (
          <Section key={s.key} section={s} data={data} branch={branch} />
        ))
      )}
    </main>
  );
}
export function HomeContent({ data, branch }) {
  const sections = data.settings.sections.filter(
    (s) =>
      s.showInHome ??
      !["privacy", "terms", "faq", "contact", "size-guide"].includes(s.key),
  );
  return (
    <div className="wrap home-content">
      {sections.map((s) => (
        <Section
          key={s.key}
          section={s}
          data={data}
          branch={branch}
          preview={false}
        />
      ))}
    </div>
  );
}
