import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/veloxHome.css";
import {
  BOX_AR,
  LS_KEY,
  SHOP_CONFIG,
  SHOES,
  fmtNum,
  loadVeloxStore,
  mapBackendProductsToCatalog,
  proxyUrl,
} from "../../data/veloxData";
import { productService } from "../../services/productService";
import { cartService } from "../../services/cartService";
import { orderService } from "../../services/orderService";
import { promotionService } from "../../services/promotionService";
import { extractErrorMessage } from "../../components/SimpleCatalogAdmin";
import { readStoredUser } from "../../components/velox/VeloxAuthModal";
import { clearVariantsCache } from "../../utils/variantsCache";
import { loadWishlist, toggleWishlistItem } from "../../utils/wishlistStorage";
import {
  loadHomeCart,
  loadProductsCart,
  saveHomeCart,
  upsertSharedProductItem,
} from "../../utils/cartStorage";
import { VeloxIconSprite } from "../../components/velox/VeloxIcons";
import VeloxHeader from "../../components/velox/VeloxHeader";
import VeloxHeroStage from "../../components/velox/VeloxHeroStage";
import VeloxFlashAndCollection from "../../components/velox/VeloxFlashAndCollection";
import VeloxAnatomySection from "../../components/velox/VeloxAnatomySection";
import VeloxDistanceSection from "../../components/velox/VeloxDistanceSection";
import VeloxSpectrumSection from "../../components/velox/VeloxSpectrumSection";
import VeloxQuizSection from "../../components/velox/VeloxQuizSection";
import VeloxTechAndReviews from "../../components/velox/VeloxTechAndReviews";
import VeloxStoresAndFaq from "../../components/velox/VeloxStoresAndFaq";
import VeloxDrawers from "../../components/velox/VeloxDrawers";
import VeloxModals from "../../components/velox/VeloxModals";
import VeloxFloatingTools from "../../components/velox/VeloxFloatingTools";

const TRACKED_SECTION_IDS = [
  "flash-sale",
  "collection",
  "anatomy",
  "finder",
  "tech",
  "stores",
  "faq",
];

