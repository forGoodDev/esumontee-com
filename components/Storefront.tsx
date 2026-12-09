"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  MapPin,
  Menu,
  Minus,
  Moon,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  catalog,
  categoryName,
  discountPercent,
  effectivePrice,
  formatMnt,
  productUrl,
  saleProducts,
  topCategories,
  type Product,
} from "@/lib/catalog";
import { STORE } from "@/lib/store";

interface CartItem {
  product: Product;
  qty: number;
}

interface DemoReceipt {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: string;
  total: number;
  createdAt: string;
}

const CORSET_ITEM = catalog.products.find((p) => p.id === 1009586);

function isShowroomOpen(now: Date | null): { open: boolean; text: string } {
  if (!now) return { open: true, text: "10:00 – 20:00" };
  const day = now.getDay();
  const weekend = day === 0 || day === 6;
  const openHour = weekend ? 11 : 10;
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = mins >= openHour * 60 && mins < 20 * 60;
  return { open, text: open ? "Одоо нээлттэй" : "Одоо хаалттай" };
}

export default function Storefront() {
  const [theme, setTheme] = useState<"day" | "night">("day");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedCat, setSelectedCat] = useState<number | "all" | "wishlist">("all");
  const [onlySale, setOnlySale] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "sale" | "price-asc" | "price-desc">("featured");
  const [visibleCount, setVisibleCount] = useState(24);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [demoReceipt, setDemoReceipt] = useState<DemoReceipt | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("QPay (Демо загвар)");

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setNowDate(new Date());
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr === "day" || attr === "night") setTheme(attr);
      try {
        const rawCart = localStorage.getItem("esumontee-cart");
        if (rawCart) {
          const parsed = JSON.parse(rawCart) as { id: number; qty: number }[];
          const restored = parsed
            .map((item) => {
              const product = catalog.products.find((p) => p.id === item.id);
              return product ? { product, qty: Math.max(1, item.qty) } : null;
            })
            .filter((x): x is CartItem => Boolean(x));
          setCart(restored);
        }
        const rawWish = localStorage.getItem("esumontee-wish");
        if (rawWish) {
          const parsedW = JSON.parse(rawWish) as number[];
          if (Array.isArray(parsedW)) setWishlist(parsedW);
        }
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "esumontee-cart",
        JSON.stringify(cart.map((c) => ({ id: c.product.id, qty: c.qty })))
      );
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("esumontee-wish", JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const toggleTheme = () => {
    const next = theme === "day" ? "night" : "day";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("esumontee-theme", next);
    } catch {
      // ignore
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2300);
  };

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.includes(product.id);
      showToast(exists ? "Хадгалснаас хаслаа" : `«${product.name}» хадгаллаа`);
      return exists ? prev.filter((id) => id !== product.id) : [...prev, product.id];
    });
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    showToast(`«${product.name}» сагсанд нэмэгдлээ`);
  };

  const updateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== id));
  };

  const openModal = (product: Product) => {
    setActiveProduct(product);
    setActiveImgIdx(0);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = catalog.products.filter((p) => {
      if (selectedCat === "wishlist") {
        if (!wishlist.includes(p.id)) return false;
      } else if (typeof selectedCat === "number") {
        const childIds = catalog.categories.filter((c) => c.parent === selectedCat).map((c) => c.id);
        const matchIds = new Set([selectedCat, ...childIds]);
        if (!p.categories.some((cid) => matchIds.has(cid))) return false;
      }
      if (onlySale && !p.sale) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === "sale") {
      return [...list].sort((a, b) => (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0));
    }
    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    }
    return list;
  }, [selectedCat, onlySale, search, sortBy, wishlist]);

  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + effectivePrice(i.product) * i.qty, 0);
  const showroomStatus = isShowroomOpen(nowDate);

  const submitDemoCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      showToast("Нэр, утас, хаягаа бөглөнө үү");
      return;
    }
    const orderNum = `EM-DEMO-${1000 + ((subtotal + totalItems * 29) % 8999)}`;
    setDemoReceipt({
      orderNumber: orderNum,
      customerName: customerName.trim(),
      phone: customerPhone.trim(),
      address: customerAddress.trim(),
      paymentMethod,
      total: subtotal,
      createdAt: new Date().toLocaleString("mn-MN"),
    });
    setCart([]);
    setCheckoutOpen(false);
  };

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Top Imperial Sapphire Bar */}
      <div
        style={{
          background: "#09263d",
          color: "#f4efe4",
          fontSize: "0.74rem",
          textAlign: "center",
          padding: "0.48rem 1rem",
          letterSpacing: "0.12em",
          borderBottom: "2px solid var(--vermilion)",
        }}
      >
        ESU MONTEE · {STORE.motto} · МЕТРОМАЛЛ 2 ДАВХАР 218 ТООТ · -30% УЛИРЛЫН ХЯМДРАЛ
      </div>

      {/* Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          backdropFilter: "blur(18px)",
          background: "var(--glass)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            padding: "0.75rem 1.2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Цэс нээх"
              className="mobile-only btn-outline"
              style={{ width: 36, height: 36, borderRadius: "10px", alignItems: "center", justifyContent: "center" }}
            >
              <Menu size={18} />
            </button>
            <a href="#top" style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <img
                src={STORE.logo}
                alt={STORE.name}
                width={42}
                height={42}
                style={{ borderRadius: "999px", objectFit: "cover", border: "1px solid var(--border-strong)" }}
              />
              <div>
                <div className="font-editorial" style={{ fontSize: "1.45rem", fontWeight: 600, lineHeight: 1 }}>
                  Esu monteE
                </div>
                <div style={{ fontSize: "0.6rem", color: "var(--ink-muted)", letterSpacing: "0.16em", marginTop: 2 }}>
                  #DEVELOPEMONGOLSTYLE
                </div>
              </div>
            </a>
          </div>

          <nav aria-label="Үндсэн цэс" className="desktop-nav" style={{ fontSize: "0.88rem", fontWeight: 500 }}>
            <a href="#atelier-plates">Шинэ коллекци</a>
            <a href="#blush-elegance">Blush Elegance</a>
            <a href="#catalog">Каталог ({catalog.products.length})</a>
            <a href="#showroom">Метромалл 218</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <button
              type="button"
              onClick={() => {
                setSelectedCat("wishlist");
                setOnlySale(false);
                document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
              }}
              aria-label="Хадгалсан загварууд"
              className="btn-outline"
              style={{ padding: "0.46rem 0.65rem", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8rem" }}
            >
              <Heart size={15} fill={wishlist.length > 0 ? "var(--vermilion)" : "none"} color="var(--vermilion)" />
              {wishlist.length > 0 && <span>{wishlist.length}</span>}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "day" ? "Шөнийн горим" : "Өдрийн горим"}
              className="btn-outline"
              style={{ padding: "0.46rem 0.65rem", borderRadius: "999px", display: "inline-flex", alignItems: "center" }}
            >
              {theme === "day" ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="btn-royal"
              style={{ padding: "0.5rem 0.95rem", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "0.42rem", fontSize: "0.84rem" }}
            >
              <ShoppingBag size={15} />
              <span>Сагс</span>
              {totalItems > 0 && (
                <span style={{ background: "rgba(255,255,255,0.22)", padding: "0.04rem 0.42rem", borderRadius: "999px", fontSize: "0.75rem" }}>
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* FULL-BLEED PANORAMIC PALACE RUNWAY HERO (100% distinct from split heroes) */}
        <section className="runway-hero">
          <img
            src={STORE.heroPalace}
            alt="Esu monteE — Орчин үеийн торгон дээлийн кампанит зураг"
            className="runway-hero-bg"
          />
          <div className="runway-hero-scrim" aria-hidden="true" />

          <div
            style={{
              position: "relative",
              zIndex: 2,
              maxWidth: 1120,
              width: "100%",
              margin: "0 auto",
              padding: "4rem 1.25rem 3.2rem",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.38rem 0.95rem",
                borderRadius: "999px",
                background: "rgba(14, 68, 107, 0.72)",
                border: "1px solid rgba(228, 186, 108, 0.55)",
                color: "#f8e7c4",
                fontSize: "0.74rem",
                fontWeight: 700,
                letterSpacing: "0.18em",
                marginBottom: "1rem",
              }}
            >
              <Sparkles size={13} />
              <span>{STORE.motto}</span>
            </div>

            <h1
              className="font-editorial"
              style={{
                fontSize: "clamp(2.8rem, 6.4vw, 5.2rem)",
                lineHeight: 1.02,
                fontWeight: 500,
                margin: "0 auto 1rem",
                maxWidth: 820,
                textShadow: "0 12px 36px rgba(0, 0, 0, 0.55)",
              }}
            >
              Монгол торгоны язгуур <em style={{ color: "#f3c77c", fontStyle: "italic" }}>уран хийц</em>
            </h1>

            <p
              style={{
                fontSize: "1.02rem",
                lineHeight: 1.7,
                color: "#e8eef5",
                maxWidth: 620,
                margin: "0 auto 1.8rem",
              }}
            >
              Торгон дээл, үдшийн хамбан даашинз, гар хатгамалтай корсет болон эрэгтэй кимоногийн{" "}
              <strong>{catalog.products.length} цорын ганц загвар</strong>. Сонгогдсон {saleProducts.length} загвар{" "}
              <strong style={{ color: "#f3c77c" }}>-30% хямдарлаа</strong>.
            </p>

            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0.8rem" }}>
              <a
                href="#atelier-plates"
                className="btn-vermilion"
                style={{ padding: "0.92rem 1.75rem", borderRadius: "999px", fontSize: "0.92rem", display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
              >
                <Tag size={16} />
                <span>-30% Шинэ коллекци</span>
                <ArrowRight size={16} />
              </a>
              <a
                href="#catalog"
                style={{
                  padding: "0.92rem 1.65rem",
                  borderRadius: "999px",
                  background: "rgba(10, 21, 34, 0.65)",
                  border: "1px solid rgba(247, 244, 238, 0.42)",
                  color: "#f7f4ee",
                  fontWeight: 600,
                  fontSize: "0.92rem",
                }}
              >
                Бүх 86 загвар үзэх
              </a>
            </div>
          </div>
        </section>

        {/* Museum Framed Lookbook Plates (Latest -30% Evening Couture — Preserving Brand's Own Ornate Borders!) */}
        <section id="atelier-plates" style={{ maxWidth: 1280, margin: "0 auto", padding: "3.6rem 1.2rem 2rem" }}>
          <div style={{ textAlign: "center", marginBottom: "2.2rem" }}>
            <div style={{ fontSize: "0.75rem", letterSpacing: "0.18em", color: "var(--vermilion)", fontWeight: 700 }}>
              ATELIER ARCHIVE · -30% SALE
            </div>
            <h2 className="font-editorial" style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.8rem)", fontWeight: 500, margin: "0.35rem 0 0.45rem" }}>
              Шинэ үдшийн коллекци
            </h2>
            <p style={{ margin: "0 auto", maxWidth: 580, color: "var(--ink-muted)", fontSize: "0.92rem" }}>
              Esu monteE ательегийн шинээр гарсан торгон пиджак, хамбан даашинз болон гар чимэглэлтэй загварууд.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(265px, 1fr))",
              gap: "1.35rem",
            }}
          >
            {saleProducts.slice(0, 6).map((p) => {
              const pct = discountPercent(p);
              const wished = wishlist.includes(p.id);
              return (
                <article key={p.id} className="plate-card" style={{ display: "flex", flexDirection: "column" }}>
                  <div
                    onClick={() => openModal(p)}
                    style={{
                      position: "relative",
                      aspectRatio: "4 / 5",
                      background: "#ebe8e6",
                      padding: "0.35rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {pct && (
                      <span style={{ position: "absolute", top: 12, left: 12, zIndex: 2, background: "var(--vermilion)", color: "#fff", padding: "0.2rem 0.6rem", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 700 }}>
                        -{pct}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(p);
                      }}
                      aria-label="Хадгалах"
                      style={{ position: "absolute", top: 12, right: 12, zIndex: 2, width: 32, height: 32, borderRadius: "999px", background: "rgba(255,255,255,0.86)", border: "1px solid rgba(18,33,48,0.16)", display: "grid", placeItems: "center", cursor: "pointer" }}
                    >
                      <Heart size={14} fill={wished ? "#bf3b26" : "none"} color="#bf3b26" />
                    </button>
                    {p.images[0] && (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        loading="lazy"
                        style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }}
                      />
                    )}
                  </div>

                  <div style={{ padding: "1rem 1.05rem 1.1rem", display: "flex", flexDirection: "column", gap: "0.55rem", flex: 1 }}>
                    <h3 onClick={() => openModal(p)} style={{ margin: 0, fontSize: "0.96rem", cursor: "pointer", flex: 1 }}>
                      {p.name}
                    </h3>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "0.55rem" }}>
                      <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--royal)" }}>
                        {formatMnt(p.sale)}
                      </span>
                      <span style={{ fontSize: "0.82rem", color: "var(--ink-muted)", textDecoration: "line-through" }}>
                        {formatMnt(p.price)}
                      </span>
                    </div>
                    <button type="button" onClick={() => addToCart(p)} className="btn-royal" style={{ padding: "0.6rem", borderRadius: "9px", fontSize: "0.84rem" }}>
                      Сагсанд нэмэх
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Blush Elegance Editorial Spotlight */}
        <section id="blush-elegance" style={{ maxWidth: 1280, margin: "0 auto", padding: "2rem 1.2rem 3rem" }}>
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "22px",
              overflow: "hidden",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              alignItems: "center",
            }}
          >
            <div style={{ aspectRatio: "4 / 5", maxHeight: 540, background: "#ece8e6", overflow: "hidden" }}>
              <img
                src={STORE.heroCorset}
                alt="BLUSH ELEGANCE — Гоёлын торгон корсет ба торон юбка"
                style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", display: "block" }}
              />
            </div>
            <div style={{ padding: "2.4rem 2.2rem" }}>
              <div style={{ fontSize: "0.75rem", letterSpacing: "0.18em", color: "var(--vermilion)", fontWeight: 700, marginBottom: "0.6rem" }}>
                SIGNATURE CAPSULE · BLUSH ELEGANCE
              </div>
              <h2 className="font-editorial" style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.8rem)", fontWeight: 500, margin: "0 0 0.9rem", lineHeight: 1.1 }}>
                Гоёлын торгон корсет &amp; юбка
              </h2>
              <p style={{ color: "var(--ink-muted)", lineHeight: 1.75, fontSize: "0.95rem", margin: "0 0 1.5rem" }}>
                Бэйж ягаан хээтэй торгон дээр хар торон болон шүрэн гар хатгамал урласан Esu monteE-ийн
                хамгийн эрэлттэй үдшийн загвар. Биеийн галбирыг төгс тодотгоно.
              </p>
              {CORSET_ITEM && (
                <div style={{ display: "flex", alignItems: "baseline", gap: "0.7rem", marginBottom: "1.4rem" }}>
                  <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--royal)" }}>
                    {formatMnt(effectivePrice(CORSET_ITEM))}
                  </span>
                  {CORSET_ITEM.sale && CORSET_ITEM.price && (
                    <span style={{ fontSize: "0.96rem", color: "var(--ink-muted)", textDecoration: "line-through" }}>
                      {formatMnt(CORSET_ITEM.price)}
                    </span>
                  )}
                </div>
              )}
              <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
                {CORSET_ITEM && (
                  <button type="button" onClick={() => addToCart(CORSET_ITEM)} className="btn-vermilion" style={{ padding: "0.82rem 1.55rem", borderRadius: "999px", fontSize: "0.9rem" }}>
                    Сагсанд нэмэх
                  </button>
                )}
                {CORSET_ITEM && (
                  <button type="button" onClick={() => openModal(CORSET_ITEM)} className="btn-outline" style={{ padding: "0.82rem 1.4rem", borderRadius: "999px", fontSize: "0.9rem" }}>
                    Дэлгэрэнгүй үзэх
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Full 86-Garment Catalog (Uncropped object-fit: contain) */}
        <section id="catalog" style={{ maxWidth: 1280, margin: "0 auto", padding: "2rem 1.2rem 3rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem", marginBottom: "1.3rem" }}>
            <div>
              <div style={{ fontSize: "0.75rem", letterSpacing: "0.16em", color: "var(--royal)", fontWeight: 700 }}>
                БҮРЭН ЦУГЛУУЛГА
              </div>
              <h2 className="font-editorial" style={{ fontSize: "clamp(1.8rem, 3.2vw, 2.5rem)", fontWeight: 500, margin: "0.25rem 0 0" }}>
                Бүх загварууд ({filteredProducts.length})
              </h2>
            </div>

            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedCat("all");
                  setVisibleCount(24);
                }}
                className={selectedCat === "all" ? "btn-royal" : "btn-outline"}
                style={{ padding: "0.45rem 0.9rem", borderRadius: "999px", fontSize: "0.82rem" }}
              >
                Бүгд ({catalog.products.length})
              </button>
              {topCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCat(c.id);
                    setVisibleCount(24);
                  }}
                  className={selectedCat === c.id ? "btn-royal" : "btn-outline"}
                  style={{ padding: "0.45rem 0.9rem", borderRadius: "999px", fontSize: "0.82rem" }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "0.85rem",
              marginBottom: "1.5rem",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.7rem",
              alignItems: "center",
            }}
          >
            <div style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "0.5rem", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "10px", padding: "0.55rem 0.85rem" }}>
              <Search size={16} color="var(--ink-muted)" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(24);
                }}
                placeholder="Дээл, даашинз, корсет, кимоно хайх..."
                style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: "0.9rem" }}
              />
            </div>

            <select
              aria-label="Эрэмбэлэх"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "featured" | "sale" | "price-asc" | "price-desc")}
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "10px", padding: "0.58rem 0.85rem", fontSize: "0.86rem" }}
            >
              <option value="featured">Онцлох дараалал</option>
              <option value="sale">Хямдралаар</option>
              <option value="price-asc">Үнэ: Бага → Их</option>
              <option value="price-desc">Үнэ: Их → Бага</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setOnlySale((v) => !v);
                setVisibleCount(24);
              }}
              className={onlySale ? "btn-vermilion" : "btn-outline"}
              style={{ padding: "0.58rem 0.95rem", borderRadius: "10px", fontSize: "0.84rem" }}
            >
              Зөвхөн -30% ({saleProducts.length})
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
              gap: "1.1rem",
            }}
          >
            {filteredProducts.slice(0, visibleCount).map((p) => {
              const pct = discountPercent(p);
              const wished = wishlist.includes(p.id);
              return (
                <article key={p.id} className="plate-card" style={{ display: "flex", flexDirection: "column" }}>
                  <div
                    onClick={() => openModal(p)}
                    style={{
                      position: "relative",
                      aspectRatio: "4 / 5",
                      background: "#ebe8e6",
                      padding: "0.3rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {pct && (
                      <span style={{ position: "absolute", top: 8, left: 8, zIndex: 2, background: "var(--vermilion)", color: "#fff", padding: "0.16rem 0.5rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700 }}>
                        -{pct}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(p);
                      }}
                      aria-label="Хадгалах"
                      style={{ position: "absolute", top: 8, right: 8, zIndex: 2, width: 28, height: 28, borderRadius: "999px", background: "rgba(255,255,255,0.88)", border: "1px solid rgba(18,33,48,0.16)", display: "grid", placeItems: "center", cursor: "pointer" }}
                    >
                      <Heart size={13} fill={wished ? "#bf3b26" : "none"} color="#bf3b26" />
                    </button>
                    {p.images[0] ? (
                      <img src={p.images[0]} alt={p.name} loading="lazy" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
                    ) : (
                      <span style={{ color: "#666", fontSize: "0.8rem" }}>Зураггүй</span>
                    )}
                  </div>

                  <div style={{ padding: "0.85rem", display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
                    <h3 onClick={() => openModal(p)} style={{ margin: 0, fontSize: "0.93rem", cursor: "pointer", flex: 1 }}>
                      {p.name}
                    </h3>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem" }}>
                      <span style={{ fontWeight: 700, color: "var(--royal)" }}>{formatMnt(effectivePrice(p))}</span>
                      {p.sale && p.price && (
                        <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textDecoration: "line-through" }}>
                          {formatMnt(p.price)}
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button type="button" onClick={() => addToCart(p)} className="btn-royal" style={{ flex: 1, padding: "0.52rem", borderRadius: "8px", fontSize: "0.8rem" }}>
                        Сагсанд
                      </button>
                      <button type="button" onClick={() => openModal(p)} className="btn-outline" style={{ padding: "0.52rem 0.72rem", borderRadius: "8px", fontSize: "0.8rem" }}>
                        Үзэх
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < filteredProducts.length && (
            <div style={{ textAlign: "center", marginTop: "1.8rem" }}>
              <button type="button" onClick={() => setVisibleCount((c) => c + 24)} className="btn-outline" style={{ padding: "0.78rem 1.8rem", borderRadius: "999px", fontWeight: 600 }}>
                Цааш үзэх ({filteredProducts.length - visibleCount} үлдсэн)
              </button>
            </div>
          )}
        </section>

        {/* Metromall 218 Atelier Showroom */}
        <section id="showroom" style={{ maxWidth: 1280, margin: "0 auto", padding: "1.5rem 1.2rem 4rem" }}>
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "20px",
              padding: "2rem",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.8rem",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem" }}>
                <span style={{ fontSize: "0.74rem", fontWeight: 700, letterSpacing: "0.14em", color: "var(--royal)" }}>
                  МЕТРОМАЛЛ АТЕЛЬЕ
                </span>
                <span style={{ fontSize: "0.72rem", fontWeight: 700, padding: "0.16rem 0.55rem", borderRadius: "999px", background: "var(--royal-soft)", color: "var(--royal)" }}>
                  {showroomStatus.text}
                </span>
              </div>
              <h2 className="font-editorial" style={{ margin: "0 0 0.7rem", fontSize: "1.85rem", fontWeight: 500 }}>
                Биеэр ирж өмсөж үзээрэй
              </h2>
              <div style={{ display: "flex", gap: "0.5rem", color: "var(--ink-muted)", fontSize: "0.92rem", marginBottom: "0.5rem" }}>
                <MapPin size={17} color="var(--vermilion)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{STORE.showroom.location}</span>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", fontSize: "0.9rem", fontWeight: 600 }}>
                <Clock size={17} color="var(--royal)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Ажлын өдөр: {STORE.showroom.weekdayHours} · Амралтын өдөр: {STORE.showroom.weekendHours}</span>
              </div>
            </div>

            <div style={{ borderLeft: "1px solid var(--border)", paddingLeft: "1.4rem" }}>
              <div style={{ fontWeight: 700, marginBottom: "0.45rem" }}>Хүргэлт ба төлбөрийн нөхцөл</div>
              <p style={{ margin: "0 0 0.55rem", fontSize: "0.86rem", color: "var(--ink-muted)", lineHeight: 1.6 }}>
                {STORE.paymentRule}
              </p>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--ink-muted)", lineHeight: 1.6 }}>
                {STORE.deliveryRule}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Imperial Sapphire Footer */}
      <footer style={{ background: "#091b2e", color: "#f1f4f8", borderTop: "3px solid var(--vermilion)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "2.4rem 1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
            <img src={STORE.logo} alt={STORE.name} width={48} height={48} style={{ borderRadius: "999px", objectFit: "cover" }} />
            <div>
              <div className="font-editorial" style={{ fontSize: "1.35rem" }}>Esu monteE · {STORE.motto}</div>
              <div style={{ fontSize: "0.84rem", color: "#bfd0e2", marginTop: 4 }}>
                Утас: <a href={STORE.phoneHref}>{STORE.phone}</a> · Имэйл: {STORE.email}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <a href={STORE.facebookUrl} target="_blank" rel="noreferrer" style={{ padding: "0.52rem 0.95rem", borderRadius: "999px", border: "1px solid rgba(241,244,248,0.28)", display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem" }}>
              <Globe size={15} /><span>Facebook</span>
            </a>
            <a href={STORE.instagramUrl} target="_blank" rel="noreferrer" style={{ padding: "0.52rem 0.95rem", borderRadius: "999px", border: "1px solid rgba(241,244,248,0.28)", display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem" }}>
              <Globe size={15} /><span>Instagram</span>
            </a>
            <a href={STORE.phoneHref} className="btn-vermilion" style={{ padding: "0.52rem 1.05rem", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem" }}>
              <Phone size={15} /><span>{STORE.phone}</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div role="dialog" aria-modal="true" onClick={() => setMobileMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(9, 27, 46, 0.72)", backdropFilter: "blur(5px)", display: "flex" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(300px, 82vw)", height: "100%", background: "#091b2e", color: "#f1f4f8", padding: "1.4rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="font-editorial" style={{ fontSize: "1.35rem" }}>Esu monteE</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Хаах" style={{ background: "transparent", border: "none", color: "#f1f4f8", cursor: "pointer" }}><X size={20} /></button>
            </div>
            {[
              { href: "#atelier-plates", label: "Шинэ үдшийн коллекци (-30%)" },
              { href: "#blush-elegance", label: "Blush Elegance" },
              { href: "#catalog", label: `Бүх загвар (${catalog.products.length})` },
              { href: "#showroom", label: "Метромалл 218 тоот" },
            ].map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMobileMenuOpen(false)} style={{ padding: "0.65rem 0", borderBottom: "1px solid rgba(241,244,248,0.12)", fontSize: "0.96rem" }}>
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {activeProduct && (
        <div role="dialog" aria-modal="true" onClick={() => setActiveProduct(null)} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(9, 27, 46, 0.78)", backdropFilter: "blur(6px)", display: "grid", placeItems: "center", padding: "1rem" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: "20px", maxWidth: 780, width: "100%", padding: "1.4rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.4rem", position: "relative", maxHeight: "90vh", overflowY: "auto" }}>
            <button type="button" onClick={() => setActiveProduct(null)} aria-label="Хаах" className="btn-outline" style={{ position: "absolute", top: 12, right: 12, width: 34, height: 34, borderRadius: "999px", display: "grid", placeItems: "center" }}><X size={17} /></button>
            <div>
              <div style={{ aspectRatio: "4 / 5", background: "#ebe8e6", borderRadius: "12px", padding: "0.35rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {activeProduct.images[activeImgIdx] && (
                  <img src={activeProduct.images[activeImgIdx]} alt={activeProduct.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                )}
              </div>
              {activeProduct.images.length > 1 && (
                <div style={{ display: "flex", gap: "0.45rem", marginTop: "0.6rem", overflowX: "auto" }}>
                  {activeProduct.images.slice(0, 8).map((img, i) => (
                    <button key={img} type="button" onClick={() => setActiveImgIdx(i)} style={{ width: 52, height: 64, borderRadius: "8px", padding: 2, border: `2px solid ${i === activeImgIdx ? "var(--royal)" : "var(--border)"}`, cursor: "pointer", background: "#ebe8e6", flexShrink: 0 }}>
                      <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <div style={{ fontSize: "0.74rem", color: "var(--royal)", fontWeight: 700 }}>{categoryName(activeProduct.categories[0]) || "Esu monteE"}</div>
                <h3 className="font-editorial" style={{ margin: "0.3rem 0 0.6rem", fontSize: "1.55rem", fontWeight: 500 }}>{activeProduct.name}</h3>
                <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem", marginBottom: "0.85rem" }}>
                  <span style={{ fontSize: "1.45rem", fontWeight: 700, color: "var(--royal)" }}>{formatMnt(effectivePrice(activeProduct))}</span>
                  {activeProduct.sale && activeProduct.price && (
                    <span style={{ fontSize: "0.94rem", color: "var(--ink-muted)", textDecoration: "line-through" }}>{formatMnt(activeProduct.price)}</span>
                  )}
                </div>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)", lineHeight: 1.65 }}>
                  {activeProduct.shortDescription || STORE.deliveryRule}
                </p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                <button type="button" onClick={() => { addToCart(activeProduct); setActiveProduct(null); }} className="btn-royal" style={{ padding: "0.82rem", borderRadius: "12px" }}>Сагсанд нэмэх</button>
                <a href={productUrl(activeProduct)} target="_blank" rel="noreferrer" className="btn-outline" style={{ padding: "0.72rem", borderRadius: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem", fontSize: "0.85rem" }}>
                  <span>esumontee.com дээр үзэх</span><ExternalLink size={15} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div role="dialog" aria-modal="true" onClick={() => setCartOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 70, background: "rgba(9, 27, 46, 0.68)", backdropFilter: "blur(5px)", display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(430px, 100vw)", height: "100%", background: "var(--surface)", borderLeft: "1px solid var(--border-strong)", display: "flex", flexDirection: "column", padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "0.9rem", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 700, fontSize: "1.08rem" }}>Миний сагс ({totalItems})</div>
              <button type="button" onClick={() => setCartOpen(false)} aria-label="Хаах" className="btn-outline" style={{ width: 34, height: 34, borderRadius: "999px", display: "grid", placeItems: "center" }}><X size={17} /></button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "1rem 0", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: "center", color: "var(--ink-muted)", marginTop: "3rem" }}>Сагс хоосон байна.</div>
              ) : (
                cart.map(({ product, qty }) => (
                  <div key={product.id} style={{ display: "flex", gap: "0.7rem", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "12px", padding: "0.7rem", alignItems: "center" }}>
                    {product.images[0] && (
                      <img src={product.images[0]} alt={product.name} style={{ width: 48, height: 60, borderRadius: "8px", objectFit: "contain", background: "#ebe8e6" }} />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{product.name}</div>
                      <div style={{ fontSize: "0.84rem", color: "var(--royal)", fontWeight: 700 }}>{formatMnt(effectivePrice(product))}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <button type="button" onClick={() => updateQty(product.id, -1)} className="btn-outline" style={{ width: 26, height: 26, borderRadius: "7px", display: "grid", placeItems: "center" }}><Minus size={13} /></button>
                      <span style={{ minWidth: 18, textAlign: "center", fontWeight: 600, fontSize: "0.85rem" }}>{qty}</span>
                      <button type="button" onClick={() => updateQty(product.id, 1)} className="btn-outline" style={{ width: 26, height: 26, borderRadius: "7px", display: "grid", placeItems: "center" }}><Plus size={13} /></button>
                      <button type="button" onClick={() => removeFromCart(product.id)} aria-label="Устгах" className="btn-outline" style={{ width: 26, height: 26, borderRadius: "7px", display: "grid", placeItems: "center" }}><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {cart.length > 0 && (
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: "0.9rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "1.06rem" }}>
                  <span>Нийт дүн</span><span style={{ color: "var(--royal)" }}>{formatMnt(subtotal)}</span>
                </div>
                <button type="button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }} className="btn-royal" style={{ padding: "0.85rem", borderRadius: "12px", marginTop: 4 }}>
                  Захиалга өгөх (Демо)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Demo Checkout Modal */}
      {checkoutOpen && (
        <div role="dialog" aria-modal="true" onClick={() => setCheckoutOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 75, background: "rgba(9, 27, 46, 0.78)", backdropFilter: "blur(6px)", display: "grid", placeItems: "center", padding: "1rem" }}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitDemoCheckout} style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: "20px", maxWidth: 480, width: "100%", padding: "1.5rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 className="font-editorial" style={{ margin: 0, fontSize: "1.5rem", fontWeight: 500 }}>Демо захиалга</h3>
              <button type="button" onClick={() => setCheckoutOpen(false)} className="btn-outline" style={{ width: 32, height: 32, borderRadius: "999px", display: "grid", placeItems: "center" }}><X size={16} /></button>
            </div>
            <div style={{ background: "var(--royal-soft)", border: "1px solid var(--border-strong)", borderRadius: "10px", padding: "0.65rem 0.85rem", fontSize: "0.8rem" }}>
              <strong>Демо загвар:</strong> Бодит QPay төлбөр болон И-Баримт үүсэхгүй.
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
              <span>Таны нэр *</span>
              <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Э. Ану" style={{ padding: "0.62rem 0.8rem", borderRadius: "10px", border: "1px solid var(--border)", background: "var(--bg-elevated)" }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
              <span>Утас *</span>
              <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="88XX-XXXX" style={{ padding: "0.62rem 0.8rem", borderRadius: "10px", border: "1px solid var(--border)", background: "var(--bg-elevated)" }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
              <span>Хаяг ба хэмжээний тайлбар *</span>
              <textarea required rows={2} value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} placeholder="Дүүрэг, хороо, байр..." style={{ padding: "0.62rem 0.8rem", borderRadius: "10px", border: "1px solid var(--border)", background: "var(--bg-elevated)" }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.84rem" }}>
              <span>Төлбөр (Демо)</span>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={{ padding: "0.62rem 0.8rem", borderRadius: "10px", border: "1px solid var(--border)", background: "var(--bg-elevated)" }}>
                <option value="QPay (Демо загвар)">QPay (Демо загвар)</option>
                <option value="Метромалл салбараас авах (Демо)">Метромалл салбараас авах (Демо)</option>
              </select>
            </label>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, paddingTop: 6, borderTop: "1px solid var(--border)" }}>
              <span>Нийт (Демо)</span><span style={{ color: "var(--royal)" }}>{formatMnt(subtotal)}</span>
            </div>
            <button type="submit" className="btn-royal" style={{ padding: "0.85rem", borderRadius: "12px" }}>Демо захиалга илгээх</button>
          </form>
        </div>
      )}

      {/* Simulated Receipt Modal */}
      {demoReceipt && (
        <div role="dialog" aria-modal="true" onClick={() => setDemoReceipt(null)} style={{ position: "fixed", inset: 0, zIndex: 85, background: "rgba(9, 27, 46, 0.8)", backdropFilter: "blur(6px)", display: "grid", placeItems: "center", padding: "1rem" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: "20px", maxWidth: 460, width: "100%", padding: "1.6rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ textAlign: "center" }}>
              <CheckCircle2 size={42} color="var(--royal)" style={{ marginBottom: 6 }} />
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--vermilion)", letterSpacing: "0.08em" }}>СИМУЛЯЦИ · БОДИТ ТӨЛБӨР БИШ</div>
              <h3 className="font-editorial" style={{ margin: "0.3rem 0", fontSize: "1.55rem", fontWeight: 500 }}>Демо захиалга баталгаажлаа</h3>
              <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>Дугаар: <strong>{demoReceipt.orderNumber}</strong></div>
            </div>
            <div style={{ background: "var(--bg-elevated)", borderRadius: "12px", padding: "0.9rem", fontSize: "0.84rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <div><strong>Хүлээн авагч:</strong> {demoReceipt.customerName} ({demoReceipt.phone})</div>
              <div><strong>Хаяг:</strong> {demoReceipt.address}</div>
              <div><strong>Төлбөр:</strong> {demoReceipt.paymentMethod}</div>
              <div style={{ borderTop: "1px solid var(--border)", marginTop: 6, paddingTop: 6, fontWeight: 700 }}>Нийт дүн: {formatMnt(demoReceipt.total)} (Демо)</div>
            </div>
            <button type="button" onClick={() => setDemoReceipt(null)} className="btn-royal" style={{ padding: "0.8rem", borderRadius: "12px" }}>Дэлгүүр рүү буцах</button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", zIndex: 90, background: "var(--ink)", color: "var(--bg)", padding: "0.65rem 1.15rem", borderRadius: "999px", fontSize: "0.84rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
          <Check size={15} /><span>{toast}</span>
        </div>
      )}
    </div>
  );
}