export default function HomePage() {
  const navigate = useNavigate();
  const initial = useMemo(() => loadVeloxStore(), []);
  const [authUser, setAuthUser] = useState(readStoredUser);
  const initialUserCart = useMemo(() => loadHomeCart(readStoredUser()), []);
  const currentUser = authUser;

  // Chỉ sử dụng sản phẩm thật từ Product Service (:8081), không fallback dữ liệu mẫu
  const [catalog, setCatalog] = useState([]);
  const [dataSource, setDataSource] = useState("loading");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [backendCartId, setBackendCartId] = useState(null);

  // Giỏ hàng tách riêng theo từng tài khoản trong localStorage
  const [cart, setCart] = useState(initialUserCart.cart);
  const [cartAddons, setCartAddons] = useState(initialUserCart.addons);
  const [addons, setAddons] = useState([]);
  const [wished, setWished] = useState(() => new Set(initial.wished));
  const [memberPoints, setMemberPoints] = useState(initial.points);
  const [orders, setOrders] = useState(initial.orders);
  const [recent, setRecent] = useState(initial.recent);
  const [bookings, setBookings] = useState(initial.bookings);
  const [reviews, setReviews] = useState(initial.reviews);
  const [revVotes, setRevVotes] = useState(initial.revVotes);
  const [uiTheme, setUiTheme] = useState(initial.theme);

  // Trạng thái tương tác giao diện
  const [cur, setCur] = useState(() => {
    const initHash = window.location.hash.replace("#", "").toLowerCase();
    const found = SHOES.findIndex((s) => s.model.toLowerCase().replace(/\s+/g, "-") === initHash);
    return found > -1 ? found : 5;
  });
  const [selectedSize, setSelectedSize] = useState(SHOP_CONFIG.defaultSize);
  const [autoplayPlaying, setAutoplayPlaying] = useState(false);
  const [promoCodeApplied, setPromoCodeApplied] = useState("");
  const [promoDiscountAmount, setPromoDiscountAmount] = useState(0);
  const [curFilter, setCurFilter] = useState("all");
  const [compareList, setCompareList] = useState([]);
  const [activePanel, setActivePanel] = useState(null);
  const [qvIdx, setQvIdx] = useState(0);
  const [qvSize, setQvSize] = useState("41");
  const [trackCode, setTrackCode] = useState(initial.orders[0]?.id || "VLX-2026-8888");
  const [bookingStoreCity, setBookingStoreCity] = useState("TP.HCM — 88 Nguyễn Huệ, Q.1");
  const [chatOpen, setChatOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [cartBump, setCartBump] = useState(false);

  // Trạng thái cuộn trang
  const [scrollPct, setScrollPct] = useState(0);
  const [activeSection, setActiveSection] = useState("");
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);

  const rootRef = useRef(null);
  const cartBtnRef = useRef(null);
  const shoeWrapRef = useRef(null);
  const confettiRef = useRef(null);
  const toastTimerRef = useRef(null);
  const prevCartCountRef = useRef(0);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2600);
  }, []);

  // Tải danh sách sản phẩm thật từ productService.getAll() & đồng bộ giỏ hàng từ backend
  const bootstrapFromBackend = useCallback(async () => {
    let resolvedCatalog = [];
    try {
      setLoadingProducts(true);
      setFetchError("");
      const apiProducts = await productService.getAll();
      if (Array.isArray(apiProducts) && apiProducts.length > 0) {
        resolvedCatalog = mapBackendProductsToCatalog(apiProducts);
        setCatalog(resolvedCatalog);
        const liveAddons = apiProducts
          .filter((p) => String(p.categoryName || "").toLowerCase().includes("phụ kiện") && Number(p.quantity || 0) > 0)
          .map((p) => ({
            id: Number(p.id),
            name: p.name,
            price: Number(p.price || 0),
            desc: p.description || `Còn ${Number(p.quantity || 0)} sản phẩm`,
            stock: Number(p.quantity || 0),
            imageMetaJson: p.imageMetaJson,
          }));
        setAddons(liveAddons);
        setCartAddons((prev) => prev.filter((id) => liveAddons.some((addon) => Number(addon.id) === Number(id))));
        setDataSource("api");
        setCur((prev) => (prev < resolvedCatalog.length ? prev : 0));
      } else {
        setCatalog([]);
        setAddons([]);
        setDataSource("empty");
      }
    } catch (err) {
      setCatalog([]);
      setAddons([]);
      setDataSource("error");
      setFetchError(
        err.response?.data?.message ||
          "Không thể kết nối Product Service (http://localhost:8081/api/products). Vui lòng bật product-service để tải sản phẩm từ database."
      );
      setLoadingProducts(false);
      return;
    } finally {
      setLoadingProducts(false);
    }

    // Chỉ đồng bộ giỏ hàng khi người dùng đã đăng nhập
    if (!currentUser?.id) {
      setBackendCartId(null);
      setCart([]);
      return;
    }

    // Luôn đồng bộ chính xác từ giỏ hàng dùng chung velox_cart_products_id_<userId> (kể cả khi giỏ trống sau checkout)
    const sharedItems = loadProductsCart(currentUser);
    const savedAddonIds = loadHomeCart(currentUser).addons.map(Number);
    if (resolvedCatalog.length > 0) {
      const fromShared = sharedItems
        .filter((it) => !savedAddonIds.includes(Number(it.id)))
        .map((it) => {
          const idx = resolvedCatalog.findIndex(
            (s) => Number(s.productId) === Number(it.id)
          );
          return idx > -1
            ? {
                idx,
                productId: it.id,
                size: it.size || SHOP_CONFIG.defaultSize,
                qty: Number(it.quantity) || 1,
              }
            : null;
        })
        .filter(Boolean);
      setCart(fromShared);
    }

    try {
      const backendCart = await cartService.getOrCreateCart(currentUser.id);
      if (!backendCart?.id) return;
      setBackendCartId(backendCart.id);
    } catch {
      setBackendCartId(null);
    }
  }, [currentUser?.id]);

  // Đồng bộ tài khoản & giỏ hàng khi đăng nhập / đăng xuất
  useEffect(() => {
    const syncAuth = () => {
      const nextUser = readStoredUser();
      setAuthUser(nextUser);
      if (nextUser) {
        const saved = loadHomeCart(nextUser);
        setCartAddons(saved.addons);
        const shared = loadProductsCart(nextUser);
        if (shared.length > 0 && catalog.length > 0) {
          setCart(
            shared
              .filter((it) => !saved.addons.some((id) => Number(id) === Number(it.id)))
              .map((it) => {
                const idx = catalog.findIndex((s) => Number(s.productId) === Number(it.id));
                return idx > -1
                  ? {
                      idx,
                      productId: it.id,
                      size: it.size || SHOP_CONFIG.defaultSize,
                      qty: Number(it.quantity) || 1,
                    }
                  : null;
              })
              .filter(Boolean)
          );
        } else {
          setCart(saved.cart);
        }
      } else {
        // Không xóa giỏ hàng đã lưu trong localStorage; chỉ làm trống UI khi đăng xuất
        setCart([]);
        setCartAddons([]);
        setBackendCartId(null);
        setActivePanel((p) => (p === "cartDrawer" ? null : p));
      }
    };
    window.addEventListener("velox-auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("velox-auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  // Tự động lưu giỏ hàng riêng của tài khoản đang đăng nhập vào localStorage
  useEffect(() => {
    if (authUser) {
      saveHomeCart(authUser, cart, cartAddons);
    }
  }, [authUser, cart, cartAddons]);

  const requireLoginForCart = useCallback(
    (msg = "Vui lòng đăng nhập để sử dụng giỏ hàng.") => {
      if (!readStoredUser()) {
        showToast(msg);
        navigate("/login", { state: { from: "/", notice: msg } });
        return false;
      }
      return true;
    },
    [navigate, showToast]
  );

  useEffect(() => {
    bootstrapFromBackend();
  }, [bootstrapFromBackend]);

  const copyText = useCallback(
    (txt, msg) => {
      const done = () => showToast(msg || `Đã sao chép mã ${txt}`);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(txt)
          .then(done)
          .catch(() => {
            const ta = document.createElement("textarea");
            ta.value = txt;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            try {
              document.execCommand("copy");
            } catch {
              // ignore
            }
            ta.remove();
            done();
          });
      } else {
        done();
      }
    },
    [showToast]
  );

  // Lưu trạng thái vào localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          wished: Array.from(wished),
          points: memberPoints,
          orders,
          recent,
          bookings,
          reviews,
          revVotes,
          theme: uiTheme,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [wished, memberPoints, orders, recent, bookings, reviews, revVotes, uiTheme]);

  // Tính tổng tiền & số lượng giỏ hàng
  const { cartSub, cartDisc, cartTotal, cartCount } = useMemo(() => {
    const shoesSub = cart.reduce((sum, it) => {
      const item = catalog[it.idx] || catalog.find((x) => x.productId === it.productId);
      return sum + (item?.price || 0) * it.qty;
    }, 0);
    const addonsSub = cartAddons.reduce((sum, id) => {
      const a = addons.find((x) => Number(x.id) === Number(id));
      return sum + (a ? a.price : 0);
    }, 0);
    const sub = shoesSub + addonsSub;
    const disc = promoCodeApplied ? Math.min(sub, Number(promoDiscountAmount || 0)) : 0;
    const count = cart.reduce((s, it) => s + it.qty, 0) + cartAddons.length;
    return { cartSub: sub, cartDisc: disc, cartTotal: Math.max(0, sub - disc), cartCount: count };
  }, [cart, cartAddons, addons, catalog, promoCodeApplied, promoDiscountAmount]);

  // Hiệu ứng bump cho badge giỏ hàng
  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced) {
        setCartBump(true);
        setTimeout(() => setCartBump(false), 260);
      }
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  // Cập nhật tiêu đề trang theo phối màu đang xem
  const safeCur = Math.min(cur, Math.max(0, catalog.length - 1));
  const activeShoe = catalog[safeCur] || SHOES[0];
  useEffect(() => {
    document.title = `${activeShoe.model} — ${SHOP_CONFIG.name}`;
    return () => {
      document.title = "ShopOnline – Microservices";
    };
  }, [activeShoe.model]);

  // Tự động trình chiếu phối màu
  useEffect(() => {
    if (!autoplayPlaying) return undefined;
    const id = setInterval(() => {
      setCur((c) => (c + 1) % catalog.length);
    }, 3600);
    return () => clearInterval(id);
  }, [autoplayPlaying, catalog.length]);

  const selectColor = useCallback(
    (idx, stopPlay = false) => {
      if (idx < 0 || idx >= catalog.length) return;
      if (stopPlay) setAutoplayPlaying(false);
      setCur(idx);
    },
    [catalog.length]
  );

  const trackRecent = useCallback((idx) => {
    setRecent((prev) => [idx, ...prev.filter((i) => i !== idx)].slice(0, 6));
  }, []);

  const focusHero = useCallback(
    (idx) => {
      setAutoplayPlaying(false);
      trackRecent(idx);
      setCur(idx);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [trackRecent]
  );

  // Thêm vào giỏ + đồng bộ lên Order Service (/api/cart-items)
  const addToCart = useCallback(
    async (idx, size = selectedSize) => {
      if (!requireLoginForCart("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.")) {
        return false;
      }
      const shoe = catalog[idx];
      if (!shoe) return false;
      const productId = shoe.productId;
      const existingItem = cart.find((it) => it.idx === idx && it.size === size);
      const nextQty = existingItem ? existingItem.qty + 1 : 1;

      setCart((prev) => {
        const found = prev.find((it) => it.idx === idx && it.size === size);
        if (found) {
          return prev.map((it) =>
            it.idx === idx && it.size === size ? { ...it, qty: it.qty + 1 } : it
          );
        }
        return [...prev, { idx, productId, size, qty: 1 }];
      });
      // Đồng bộ sang giỏ hàng dùng chung với /products & các trang con
      const activeUser = readStoredUser();
      if (activeUser && productId) {
        const totalQtyForProduct = cart
          .filter((it) => Number(it.productId) === Number(productId))
          .reduce((s, it) => s + Number(it.qty || 0), 0) + 1;
        upsertSharedProductItem(
          activeUser,
          {
            id: productId,
            name: shoe.model,
            price: shoe.price,
            origPrice: shoe.origPrice,
            quantity: totalQtyForProduct,
            colorName: shoe.colour,
            imageMetaJson: JSON.stringify(
              shoe.type === "direct"
                ? { type: "direct", url: shoe.url }
                : { type: shoe.type, w: shoe.w, h: shoe.h, bbox: shoe.bbox, url: shoe.url }
            ),
            size,
          },
          totalQtyForProduct
        );
      }
      showToast(`Đã thêm ${shoe.model} (EU ${size}) vào giỏ`);

      if (backendCartId && productId) {
        try {
          if (existingItem?.cartItemId) {
            await cartService.updateItem(
              existingItem.cartItemId,
              backendCartId,
              productId,
              nextQty,
              shoe.price
            );
          } else {
            const created = await cartService.addItem(
              backendCartId,
              productId,
              nextQty,
              shoe.price
            );
            if (created?.id) {
              setCart((prev) =>
                prev.map((it) =>
                  it.idx === idx && it.size === size && !it.cartItemId
                    ? { ...it, cartItemId: created.id }
                    : it
                )
              );
            }
          }
        } catch {
          showToast("Đã thêm vào giỏ (chưa đồng bộ được Order Service)");
        }
      }
    },
    [backendCartId, cart, catalog, requireLoginForCart, selectedSize, showToast]
  );

  const handleChangeItemQty = useCallback(
    async (pos, delta) => {
      const target = cart[pos];
      if (!target) return;
      const nextQty = target.qty + delta;
      const shoe = catalog[target.idx] || catalog.find((x) => x.productId === target.productId);

      setCart((prev) =>
        prev
          .map((it, i) => (i === pos ? { ...it, qty: nextQty } : it))
          .filter((it) => it.qty > 0)
      );

      // Đồng bộ cập nhật số lượng sang giỏ hàng dùng chung
      const activeUser = readStoredUser();
      const pid = target.productId || shoe?.productId;
      if (activeUser && pid) {
        const totalQtyAfter = cart.reduce((s, it, i) => {
          if (Number(it.productId) !== Number(pid)) return s;
          return s + Math.max(0, i === pos ? nextQty : Number(it.qty || 0));
        }, 0);
        upsertSharedProductItem(
          activeUser,
          {
            id: pid,
            name: shoe?.model || `Sản phẩm #${pid}`,
            price: shoe?.price || 0,
            imageMetaJson: shoe
              ? JSON.stringify(
                  shoe.type === "direct"
                    ? { type: "direct", url: shoe.url }
                    : { type: shoe.type, w: shoe.w, h: shoe.h, bbox: shoe.bbox, url: shoe.url }
                )
              : undefined,
          },
          totalQtyAfter
        );
      }

      if (backendCartId && target.cartItemId && shoe?.productId) {
        try {
          if (nextQty <= 0) {
            await cartService.removeItem(target.cartItemId);
          } else {
            await cartService.updateItem(
              target.cartItemId,
              backendCartId,
              shoe.productId,
              nextQty,
              shoe.price
            );
          }
        } catch {
          // giữ state local nếu backend tạm lỗi
        }
      }
    },
    [backendCartId, cart, catalog]
  );

  const handleRemoveCartItem = useCallback(
    async (pos) => {
      const target = cart[pos];
      setCart((prev) => prev.filter((_, i) => i !== pos));
      // Đồng bộ xóa sang giỏ hàng dùng chung
      const activeUser = readStoredUser();
      if (activeUser && target?.productId) {
        const remainingQty = cart.reduce((s, it, i) => {
          if (i === pos || Number(it.productId) !== Number(target.productId)) return s;
          return s + Number(it.qty || 0);
        }, 0);
        upsertSharedProductItem(activeUser, { id: target.productId }, remainingQty);
      }
      if (target?.cartItemId) {
        try {
          await cartService.removeItem(target.cartItemId);
        } catch {
          // ignore
        }
      }
    },
    [cart]
  );

  const addToCartAndOpenCart = useCallback(
    (idx, size = selectedSize) => {
      if (!requireLoginForCart("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.")) return;
      addToCart(idx, size);
      setActivePanel("cartDrawer");
    },
    [addToCart, requireLoginForCart, selectedSize]
  );

  // Đồng bộ trạng thái trái tim trang chủ với wishlistStorage theo từng tài khoản
  useEffect(() => {
    const syncWishFromStorage = () => {
      const saved = loadWishlist(readStoredUser());
      const idSet = new Set(saved.map((it) => Number(it.id)));
      const idxSet = new Set();
      catalog.forEach((shoe, idx) => {
        const pid = Number(shoe?.productId ?? shoe?.id);
        if (pid && idSet.has(pid)) idxSet.add(idx);
      });
      setWished(idxSet);
    };
    syncWishFromStorage();
    window.addEventListener("velox-wish-change", syncWishFromStorage);
    window.addEventListener("velox-auth-change", syncWishFromStorage);
    return () => {
      window.removeEventListener("velox-wish-change", syncWishFromStorage);
      window.removeEventListener("velox-auth-change", syncWishFromStorage);
    };
  }, [catalog]);

  const toggleWish = useCallback(
    (idx) => {
      const shoe = catalog[idx];
      if (!shoe) return;
      const pid = shoe.productId ?? shoe.id;
      const metaFallback =
        shoe.rawProduct?.imageMetaJson ||
        (shoe.url
          ? JSON.stringify({
              type: shoe.type || "sheet",
              url: shoe.url,
              w: shoe.w,
              h: shoe.h,
              bbox: shoe.bbox,
            })
          : null);
      const nowWished = toggleWishlistItem(readStoredUser(), {
        id: pid,
        name: shoe.model || shoe.name,
        price: shoe.price,
        origPrice: shoe.origPrice,
        imageMetaJson: metaFallback,
        colorName: shoe.colour || shoe.colorName,
        brandName: shoe.brandName,
      });
      setWished((prev) => {
        const next = new Set(prev);
        if (nowWished) {
          next.add(idx);
          showToast(`Đã lưu ${shoe.model || shoe.name} vào yêu thích`);
        } else {
          next.delete(idx);
          showToast(`Đã bỏ lưu ${shoe.model || shoe.name}`);
        }
        return next;
      });
    },
    [catalog, showToast]
  );

  const triggerHeroAddToBag = useCallback(
    (onAfter) => {
      if (!requireLoginForCart("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.")) return;
      setAutoplayPlaying(false);
      const s = catalog[safeCur] || SHOES[0];
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const done = () => {
        addToCart(safeCur, selectedSize);
        if (onAfter) onAfter();
      };
      if (reduced || !shoeWrapRef.current || !cartBtnRef.current) {
        done();
        return;
      }
      const startR = shoeWrapRef.current.getBoundingClientRect();
      const endR = cartBtnRef.current.getBoundingClientRect();
      const [x0, y0] = s.bbox;
      const flyer = document.createElement("div");
      flyer.className = "flyer";
      flyer.style.cssText = `position:fixed;z-index:120;pointer-events:none;transform-origin:center center;left:${startR.left}px;top:${startR.top}px;width:${startR.width}px;height:${startR.height}px;`;
      const fit = document.createElement("div");
      fit.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden;";
      const img = document.createElement("img");
      img.src = proxyUrl(s.url, s.type === "sheet" ? 1600 : 420);
      img.style.cssText = `position:absolute;max-width:none;width:${100 / s.bw}%;height:${
        100 / s.bh
      }%;left:${(-x0 / s.bw) * 100}%;top:${(-y0 / s.bh) * 100}%;`;
      fit.appendChild(img);
      flyer.appendChild(fit);
      document.body.appendChild(flyer);

      const ex = endR.left + endR.width / 2 - (startR.left + startR.width / 2);
      const ey = endR.top + endR.height / 2 - (startR.top + startR.height / 2);
      flyer.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 0.95 },
          {
            transform: `translate(${ex * 0.5}px, ${Math.min(0, ey) - 60}px) scale(0.55) rotate(-8deg)`,
            opacity: 0.7,
          },
          { transform: `translate(${ex}px, ${ey}px) scale(0.12) rotate(-14deg)`, opacity: 0.1 },
        ],
        { duration: 520, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "forwards" }
      ).onfinish = () => {
        flyer.remove();
        done();
      };
    },
    [addToCart, catalog, safeCur, selectedSize]
  );

  const burstConfetti = useCallback(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = confettiRef.current;
    if (reduced || !canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#161615", "#C2461A", "#4A6FA5", "#6B732D", "#B8DE42", "#E0B83E"];
    const parts = Array.from({ length: 85 }, () => ({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.72) * 16 - 4,
      size: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 12,
      life: 1,
    }));
    const step = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.rot += p.vrot;
        p.life -= 0.014;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      });
      if (alive) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    step();
  }, []);

  const openQuickView = useCallback(
    (idx) => {
      setQvIdx(idx);
      setQvSize(selectedSize);
      trackRecent(idx);
      setActivePanel("qvModal");
    },
    [selectedSize, trackRecent]
  );

  const openTrackModal = useCallback(
    (code) => {
      setTrackCode(code || orders[0]?.id || "VLX-2026-8888");
      setActivePanel("trackModal");
    },
    [orders]
  );

  const toggleCompare = useCallback(
    (idx) => {
      setCompareList((prev) => {
        if (prev.includes(idx)) return prev.filter((i) => i !== idx);
        if (prev.length >= 3) {
          showToast("Chỉ chọn tối đa 3 đôi để so sánh");
          return prev;
        }
        return [...prev, idx];
      });
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    setUiTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      showToast(next === "dark" ? "Đã bật chế độ phòng lab tối" : "Đã bật chế độ studio sáng");
      return next;
    });
  }, [showToast]);

  // Theo dõi cuộn trang & thanh điều hướng đang hoạt động
  useEffect(() => {
    const onScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / docH));
      setScrollPct(pct);
      setShowBackTop(window.scrollY > 420);
      const pastHero = window.scrollY > 680;
      const nearFooter =
        window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 260;
      setShowStickyBuy(pastHero && !nearFooter);

      const y = window.scrollY + 140;
      let active = "";
      TRACKED_SECTION_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) active = id;
      });
      setActiveSection(active);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // IntersectionObserver cho hiệu ứng reveal & đếm KPI (chạy lại khi catalog load xong từ DB)
  useEffect(() => {
    const root = rootRef.current;
    if (!root || loadingProducts || catalog.length === 0) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveals = root.querySelectorAll(".reveal");

    if (reduced || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("in"));
      return undefined;
    }

    let kpiDone = false;
    const runKpiCount = () => {
      if (kpiDone) return;
      kpiDone = true;
      root.querySelectorAll(".kpi-num").forEach((el) => {
        const target = Number(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const start = performance.now();
        const dur = 760;
        const step = (now) => {
          const p = Math.min(1, (now - start) / dur);
          const ease = 1 - Math.pow(1 - p, 3);
          el.textContent = fmtNum(Math.round(target * ease)) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("in");
          if (en.target.classList.contains("kpi-grid")) runKpiCount();
          io.unobserve(en.target);
        });
      },
      { threshold: 0.05 }
    );
    reveals.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [catalog.length, loadingProducts]);

  // Phím tắt điều khiển
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setActivePanel(null);
        setChatOpen(false);
        return;
      }
      if (["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "/") {
        e.preventDefault();
        setActivePanel("searchModal");
      } else if (e.key === "?") {
        e.preventDefault();
        setActivePanel("shortcutModal");
      } else if (e.key === "ArrowLeft") {
        selectColor(safeCur - 1, true);
      } else if (e.key === "ArrowRight") {
        selectColor(safeCur + 1, true);
      } else if (e.key.toLowerCase() === "b") {
        triggerHeroAddToBag();
      } else if (e.key.toLowerCase() === "x") {
        setActivePanel("sizeModal");
      } else if (e.key.toLowerCase() === "y") {
        toggleWish(safeCur);
      } else if (e.key.toLowerCase() === "t") {
        toggleTheme();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [safeCur, selectColor, triggerHeroAddToBag, toggleWish, toggleTheme]);

  // Biến CSS động theo phối màu hiện tại
  const p = activeShoe.palette;
  const stageVars = {
    "--stage-bg": p.stageBg,
    "--stage-well": p.stageWell,
    "--stage-spot": p.spot,
    "--stage-ink": p.stageInk,
    "--stage-sub": p.stageSub,
    "--stage-muted": p.stageMuted,
    "--stage-line": p.stageLine,
    "--stage-btn-bg": p.btnBg,
    "--stage-btn-ink": p.btnInk,
    "--stage-shadow": p.shadow,
    "--accent": p.accent,
    "--accent-ink": p.accentInk,
    "--boxAr": BOX_AR.toFixed(4),
  };

  return (
    <div ref={rootRef} className="velox-home" data-theme={uiTheme} style={stageVars}>
      <canvas ref={confettiRef} id="confettiCanvas" aria-hidden="true" />
      <VeloxIconSprite />

      <VeloxHeader
        uiTheme={uiTheme}
        activeSection={activeSection}
        scrollPct={scrollPct}
        memberPoints={memberPoints}
        wishCount={wished.size}
        cartCount={cartCount}
        cartBump={cartBump}
        mobileNavOpen={activePanel === "mobileNav"}
        onCopyPromo={() => copyText("GIAM10", "Đã sao chép mã GIAM10 (-10%)")}
        onOpenMobileNav={() => setActivePanel("mobileNav")}
        onCloseMobileNav={() => setActivePanel(null)}
        onOpenSearch={() => setActivePanel("searchModal")}
        onToggleTheme={toggleTheme}
        onOpenShortcuts={() => setActivePanel("shortcutModal")}
        onOpenTrack={openTrackModal}
        onOpenMember={() => setActivePanel("memberModal")}
        onOpenWish={() => setActivePanel("wishDrawer")}
        onOpenCart={() => {
          if (!requireLoginForCart("Vui lòng đăng nhập để xem giỏ hàng.")) return;
          setActivePanel("cartDrawer");
        }}
        onOpenSize={() => setActivePanel("sizeModal")}
        cartBtnRef={cartBtnRef}
      />

      {loadingProducts ? (
        <section className="section" style={{ minHeight: "62vh", display: "grid", placeItems: "center" }}>
          <div className="container" style={{ textAlign: "center", maxWidth: 520 }}>
            <div className="sec-kicker" style={{ justifyContent: "center" }}>
              <span className="sec-kicker-num">API</span>
              <span>Đang kết nối Product Service (:8081)</span>
            </div>
            <h2 className="sec-title" style={{ marginBottom: 8 }}>
              Đang tải sản phẩm từ database...
            </h2>
            <p className="sec-sub" style={{ margin: "0 auto" }}>
              Vui lòng chờ giây lát trong khi hệ thống lấy dữ liệu mới nhất từ MySQL.
            </p>
          </div>
        </section>
      ) : fetchError || catalog.length === 0 ? (
        <section className="section" style={{ minHeight: "62vh", display: "grid", placeItems: "center" }}>
          <div className="container" style={{ textAlign: "center", maxWidth: 560 }}>
            <div className="sec-kicker" style={{ justifyContent: "center" }}>
              <span className="sec-kicker-num" style={{ color: "var(--danger)" }}>
                {fetchError ? "LỖI KẾT NỐI" : "TRỐNG"}
              </span>
              <span>Product Service (:8081)</span>
            </div>
            <h2 className="sec-title" style={{ marginBottom: 12 }}>
              {fetchError ? "Không tải được sản phẩm từ database" : "Database chưa có sản phẩm nào"}
            </h2>
            <p className="sec-sub" style={{ margin: "0 auto 24px" }}>
              {fetchError || "Hãy thêm sản phẩm trong trang Quản trị hoặc khởi động lại DataSeeder."}
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary" onClick={bootstrapFromBackend}>
                Thử tải lại
              </button>
              <a href="/admin/products" className="btn btn-secondary">
                Mở trang Quản trị
              </a>
            </div>
          </div>
        </section>
      ) : (
        <>
          <VeloxHeroStage
            catalog={catalog}
            cur={safeCur}
            selectedSize={selectedSize}
            wishedSet={wished}
            autoplayPlaying={autoplayPlaying}
            cartTotal={cartTotal}
            onSelectColor={selectColor}
            onToggleAutoplay={() => setAutoplayPlaying((v) => !v)}
            onSelectSize={(sz) => {
              setSelectedSize(sz);
              showToast(`Đã chọn size EU ${sz}`);
            }}
            onAddToBagFromHero={triggerHeroAddToBag}
            onOpenSize={() => setActivePanel("sizeModal")}
            onToggleWish={toggleWish}
            onShareColor={() => {
              const slug = activeShoe.model.toLowerCase().replace(/\s+/g, "-");
              if (window.history.replaceState) window.history.replaceState(null, "", `#${slug}`);
              copyText(window.location.href, `Đã chép link phối màu ${activeShoe.model}`);
            }}
            shoeWrapRef={shoeWrapRef}
          />

          <VeloxFlashAndCollection
            catalog={catalog}
            dataSource={dataSource}
            loadingProducts={loadingProducts}
            curFilter={curFilter}
            onChangeFilter={setCurFilter}
            wishedSet={wished}
            compareList={compareList}
            selectedSize={selectedSize}
            recent={recent}
            onClearRecent={() => setRecent([])}
            onOpenQuickView={openQuickView}
            onToggleWish={toggleWish}
            onQuickAddAndOpenCart={addToCartAndOpenCart}
            onAddToCart={addToCart}
            onFocusHero={focusHero}
            onToggleCompare={toggleCompare}
          />

          <VeloxAnatomySection
            catalog={catalog}
            cur={safeCur}
            selectedSize={selectedSize}
            onAddToCart={addToCart}
          />

          <VeloxDistanceSection
            catalog={catalog}
            onJumpFilter={(f) => {
              setCurFilter(f);
              document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
            }}
            onFocusHero={focusHero}
          />

          <VeloxSpectrumSection catalog={catalog} cur={safeCur} onFocusHero={focusHero} />

          <VeloxQuizSection
            catalog={catalog}
            onFocusHero={focusHero}
            onOpenQuickView={openQuickView}
          />
        </>
      )}

      <VeloxTechAndReviews
        reviews={reviews}
        revVotes={revVotes}
        onToggleVote={(vKey) =>
          setRevVotes((prev) => ({ ...prev, [vKey]: !prev[vKey] }))
        }
        onOpenReviewModal={() => setActivePanel("reviewModal")}
        onCopyVip={() => copyText("GIAM500K", "Đã sao chép mã GIAM500K")}
        onUnlockVip={() => showToast("Đã mở khóa mã GIAM500K giảm 500.000₫ (đơn từ 5tr)")}
      />

      <VeloxStoresAndFaq
        onOpenBooking={(city) => {
          setBookingStoreCity(city);
          setActivePanel("bookingModal");
        }}
        onOpenSize={() => setActivePanel("sizeModal")}
        onOpenTrack={openTrackModal}
        onOpenMember={() => setActivePanel("memberModal")}
        onOpenShortcuts={() => setActivePanel("shortcutModal")}
      />

      <VeloxFloatingTools
        catalog={catalog}
        cur={safeCur}
        selectedSize={selectedSize}
        onSelectSize={setSelectedSize}
        onAddToCart={addToCart}
        compareCount={compareList.length}
        onOpenCompare={() => {
          if (compareList.length < 2) {
            showToast("Chọn ít nhất 2 đôi để so sánh");
            return;
          }
          setActivePanel("compareModal");
        }}
        onClearCompare={() => setCompareList([])}
        scrollPct={scrollPct}
        showStickyBuy={showStickyBuy}
        showBackTop={showBackTop}
        chatOpen={chatOpen}
        setChatOpen={setChatOpen}
        toastMsg={toastMsg}
      />

      <div
        className={`overlay${activePanel ? " open" : ""}`}
        onClick={() => setActivePanel(null)}
      />

      <VeloxDrawers
        catalog={catalog}
        activePanel={activePanel}
        cart={cart}
        cartAddons={cartAddons}
        addons={addons}
        wishedSet={wished}
        promoCodeApplied={promoCodeApplied}
        cartSub={cartSub}
        cartDisc={cartDisc}
        cartTotal={cartTotal}
        onClose={() => setActivePanel(null)}
        onChangeItemSize={(pos, size) =>
          setCart((prev) => prev.map((it, i) => (i === pos ? { ...it, size } : it)))
        }
        onChangeItemQty={handleChangeItemQty}
        onRemoveCartItem={handleRemoveCartItem}
        onAddAddon={(id) => {
          const addon = addons.find((x) => Number(x.id) === Number(id));
          if (!addon) return;
          setCartAddons((prev) => (prev.some((x) => Number(x) === Number(id)) ? prev : [...prev, Number(id)]));
          upsertSharedProductItem(currentUser, {
            id: addon.id,
            name: addon.name,
            price: addon.price,
            imageMetaJson: addon.imageMetaJson,
          }, 1);
          const a = addon;
          if (a) showToast(`Đã thêm ${a.name}`);
        }}
        onRemoveAddon={(id) => {
          setCartAddons((prev) => prev.filter((x) => Number(x) !== Number(id)));
          upsertSharedProductItem(currentUser, { id: Number(id) }, 0);
        }}
        onApplyPromo={async (code) => {
          const clean = String(code || "").trim().toUpperCase();
          if (!clean) {
            setPromoCodeApplied("");
            setPromoDiscountAmount(0);
            return;
          }
          if (cartSub <= 0) {
            showToast("Giỏ hàng hiện đang trống");
            return;
          }
          try {
            const res = await promotionService.apply({ code: clean, orderAmount: cartSub });
            setPromoCodeApplied(res.code || clean);
            setPromoDiscountAmount(Number(res.discountAmount || 0));
            showToast(`Đã áp dụng mã ${res.code || clean}`);
          } catch (err) {
            setPromoCodeApplied("");
            setPromoDiscountAmount(0);
            showToast(extractErrorMessage(err, "Mã voucher không hợp lệ hoặc chưa đủ điều kiện."));
          }
        }}
        onRemovePromo={() => {
          setPromoCodeApplied("");
          setPromoDiscountAmount(0);
        }}
        onOpenCheckout={() => {
          if (!requireLoginForCart("Vui lòng đăng nhập để tiến hành thanh toán.")) return;
          if (cart.length === 0 && cartAddons.length === 0) {
            showToast("Giỏ hàng hiện đang trống");
            return;
          }
          for (const id of cartAddons) {
            const addon = addons.find((item) => Number(item.id) === Number(id));
            if (addon) {
              upsertSharedProductItem(currentUser, {
                id: addon.id,
                name: addon.name,
                price: addon.price,
                imageMetaJson: addon.imageMetaJson,
              }, 1);
            }
          }
          setActivePanel(null);
          navigate("/checkout", {
            state: promoCodeApplied ? { voucherCode: promoCodeApplied } : undefined,
          });
        }}
        onMoveWishToCart={(idx) => {
          addToCart(idx, selectedSize);
          setWished((prev) => {
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
          setActivePanel("cartDrawer");
        }}
        onToggleWish={toggleWish}
      />

      <VeloxModals
        catalog={catalog}
        activePanel={activePanel}
        qvIdx={qvIdx}
        qvSize={qvSize}
        setQvIdx={setQvIdx}
        setQvSize={setQvSize}
        compareList={compareList}
        orders={orders}
        bookings={bookings}
        memberPoints={memberPoints}
        trackCode={trackCode}
        setTrackCode={setTrackCode}
        bookingStoreCity={bookingStoreCity}
        setBookingStoreCity={setBookingStoreCity}
        cartTotal={cartTotal}
        onClose={() => setActivePanel(null)}
        onFocusHero={focusHero}
        onOpenQuickView={openQuickView}
        onAddToCartAndOpenCart={addToCartAndOpenCart}
        onOpenTrack={openTrackModal}
        onAdvanceOrder={(id) => {
          const steps = ["Đã đặt", "Đóng gói", "Đang giao", "Hoàn tất"];
          setOrders((prev) =>
            prev.map((o) => {
              if (o.id !== id) return o;
              const nextStatus = Math.min(3, o.status + 1);
              showToast(`Cập nhật: ${steps[nextStatus]}`);
              return { ...o, status: nextStatus };
            })
          );
        }}
        onCancelOrder={(id) => {
          setOrders((prev) => prev.filter((o) => o.id !== id));
          showToast(`Đã hủy đơn ${id}`);
          setActivePanel(null);
        }}
        onCopyText={copyText}
        onSubmitOrder={async ({ customerName, phone, shippingAddress, pay, ship, shipFee }) => {
          const backendItems = cart
            .map((it) => {
              const s = catalog[it.idx] || catalog.find((x) => x.productId === it.productId);
              return s?.productId
                ? {
                    productId: Number(s.productId),
                    quantity: Number(it.qty),
                    size: it.size != null && String(it.size).trim() !== "" ? String(it.size).trim() : undefined,
                  }
                : null;
            })
            .filter(Boolean);

          let code = "VLX-2026-" + Math.floor(1000 + Math.random() * 9000);
          if (dataSource === "api" && backendItems.length > 0) {
            try {
              const result = await orderService.create({
                customerId: currentUser?.id,
                customerName: customerName || currentUser?.fullName,
                shippingAddress: shippingAddress || undefined,
                phone: phone || undefined,
                voucherCode: promoCodeApplied || undefined,
                items: backendItems,
              });
              code = result?.orderCode || (result?.id ? `ORD-${result.id}` : code);
              clearVariantsCache();
              // Xóa các cart-items đã đặt khỏi backend
              await Promise.allSettled(
                cart
                  .filter((it) => it.cartItemId)
                  .map((it) => cartService.removeItem(it.cartItemId))
              );
            } catch (err) {
              showToast(
                err.response?.data?.message ||
                  "Không thể tạo đơn hàng trên Order Service (:8082)."
              );
              return null;
            }
          }

          const now = new Date();
          const dateStr = `${String(now.getDate()).padStart(2, "0")}/${String(
            now.getMonth() + 1
          ).padStart(2, "0")}/${now.getFullYear()}`;
          const newOrder = {
            id: code,
            date: dateStr,
            total: cartTotal + shipFee,
            status: 1,
            pay,
            ship,
            items: cart.map((it) => ({ ...it })),
          };
          setOrders((prev) => [newOrder, ...prev]);
          setMemberPoints((pts) => pts + 150);
          setCart([]);
          setCartAddons([]);
          setPromoCodeApplied("");
          burstConfetti();
          return code;
        }}
        onSubmitBooking={({ store, name, date, slot }) => {
          const rec = {
            id: "FIT-" + Math.floor(1000 + Math.random() * 9000),
            store,
            name,
            date,
            slot,
          };
          setBookings((prev) => [rec, ...prev]);
          showToast(`Đã xác nhận lịch đo chân 3D (${rec.id})`);
          return rec;
        }}
        onCancelBooking={(id) => {
          setBookings((prev) => prev.filter((x) => x.id !== id));
          showToast(`Đã hủy lịch ${id}`);
        }}
        onSubmitReview={(review) => {
          setReviews((prev) => [review, ...prev]);
          setActivePanel(null);
          showToast("Cảm ơn bạn đã gửi đánh giá");
        }}
        onShowToast={showToast}
      />
    </div>
  );
}
