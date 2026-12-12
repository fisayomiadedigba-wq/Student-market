import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgePercent,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Download,
  Headphones,
  Heart,
  Info,
  FileText,
  Shield,
  Mail,
  RefreshCw,
  LayoutDashboard,
  LogOut,
  Loader2,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  Pen,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Send,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import PaystackPop from "@paystack/inline-js";
import {
  createRecord,
  deleteRecord,
  firebaseEnabled,
  getUserData,
  getUserRole,
  logOut,
  register,
  resetPassword,
  sanitizeInput,
  signIn,
  subscribeToCollection,
  uploadMedia,
  updateUserData,
  updateRecord,
  validateEmail,
  validatePhone,
  watchAuth,
  type Role,
  type UserData,
} from "./lib/marketplace";

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  sellerId: string;
  image: string;
  description?: string;
  colors?: string[];
  sizes?: string[];
};
type CartItem = Product & { quantity: number };
type Order = {
  id: string;
  customer: string;
  customerUid: string;
  sellerId: string;
  item: string;
  total: number;
  deliveryPin: string;
  status: "Incoming" | "Accepted" | "Out for delivery" | "Completed" | "Cancelled";
};
type Vendor = {
  id: string;
  name: string;
  campus: string;
  products: number;
  rating: number;
  status: "Verified" | "Pending" | "Rejected" | "Warned" | "Banned";
  socialHandle?: string;
  photo?: string;
  ownerUid?: string;
  rejectionReason?: string;
};
type Refund = {
  id: string;
  orderId: string;
  customer: string;
  customerUid: string;
  vendor: string;
  amount: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
};
type Favorite = {
  id: string;
  userId: string;
  productId: string;
  createdAt?: any;
};
type Review = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: any;
};
type Message = {
  id: string;
  from: string;
  to: string;
  orderId?: string;
  content: string;
  read: boolean;
  createdAt?: any;
};
type Promotion = {
  id: string;
  code: string;
  title: string;
  vendor: string;
  fee: number;
  paid: boolean;
  status: "Pending" | "Approved" | "Rejected";
  placement?: "Promo deal" | "Flash sale" | "Native banner" | "Display banner" | "Native + display";
  duration?: "24 hours" | "3 days" | "7 days" | "1 month";
};

const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

function Toast({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <div className={`toast toast-${toast.type}`}>
      {toast.type === "success" && <Check size={16} />}
      {toast.type === "error" && <X size={16} />}
      {toast.type === "info" && <Info size={16} />}
      <span>{toast.message}</span>
    </div>
  );
}

const adPrices: Record<string, Record<string, number>> = {
  "Display banner": { "24 hours": 5000, "3 days": 10000, "7 days": 20000, "1 month": 75000 },
};

const productImages = [
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
];

const initialPromotions: Promotion[] = [
  {
    id: "promo-1",
    code: "STUDENT10",
    title: "10% off all study essentials",
    vendor: "Tech Hub NG",
    fee: 0,
    paid: true,
    status: "Approved",
    placement: "Promo deal",
    duration: "7 days",
  },
  {
    id: "promo-2",
    code: "CAMPUS15",
    title: "15% off electronics",
    vendor: "Campus Store",
    fee: 0,
    paid: true,
    status: "Approved",
    placement: "Flash sale",
    duration: "24 hours",
  },
];

function IconButton({
  label,
  children,
  onClick,
}: {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button className="icon-button" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function Badge({ status }: { status: string }) {
  const tone = /verified|approved|completed|active/i.test(status)
    ? "success"
    : /banned|rejected/i.test(status)
      ? "danger"
      : "warning";
  return <span className={`badge ${tone}`}>{status}</span>;
}

function AuthScreen({ onDemo, showToast }: { onDemo: (role: Role) => void; showToast: (message: string, type?: "success" | "error" | "info") => void }) {
  const [role, setRole] = useState<Role>("customer");
  const [mode, setMode] = useState<"signin" | "register" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!firebaseEnabled) return onDemo(role);
    setBusy(true);
    setError("");
    try {
      if (mode === "register" && role === "admin") {
        throw new Error("Admin accounts must be assigned by an existing administrator.");
      }
      if (mode === "reset") {
        await resetPassword(email);
        setResetSent(true);
      } else {
        const credential =
          mode === "signin" ? await signIn(email, password) : await register(email, password, role);
        onDemo(credential ? await getUserRole(credential.user) : role);
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message.replace("Firebase: ", "") : "Unable to continue.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-story">
        <div className="brand inverse">
          <span>SM</span>
          <div>
            <strong>SMp</strong>
            <small>Student Marketplace</small>
          </div>
        </div>
        <div>
          <p className="eyebrow">One campus. Every essential.</p>
          <h1>Commerce built around student life.</h1>
          <p>
            Shop trusted campus stores, grow your seller business, or operate the marketplace from
            one secure platform.
          </p>
        </div>
        <div className="trust-row">
          <ShieldCheck size={19} />
          <span>Verified sellers</span>
          <Truck size={19} />
          <span>Campus delivery</span>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand brand">
            <span>SM</span>
            <div>
              <strong>SMp</strong>
              <small>Student Marketplace</small>
            </div>
          </div>
          <p className="eyebrow">Welcome back</p>
          <h2>
            {mode === "reset"
              ? "Reset your password"
              : mode === "signin"
                ? "Sign in to your account"
                : "Create your account"}
          </h2>
          <p className="muted">
            {mode === "reset"
              ? "Enter your email to receive a password reset link"
              : "Choose the workspace you need today."}
          </p>
          {mode !== "reset" && (
            <div className="role-picker">
              {(["customer", "seller", "admin"] as Role[]).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={role === item ? "active" : ""}
                  onClick={() => setRole(item)}
                >
                  {item === "customer" ? (
                    <ShoppingBag />
                  ) : item === "seller" ? (
                    <Store />
                  ) : (
                    <ShieldCheck />
                  )}
                  <span>{item}</span>
                </button>
              ))}
            </div>
          )}
          {resetSent ? (
            <div className="form-success">
              <Mail size={24} style={{ marginBottom: "12px" }} />
              <p style={{ textAlign: "center" }}>
                Password reset email sent to <strong>{email}</strong>. Check your inbox and follow the
                instructions.
              </p>
              <button
                className="button primary full"
                onClick={() => {
                  setResetSent(false);
                  setMode("signin");
                }}
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label>
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`${role}@smp.ng`}
                />
              </label>
              {mode !== "reset" && (
                <label>
                  Password
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </label>
              )}
              {error && <p className="form-error">{error}</p>}
              <button className="button primary full" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : mode === "reset"
                    ? "Send reset link"
                    : mode === "signin"
                      ? "Sign in"
                      : "Create account"}
              </button>
            </form>
          )}
          {!firebaseEnabled && (
            <button className="button demo full" onClick={() => onDemo(role)}>
              Explore {role} demo <ChevronRight size={16} />
            </button>
          )}
          {mode === "signin" && (
            <button className="text-button" onClick={() => setMode("reset")}>
              Forgot your password?
            </button>
          )}
          {mode !== "reset" && (
            <button
              className="text-button"
              onClick={() => setMode(mode === "signin" ? "register" : "signin")}
            >
              {mode === "signin"
                ? "New to SMp? Create an account"
                : "Already have an account? Sign in"}
            </button>
          )}
          {!firebaseEnabled && (
            <div className="setup-note">
              <ShieldCheck size={17} />
              <span>
                <strong>Secure demo mode</strong> — connect Firebase using the included setup guide
                to enable cloud data.
              </span>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function Header({
  title,
  subtitle,
  onLogout,
  onNotifications,
  onProfile,
  mobileMenu,
}: {
  title: string;
  subtitle: string;
  onLogout: () => void;
  onNotifications?: () => void;
  onProfile?: () => void;
  mobileMenu?: () => void;
}) {
  return (
    <header className="topbar">
      <div className="topbar-copy">
        {mobileMenu && (
          <IconButton label="Open menu" onClick={mobileMenu}>
            <Menu size={20} />
          </IconButton>
        )}
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <IconButton
          label="Notifications"
          onClick={onNotifications}
        >
          <Bell size={19} />
          <i />
        </IconButton>
        {onProfile ? (
          <IconButton label="Profile" onClick={onProfile}>
            <UserRound size={19} />
          </IconButton>
        ) : (
          <IconButton label="Sign out" onClick={onLogout}>
            <LogOut size={19} />
          </IconButton>
        )}
      </div>
    </header>
  );
}

function CustomerApp({
  products,
  orders,
  setOrders,
  messages,
  setMessages,
  user,
  userData,
  onLogout,
  showToast,
}: {
  products: Product[];
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  user: any;
  userData: UserData | null;
  onLogout: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToastLocal = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const [page, setPage] = useState<
    | "home"
    | "browse"
    | "cart"
    | "orders"
    | "account"
    | "saved"
    | "seller"
    | "messages"
    | "wallet"
    | "addresses"
    | "settings"
    | "about"
    | "terms"
    | "privacy"
    | "contact"
    | "refund"
  >("home");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refundModal, setRefundModal] = useState<{ order: Order } | null>(null);
  const [orderDetailModal, setOrderDetailModal] = useState<Order | null>(null);
  const [savedItems, setSavedItems] = useState<Favorite[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewModal, setReviewModal] = useState<{ product: Product } | null>(null);
  const [messageModal, setMessageModal] = useState<{ orderId: string; sellerId: string } | null>(
    null,
  );
  const [productDetailModal, setProductDetailModal] = useState<Product | null>(null);
  const [selectedSeller, setSelectedSeller] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [deliveryAddresses, setDeliveryAddresses] = useState<string[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [fundAmount, setFundAmount] = useState("");
  const [fundModal, setFundModal] = useState(false);
  const [showNativeAd, setShowNativeAd] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [editingNameValue, setEditingNameValue] = useState("");
  const filtered = products.filter((p) =>
    `${p.name} ${p.category} ${p.sellerId}`.toLowerCase().includes(search.toLowerCase()),
  );
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountedTotal = total - promoDiscount;
  const finalTotal = discountedTotal + 1500;
  const userName = userData?.displayName || user?.email?.split("@")[0] || "User";
  const userUid = user?.uid || "demo-user";

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const toggleFavorite = async (productId: string) => {
    if (!userUid) return;
    const existing = savedItems.find((f) => f.productId === productId);
    if (existing) {
      await deleteRecord("favorites", existing.id);
      setSavedItems((s) => s.filter((f) => f.id !== existing.id));
      notify("Removed from favorites");
    } else {
      const result = await createRecord("favorites", {
        userId: userUid,
        productId,
      });
      setSavedItems((s) => [
        ...s,
        { id: result?.id ?? crypto.randomUUID(), userId: userUid, productId },
      ]);
      notify("Added to favorites");
    }
  };

  const isFavorite = (productId: string) => savedItems.some((f) => f.productId === productId);

  useEffect(() => {
    if (!firebaseEnabled || !userUid) return;
    const unsubscribe = subscribeToCollection<Favorite>("favorites", (items) => {
      setSavedItems(items.filter((f) => f.userId === userUid));
    });
    return () => unsubscribe();
  }, [userUid]);

  const submitReview = async (product: Product, rating: number, comment: string) => {
    if (!userUid) return;
    setLoading(true);
    try {
      const review: Review = {
        id: crypto.randomUUID(),
        productId: product.id,
        userId: userUid,
        userName: userName,
        rating,
        comment: sanitizeInput(comment),
      };
      await createRecord("reviews", review);
      setReviews((r) => [...r, review]);
      setReviewModal(null);
      setLoading(false);
      notify("Review submitted successfully");
    } catch (error) {
      console.error("Error submitting review:", error);
      setLoading(false);
      notify("Failed to submit review");
    }
  };

  const sendMessage = async (orderId: string, sellerId: string, content: string) => {
    if (!userUid) return;
    setLoading(true);
    try {
      const message: Message = {
        id: crypto.randomUUID(),
        from: userUid,
        to: sellerId,
        orderId,
        content: sanitizeInput(content),
        read: false,
      };
      await createRecord("messages", message);
      setMessages((m) => [...m, message]);
      setMessageModal(null);
      setLoading(false);
      notify("Message sent");
    } catch (error) {
      console.error("Error sending message:", error);
      setLoading(false);
      notify("Failed to send message");
    }
  };

  const applyPromoCode = () => {
    const validPromo = initialPromotions.find(
      (p) => p.code === promoCode.toUpperCase() && p.status === "Approved" && p.paid,
    );
    if (validPromo) {
      const discount = total * 0.1;
      setPromoDiscount(discount);
      notify(`Promo code applied! You saved ${money(discount)}`);
    } else {
      notify("Invalid or inactive promo code");
    }
  };
  const add = (product: Product) => {
    setCart((current) =>
      current.some((item) => item.id === product.id)
        ? current.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          )
        : [...current, { ...product, quantity: 1 }],
    );
    notify(`${product.name} added to cart`);
  };
  const placeOrder = async (event: FormEvent) => {
    event.preventDefault();
    if (!address || !phone || cart.length === 0) return;

    const sanitizedAddress = sanitizeInput(address);
    const sanitizedPhone = sanitizeInput(phone);

    if (!validatePhone(sanitizedPhone)) {
      notify("Please enter a valid phone number");
      return;
    }

    setLoading(true);
    try {
      const deliveryPin = Math.floor(1000 + Math.random() * 9000).toString();
      const newOrder: Order = {
        id: `SMP-${Math.floor(4100 + Math.random() * 800)}`,
        customer: userName,
        customerUid: userUid,
        sellerId: cart[0].sellerId,
        item: cart.map((x) => x.name).join(", "),
        total: finalTotal,
        deliveryPin,
        status: "Incoming",
      };

      const paystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
      if (paystackKey) {
        const paystack = new PaystackPop();
        paystack.newTransaction({
          key: paystackKey,
          email: user?.email || "customer@example.com",
          amount: finalTotal * 100,
          onSuccess: async () => {
            const result = await createRecord("orders", {
              ...newOrder,
              address: sanitizedAddress,
              phone: sanitizedPhone,
            });
            setOrders((current) => [{ ...newOrder, id: result?.id ?? newOrder.id }, ...current]);
            setCart([]);
            setPromoCode("");
            setPromoDiscount(0);
            setCheckout(false);
            setPage("orders");
            setLoading(false);
            notify(`Order placed! Your delivery PIN: ${deliveryPin}`);
          },
          onCancel: () => {
            setLoading(false);
            notify("Payment cancelled");
          },
          onError: (paymentError) => {
            setLoading(false);
            notify(paymentError.message || "Payment could not be started");
          },
        });
      } else {
        const result = await createRecord("orders", {
          ...newOrder,
          address: sanitizedAddress,
          phone: sanitizedPhone,
        });
        setOrders((current) => [{ ...newOrder, id: result?.id ?? newOrder.id }, ...current]);
        setCart([]);
        setPromoCode("");
        setPromoDiscount(0);
        setCheckout(false);
        setPage("orders");
        setLoading(false);
        notify(`Order placed! Your delivery PIN: ${deliveryPin}`);
      }
    } catch (error) {
      console.error("Error placing order:", error);
      setLoading(false);
      notify("Failed to place order. Please try again.");
    }
  };

  const requestRefund = async (order: Order, reason: string) => {
    setLoading(true);
    try {
      const refund: Refund = {
        id: `REF-${Math.floor(200 + Math.random() * 800)}`,
        orderId: order.id,
        customer: userName,
        customerUid: userUid,
        vendor: order.sellerId,
        amount: order.total,
        reason: sanitizeInput(reason),
        status: "Pending",
      };
      await createRecord("refunds", refund);
      setRefundModal(null);
      setLoading(false);
      notify("Refund request submitted");
    } catch (error) {
      console.error("Error requesting refund:", error);
      setLoading(false);
      notify("Failed to submit refund request");
    }
  };

  const cancelOrder = async (order: Order) => {
    if (order.status !== "Incoming") {
      notify("Can only cancel incoming orders");
      return;
    }
    setLoading(true);
    try {
      await updateRecord("orders", order.id, { status: "Cancelled" });
      setOrders((o) =>
        o.map((ord) => (ord.id === order.id ? { ...ord, status: "Cancelled" } : ord)),
      );
      setLoading(false);
      notify("Order cancelled");
    } catch (error) {
      console.error("Error cancelling order:", error);
      setLoading(false);
      notify("Failed to cancel order");
    }
  };

  const fundWallet = async (amount: number) => {
    if (!amount || amount < 100) {
      notify("Minimum funding amount is ₦100");
      return;
    }
    setLoading(true);
    const paystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    if (paystackKey) {
      const paystack = new PaystackPop();
      paystack.newTransaction({
        key: paystackKey,
        email: user?.email || "customer@example.com",
        amount: amount * 100,
        onSuccess: async () => {
          setWalletBalance((b) => b + amount);
          setFundModal(false);
          setFundAmount("");
          setLoading(false);
          notify(`Wallet funded with ${money(amount)}`);
        },
        onCancel: () => {
          setLoading(false);
          notify("Payment cancelled");
        },
        onError: (paymentError) => {
          setLoading(false);
          notify(paymentError.message || "Payment could not be started");
        },
      });
    } else {
      setWalletBalance((b) => b + amount);
      setFundModal(false);
      setFundAmount("");
      setLoading(false);
      notify(`Wallet funded with ${money(amount)}`);
    }
  };

  return (
    <div className="mobile-shell">
      <Header title="SMp" subtitle="Student Marketplace" onLogout={onLogout} />
      <main className="mobile-content">
        {page === "home" && (
          <>
            <section className="welcome">
              <p>Good morning, {userName}</p>
              <h2>Student essentials, delivered to your door.</h2>
            </section>
            <button className="search-launch" onClick={() => setPage("browse")}>
              <Search size={19} />
              Search products, brands & student stores
            </button>
            <SectionTitle title="Flash deals" action="See all" onAction={() => setPage("browse")} />
            <section className="hero">
              <div>
                <span>Semester deals</span>
                <h3>Up to 35% off study & tech gear</h3>
                <button onClick={() => setPage("browse")}>
                  Shop deals <ChevronRight size={16} />
                </button>
              </div>
            </section>
            <div className="product-grid">
              {products.slice(0, 4).map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onAdd={add}
                  isFavorite={isFavorite(p.id)}
                  onToggleFavorite={() => toggleFavorite(p.id)}
                  onReview={(product) => setReviewModal({ product })}
                  reviews={reviews}
                  onViewDetail={setProductDetailModal}
                />
              ))}
            </div>
          </>
        )}
        {page === "browse" && (
          <>
            <SectionTitle
              title="Explore products"
              subtitle={`${filtered.length} items from verified sellers`}
            />
            <div className="search-field">
              <Search size={18} />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search headphones, backpacks, books…"
              />
            </div>
            <div className="chips">
              {["All", "Electronics", "Fashion", "Study"].map((c) => (
                <button
                  key={c}
                  onClick={() => setSearch(c === "All" ? "" : c)}
                  className={search === c || (c === "All" && !search) ? "active" : ""}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="product-grid">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onAdd={add}
                  isFavorite={isFavorite(p.id)}
                  onToggleFavorite={() => toggleFavorite(p.id)}
                  onReview={(product) => setReviewModal({ product })}
                  reviews={reviews}
                  onViewDetail={setProductDetailModal}
                />
              ))}
            </div>
          </>
        )}
        {page === "cart" && (
          <>
            <SectionTitle
              title="Your cart"
              subtitle={`${cart.reduce((s, x) => s + x.quantity, 0)} items`}
            />
            {cart.length === 0 ? (
              <Empty
                icon={<ShoppingCart />}
                title="Your cart is empty"
                action="Browse products"
                onAction={() => setPage("browse")}
              />
            ) : (
              <>
                <div className="stack">
                  {cart.map((item) => (
                    <div className="cart-row" key={item.id}>
                      <img src={item.image} />
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.sellerId}</small>
                        <b>{money(item.price)}</b>
                      </div>
                      <div className="qty">
                        <button
                          onClick={() =>
                            setCart((c) =>
                              c
                                .map((x) =>
                                  x.id === item.id
                                    ? { ...x, quantity: Math.max(0, x.quantity - 1) }
                                    : x,
                                )
                                .filter((x) => x.quantity),
                            )
                          }
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => add(item)}>+</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="summary">
                  <p>
                    <span>Subtotal</span>
                    <b>{money(total)}</b>
                  </p>
                  {promoDiscount > 0 && (
                    <p>
                      <span>Promo discount</span>
                      <b style={{ color: "var(--success)" }}>−{money(promoDiscount)}</b>
                    </p>
                  )}
                  <p>
                    <span>Campus delivery</span>
                    <b>{money(1500)}</b>
                  </p>
                  <p className="grand">
                    <span>Total</span>
                    <b>{money(finalTotal)}</b>
                  </p>
                  <button className="button primary full" onClick={() => setCheckout(true)}>
                    Proceed to checkout
                  </button>
                </div>
              </>
            )}
          </>
        )}
        {page === "orders" && (
          <>
            <SectionTitle title="Your orders" subtitle="Track deliveries and manage refunds" />
            <div className="stack">
              {orders
                .filter((o) => o.customerUid === userUid)
                .map((o) => (
                  <article className="order-card" key={o.id}>
                    <div>
                      <code>#{o.id}</code>
                      <Badge status={o.status} />
                    </div>
                    <h4>{o.item}</h4>
                    <p>{money(o.total)}</p>
                    <div className="order-progress" aria-label={`Order status: ${o.status}`}>
                      {["Paid", "Accepted", "On the way", "Completed"].map((step, index) => {
                        const progress =
                          o.status === "Completed"
                            ? 4
                            : o.status === "Out for delivery"
                              ? 3
                              : o.status === "Accepted"
                                ? 2
                                : 1;
                        return (
                          <span className={index < progress ? "done" : ""} key={step}>
                            <i>{index < progress ? <Check size={10} /> : index + 1}</i>
                            <small>{step}</small>
                          </span>
                        );
                      })}
                    </div>
                    {o.status !== "Completed" && o.status !== "Cancelled" && (
                      <div className="delivery-code">
                        <div>
                          <small>Delivery confirmation code</small>
                          <strong>{o.deliveryPin}</strong>
                        </div>
                        <p>Share only after you receive and inspect your order.</p>
                      </div>
                    )}
                    <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                      <button onClick={() => setOrderDetailModal(o)}>View details</button>
                      {o.status === "Incoming" && (
                        <button className="ghost" onClick={() => cancelOrder(o)} disabled={loading}>
                          {loading ? <Loader2 size={14} className="spin" /> : "Cancel"}
                        </button>
                      )}
                      {(o.status === "Completed" || o.status === "Out for delivery") && (
                        <button className="ghost" onClick={() => setRefundModal({ order: o })}>
                          Request refund
                        </button>
                      )}
                      <button
                        className="ghost"
                        onClick={() => setMessageModal({ orderId: o.id, sellerId: o.sellerId })}
                      >
                        Message seller
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </>
        )}
        {page === "saved" && (
          <>
            <button className="button ghost" onClick={() => setPage("home")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Saved items" subtitle={`${savedItems.length} favorites`} />
            {savedItems.length === 0 ? (
              <Empty
                icon={<Heart />}
                title="No saved items yet"
                action="Browse products"
                onAction={() => setPage("browse")}
              />
            ) : (
              <div className="product-grid">
                {savedItems.map((fav) => {
                  const product = products.find((p) => p.id === fav.productId);
                  if (!product) return null;
                  return (
                    <ProductCard
                      key={fav.id}
                      product={product}
                      onAdd={add}
                      isFavorite={true}
                      onToggleFavorite={() => toggleFavorite(product.id)}
                      onReview={(product) => setReviewModal({ product })}
                      reviews={reviews}
                      onViewDetail={setProductDetailModal}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
        {page === "account" && (
          <>
            <SectionTitle title="Your account" subtitle="Profile, saved items and wallet" />
            <div className="profile-card">
              <div className="avatar">{userName.slice(0, 2).toUpperCase()}</div>
              <div style={{ flex: 1 }}>
                {editingName ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input
                      type="text"
                      value={editingNameValue}
                      onChange={(e) => setEditingNameValue(e.target.value)}
                      onBlur={async () => {
                        if (user?.uid && editingNameValue) {
                          await updateUserData(user.uid, { displayName: editingNameValue });
                        }
                        setEditingName(false);
                      }}
                      onKeyDown={async (e) => {
                        if (e.key === "Enter" && user?.uid && editingNameValue) {
                          await updateUserData(user.uid, { displayName: editingNameValue });
                          setEditingName(false);
                        }
                      }}
                      autoFocus
                      style={{ padding: "4px 8px", fontSize: "17px", fontWeight: 700, borderRadius: "6px", border: "1px solid var(--line)" }}
                    />
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3>{userName}</h3>
                    <button
                      onClick={() => {
                        setEditingNameValue(userName);
                        setEditingName(true);
                      }}
                      style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--muted)" }}
                    >
                      <Pen size={14} />
                    </button>
                  </div>
                )}
                <p>{user?.email || userData?.email}</p>
              </div>
            </div>
            {(
              [
                ["Saved items", Heart, () => setPage("saved")],
                ["Messages", MessageSquare, () => setPage("messages")],
                ["SMp wallet", Wallet, () => setPage("wallet")],
                ["Delivery addresses", Truck, () => setPage("addresses")],
                ["Account settings", Settings, () => setPage("settings")],
              ] as Array<[string, typeof Heart, () => void]>
            ).map(([label, Icon, action]) => (
              <button className="menu-row" key={label} onClick={action}>
                <Icon size={19} />
                <span>{label}</span>
                <ChevronRight size={18} />
              </button>
            ))}
          </>
        )}
        {page === "wallet" && (
          <>
            <button className="button ghost" onClick={() => setPage("account")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="SMp wallet" subtitle="Credits, refunds and recent activity" />
            <div className="balance-card">
              <div>
                <small>Available credit</small>
                <h2>{money(walletBalance)}</h2>
                <p>Use your balance automatically at checkout</p>
              </div>
              <button onClick={() => setFundModal(true)}>Fund wallet</button>
            </div>
            <div className="stack transactions">
              {walletBalance === 0 && (
                <p style={{ textAlign: "center", color: "var(--muted)", padding: "20px" }}>
                  No transactions yet
                </p>
              )}
            </div>
          </>
        )}
        {page === "addresses" && (
          <>
            <button className="button ghost" onClick={() => setPage("account")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Delivery addresses" subtitle="Save your hall or hostel location" />
            <form
              className="panel account-form"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const nextAddress = sanitizeInput(String(form.get("address")));
                if (!nextAddress) return;
                setDeliveryAddresses((current) => [...current, nextAddress]);
                event.currentTarget.reset();
                notify("Delivery address saved");
              }}
            >
              <label>
                New address
                <input name="address" required placeholder="Hall, hostel or street address" />
              </label>
              <button className="button primary full" type="submit">
                Save address
              </button>
            </form>
            <div className="stack">
              {deliveryAddresses.map((savedAddress, index) => (
                <div className="menu-row" key={`${savedAddress}-${index}`}>
                  <Truck size={19} />
                  <span>{savedAddress}</span>
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Remove ${savedAddress}`}
                    onClick={() =>
                      setDeliveryAddresses((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        {page === "settings" && (
          <>
            <button className="button ghost" onClick={() => setPage("home")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Settings" subtitle="Account and app information" />
            <div className="panel" style={{ padding: "16px" }}>
              <div className="stack">
                <button className="menu-row" onClick={() => setPage("about")}>
                  <Info size={18} />
                  <span>About</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("terms")}>
                  <FileText size={18} />
                  <span>Terms of Service</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("privacy")}>
                  <Shield size={18} />
                  <span>Privacy Policy</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("contact")}>
                  <Mail size={18} />
                  <span>Contact Us</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("refund")}>
                  <RefreshCw size={18} />
                  <span>Refund Policy</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
        {page === "about" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="About" subtitle="About SMp Marketplace" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>SMp is a student marketplace built for campus commerce. Connect with verified sellers, buy essentials, and grow your own business.</p>
            </div>
          </>
        )}
        {page === "terms" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Terms of Service" subtitle="Our terms and conditions" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>By using SMp, you agree to our terms of service. Be respectful, follow campus rules, and conduct honest transactions.</p>
            </div>
          </>
        )}
        {page === "privacy" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Privacy Policy" subtitle="How we protect your data" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Your privacy matters. We only collect necessary data for transactions and never share it without consent.</p>
            </div>
          </>
        )}
        {page === "contact" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Contact Us" subtitle="Get in touch" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Email us at support@smp.ng for help with orders, accounts, or any issues.</p>
            </div>
          </>
        )}
        {page === "refund" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Refund Policy" subtitle="Our refund guidelines" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Refunds are available for eligible orders within 7 days of delivery. Contact support to start a refund request.</p>
            </div>
          </>
        )}
        {page === "seller" && selectedSeller && (
          <>
            <SectionTitle
              title={selectedSeller}
              subtitle={`${products.filter((p) => p.sellerId === selectedSeller).length} products`}
            />
            <button
              className="button ghost"
              onClick={() => setPage("browse")}
              style={{ marginBottom: "12px" }}
            >
              <ArrowLeft size={16} /> Back to browse
            </button>
            <div className="product-grid">
              {products
                .filter((p) => p.sellerId === selectedSeller)
                .map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onAdd={add}
                    isFavorite={isFavorite(p.id)}
                    onToggleFavorite={() => toggleFavorite(p.id)}
                    onReview={(product) => setReviewModal({ product })}
                    reviews={reviews}
                    onViewDetail={setProductDetailModal}
                  />
                ))}
            </div>
          </>
        )}
        {page === "messages" && (
          <>
            <button className="button ghost" onClick={() => setPage("home")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle
              title="Messages"
              subtitle="Track updates and chat directly with each seller"
            />
            {messages.filter((m) => m.from === userUid || m.to === userUid).length === 0 ? (
              <Empty
                icon={<MessageSquare />}
                title="No messages yet"
                action="Start shopping to message sellers"
                onAction={() => setPage("browse")}
              />
            ) : (
              <div className="stack">
                {messages
                  .filter((m) => m.from === userUid || m.to === userUid)
                  .map((msg) => (
                    <article className="order-card" key={msg.id}>
                      <div>
                        <p className="muted">
                          {msg.from === userUid ? "To seller" : "From seller"}
                        </p>
                        <p style={{ marginTop: "8px" }}>{msg.content}</p>
                        {msg.orderId && <small className="muted">Order: #{msg.orderId}</small>}
                      </div>
                      <Badge status={msg.read ? "Completed" : "Incoming"} />
                    </article>
                  ))}
              </div>
            )}
          </>
        )}
      </main>
      <nav className="bottom-nav">
        {[
          ["home", "Home", LayoutDashboard],
          ["browse", "Explore", Search],
          ["cart", "Cart", ShoppingCart],
          ["orders", "Orders", Package],
          ["saved", "Saved", Heart],
          ["account", "Account", UserRound],
        ].map(([key, label, Icon]) => (
          <button
            key={key as string}
            className={
              page === key ||
              (key === "account" && ["wallet", "addresses", "settings", "messages"].includes(page))
                ? "active"
                : ""
            }
            onClick={() => setPage(key as typeof page)}
          >
            <span>
              <Icon size={20} />
              {key === "cart" && cart.length > 0 && (
                <i>{cart.reduce((s, x) => s + x.quantity, 0)}</i>
              )}
            </span>
            <small>{label as string}</small>
          </button>
        ))}
      </nav>
      {checkout && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={placeOrder}>
            <button type="button" className="modal-close" onClick={() => setCheckout(false)}>
              <X />
            </button>
            <p className="eyebrow">Secure checkout</p>
            <h2>Delivery details</h2>
            <label>
              Street address
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Hall, hostel or street address"
              />
            </label>
            <label>
              Phone number
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 800 000 0000"
                maxLength={15}
              />
            </label>
            <label>
              Promo code (optional)
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="STUDENT10"
                  style={{ flex: 1 }}
                />
                <button type="button" className="button" onClick={applyPromoCode}>
                  Apply
                </button>
              </div>
            </label>
            <div className="payment-option">
              <Check size={18} />
              <span>
                <strong>Paystack card</strong>
                <small>Visa, Mastercard or Verve</small>
              </span>
            </div>
            <button className="button primary full" disabled={loading}>
              {loading ? <Loader2 size={18} className="spin" /> : `Pay ${money(finalTotal)}`}
            </button>
          </form>
        </div>
      )}
      {refundModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setRefundModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Refund request</p>
            <h2>Request a refund</h2>
            <p className="muted">
              Order #{refundModal.order.id} - {money(refundModal.order.total)}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const reason = (e.currentTarget.elements.namedItem("reason") as HTMLInputElement)
                  .value;
                requestRefund(refundModal.order, reason);
              }}
            >
              <label>
                Reason for refund
                <textarea
                  name="reason"
                  required
                  rows={3}
                  placeholder="Describe the issue with your order..."
                  style={{ resize: "vertical", minHeight: "80px" }}
                />
              </label>
              <button className="button primary full" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : "Submit refund request"}
              </button>
            </form>
          </div>
        </div>
      )}
      {orderDetailModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setOrderDetailModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Order details</p>
            <h2>#{orderDetailModal.id}</h2>
            <div className="stack" style={{ marginTop: "16px" }}>
              <p>
                <strong>Items:</strong> {orderDetailModal.item}
              </p>
              <p>
                <strong>Total:</strong> {money(orderDetailModal.total)}
              </p>
              <p>
                <strong>Status:</strong> <Badge status={orderDetailModal.status} />
              </p>
              <p>
                <strong>Delivery PIN:</strong> {orderDetailModal.deliveryPin}
              </p>
              <p>
                <strong>Seller:</strong> {orderDetailModal.sellerId}
              </p>
            </div>
          </div>
        </div>
      )}
      {productDetailModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button
              type="button"
              className="modal-close"
              onClick={() => {
                setProductDetailModal(null);
                setSelectedColor("");
                setSelectedSize("");
              }}
            >
              <X />
            </button>
            <img
              src={productDetailModal.image}
              style={{
                width: "100%",
                height: "200px",
                objectFit: "cover",
                borderRadius: "12px",
                marginBottom: "16px",
              }}
            />
            <p className="eyebrow">{productDetailModal.category}</p>
            <h2>{productDetailModal.name}</h2>
            <p style={{ fontSize: "24px", fontWeight: "700", margin: "8px 0" }}>
              {money(productDetailModal.price)}
            </p>
            <p className="muted" style={{ marginBottom: "16px", lineHeight: "1.6" }}>
              {productDetailModal.description || "No description available."}
            </p>
            {productDetailModal.colors && productDetailModal.colors.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <label style={{ marginBottom: "8px" }}>Color</label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {productDetailModal.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      style={{
                        padding: "8px 16px",
                        border:
                          selectedColor === color
                            ? "2px solid var(--ink)"
                            : "1px solid var(--line)",
                        borderRadius: "8px",
                        background: selectedColor === color ? "var(--soft)" : "white",
                        cursor: "pointer",
                      }}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {productDetailModal.sizes && productDetailModal.sizes.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <label style={{ marginBottom: "8px" }}>Size</label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {productDetailModal.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      style={{
                        padding: "8px 16px",
                        border:
                          selectedSize === size ? "2px solid var(--ink)" : "1px solid var(--line)",
                        borderRadius: "8px",
                        background: selectedSize === size ? "var(--soft)" : "white",
                        cursor: "pointer",
                      }}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              className="button primary full"
              onClick={() => {
                add(productDetailModal);
                setProductDetailModal(null);
                setSelectedColor("");
                setSelectedSize("");
              }}
            >
              Add to cart
            </button>
            <button
              className="button full"
              style={{ marginTop: "8px", background: "var(--soft)", color: "var(--ink)" }}
              onClick={() => {
                setSelectedSeller(productDetailModal.sellerId);
                setPage("seller");
                setProductDetailModal(null);
              }}
            >
              View seller store
            </button>
          </div>
        </div>
      )}
      {reviewModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setReviewModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Write a review</p>
            <h2>Rate {reviewModal.product.name}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const rating = Number(
                  (e.currentTarget.elements.namedItem("rating") as HTMLInputElement).value,
                );
                const comment = (
                  e.currentTarget.elements.namedItem("comment") as HTMLTextAreaElement
                ).value;
                submitReview(reviewModal.product, rating, comment);
              }}
            >
              <label>
                Rating (1-5)
                <select name="rating" required>
                  <option value="5">5 — Excellent</option>
                  <option value="4">4 — Good</option>
                  <option value="3">3 — Average</option>
                  <option value="2">2 — Poor</option>
                  <option value="1">1 — Very poor</option>
                </select>
              </label>
              <label>
                Your review
                <textarea
                  name="comment"
                  required
                  rows={3}
                  placeholder="Share your experience with this product..."
                  style={{ resize: "vertical", minHeight: "80px" }}
                />
              </label>
              <button className="button primary full" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : "Submit review"}
              </button>
            </form>
          </div>
        </div>
      )}
      {messageModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setMessageModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Message seller</p>
            <h2>Contact {messageModal.sellerId}</h2>
            <p className="muted">Order #{messageModal.orderId}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const content = (
                  e.currentTarget.elements.namedItem("message") as HTMLTextAreaElement
                ).value;
                sendMessage(messageModal.orderId, messageModal.sellerId, content);
              }}
            >
              <label>
                Your message
                <textarea
                  name="message"
                  required
                  rows={3}
                  placeholder="Type your message here..."
                  style={{ resize: "vertical", minHeight: "80px" }}
                />
              </label>
              <button className="button primary full" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : "Send message"}
              </button>
            </form>
          </div>
        </div>
      )}
      {fundModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setFundModal(false)}>
              <X />
            </button>
            <p className="eyebrow">Fund wallet</p>
            <h2>Add credit to your wallet</h2>
            <p className="muted">Current balance: {money(walletBalance)}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amount = Number(fundAmount);
                fundWallet(amount);
              }}
            >
              <label>
                Amount (₦)
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  placeholder="1000"
                  required
                />
              </label>
              <button className="button primary full" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : `Fund ${fundAmount ? money(Number(fundAmount)) : ""}`}
              </button>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  onAdd,
  isFavorite = false,
  onToggleFavorite,
  onReview,
  reviews = [],
  onViewDetail,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onReview?: (product: Product) => void;
  reviews?: Review[];
  onViewDetail?: (product: Product) => void;
}) {
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
      : 0;

  return (
    <article
      className="product-card"
      onClick={() => onViewDetail?.(product)}
      style={{ cursor: "pointer" }}
    >
      <div className="product-image">
        <img src={product.image} alt={product.name} />
        <button
          aria-label={isFavorite ? "Remove from favorites" : "Save product"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.();
          }}
          style={{ color: isFavorite ? "var(--orange)" : "inherit" }}
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="product-info">
        <small>{product.sellerId}</small>
        <h4>{product.name}</h4>
        {avgRating > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "4px", marginBottom: "4px" }}>
            <Star size={12} fill="var(--orange)" color="var(--orange)" />
            <small style={{ color: "var(--muted)" }}>
              {avgRating.toFixed(1)} ({productReviews.length})
            </small>
          </div>
        )}
        <div>
          <b>{money(product.price)}</b>
          <div style={{ display: "flex", gap: "4px" }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAdd(product);
              }}
              aria-label={`Add ${product.name}`}
            >
              <Plus size={17} />
            </button>
            {onReview && (
              <button
                className="ghost"
                onClick={(event) => {
                  event.stopPropagation();
                  onReview(product);
                }}
                aria-label={`Review ${product.name}`}
                style={{ padding: "4px 8px" }}
              >
                <Star size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function SectionTitle({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <button onClick={onAction}>{action}</button>}
    </div>
  );
}
function Empty({
  icon,
  title,
  action,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="empty">
      {icon}
      <h3>{title}</h3>
      <button className="button primary" onClick={onAction}>
        {action}
      </button>
    </div>
  );
}

function SellerApp({
  products,
  setProducts,
  orders,
  setOrders,
  promotions,
  setPromotions,
  vendors,
  setVendors,
  messages,
  setMessages,
  user,
  userData,
  onLogout,
  showToast,
}: {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  promotions: Promotion[];
  setPromotions: React.Dispatch<React.SetStateAction<Promotion[]>>;
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  user: any;
  userData: UserData | null;
  onLogout: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToastLocal = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const [page, setPage] = useState<
    | "dashboard"
    | "orders"
    | "products"
    | "growth"
    | "messages"
    | "wallet"
    | "analytics"
    | "verification"
    | "profile"
    | "settings"
    | "seller-about"
    | "seller-terms"
    | "seller-privacy"
    | "seller-contact"
    | "seller-refund"
  >("dashboard");
  const [modal, setModal] = useState<"product" | "promotion" | "edit" | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profileBrand, setProfileBrand] = useState("");
  const [profileBank, setProfileBank] = useState("");
  const [profileAccount, setProfileAccount] = useState("");
  const [editingSellerName, setEditingSellerName] = useState(false);
  const [editingSellerNameValue, setEditingSellerNameValue] = useState("");
  const [verifyModal, setVerifyModal] = useState(false);
  const [verifyBrand, setVerifyBrand] = useState("");
  const [verifySocial, setVerifySocial] = useState("");
  const [verifySelfie, setVerifySelfie] = useState<File | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pinModal, setPinModal] = useState<{ order: Order; pin: string } | null>(null);
  const [orderDetailModal, setOrderDetailModal] = useState<Order | null>(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const sellerName =
    userData?.sellerName || userData?.displayName || user?.email?.split("@")[0] || "Seller";
  const sellerProducts = products.filter((p) => p.sellerId === sellerName);
  const sellerOrders = orders.filter((o) => o.sellerId === sellerName);
  const verification = vendors.find(
    (vendor) => vendor.ownerUid === user?.uid || vendor.name === sellerName,
  );
  const isVerified = verification?.status === "Verified";
  const sellerMessages = messages.filter(
    (message) => message.to === sellerName || message.from === sellerName,
  );
  const advance = async (order: Order) => {
    const statuses: Order["status"][] = ["Incoming", "Accepted", "Out for delivery", "Completed"];
    const nextStatus = statuses[Math.min(statuses.indexOf(order.status) + 1, 3)];

    if (nextStatus === "Completed" && order.status === "Out for delivery") {
      setPinModal({ order, pin: "" });
      return;
    }

    await updateRecord("orders", order.id, { status: nextStatus });
    setOrders((all) => all.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o)));
  };
  const verifyPin = async () => {
    if (!pinModal) return;
    const { order, pin } = pinModal;

    if (pin !== order.deliveryPin) {
      showToastLocal("Invalid PIN. Please check with the customer.", "error");
      return;
    }

    await updateRecord("orders", order.id, { status: "Completed" });
    setOrders((all) => all.map((o) => (o.id === order.id ? { ...o, status: "Completed" } : o)));
    setPinModal(null);
  };
  const uploadImage = async (file: File): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      return productImages[0];
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", uploadPreset);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      setUploadingImage(false);
      return data.secure_url || productImages[0];
    } catch (error) {
      console.error("Error uploading image:", error);
      setUploadingImage(false);
      return productImages[0];
    }
  };

  const addProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isVerified) {
      setModal(null);
      setPage("verification");
      notify("Complete seller verification before publishing products");
      return;
    }
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const imageFile = data.get("image") as File | null;

    let imageUrl = productImages[0];
    if (imageFile && imageFile.size > 0) {
      imageUrl = await uploadImage(imageFile);
    }

    const product: Product = {
      id: crypto.randomUUID(),
      name: sanitizeInput(String(data.get("name"))),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      category: String(data.get("category")),
      sellerId: sellerName,
      image: imageUrl,
    };

    try {
      const result = await createRecord("products", product);
      setProducts((p) => [{ ...product, id: result?.id ?? product.id }, ...p]);
      setModal(null);
      setLoading(false);
      notify("Product added successfully");
    } catch (error) {
      console.error("Error adding product:", error);
      setLoading(false);
      notify("Failed to add product");
    }
  };

  const editProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProduct) return;
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const imageFile = data.get("image") as File | null;

    let imageUrl = editingProduct.image;
    if (imageFile && imageFile.size > 0) {
      imageUrl = await uploadImage(imageFile);
    }

    const updatedProduct: Partial<Product> = {
      name: sanitizeInput(String(data.get("name"))),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      category: String(data.get("category")),
      image: imageUrl,
    };

    try {
      await updateRecord("products", editingProduct.id, updatedProduct);
      setProducts((p) =>
        p.map((prod) => (prod.id === editingProduct.id ? { ...prod, ...updatedProduct } : prod)),
      );
      setModal(null);
      setEditingProduct(null);
      setLoading(false);
      notify("Product updated successfully");
    } catch (error) {
      console.error("Error updating product:", error);
      setLoading(false);
      notify("Failed to update product");
    }
  };
  const addPromotion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const placement = String(data.get("placement")) as Promotion["placement"];
    const duration = String(data.get("duration")) as Promotion["duration"];
    const isOrganic = placement === "Promo deal" || placement === "Flash sale";
    const fee = isOrganic ? 0 : adPrices[placement || ""]?.[duration || ""] || 0;
    const promo: Promotion = {
      id: crypto.randomUUID(),
      code: sanitizeInput(String(data.get("code"))).toUpperCase(),
      title: sanitizeInput(String(data.get("title"))),
      vendor: sellerName,
      fee,
      paid: isOrganic,
      status: "Pending",
      placement,
      duration,
    };
    try {
      const result = await createRecord("promotions", promo);
      setPromotions((p) => [{ ...promo, id: result?.id ?? promo.id }, ...p]);
      setModal(null);
      setLoading(false);
      notify("Promotion submitted for approval");
    } catch (error) {
      console.error("Error creating promotion:", error);
      setLoading(false);
      notify("Failed to create promotion");
    }
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };
  const [toast, setToast] = useState("");
  const payForPromotion = async (promo: Promotion) => {
    if (balance < promo.fee) {
      showToastLocal("Insufficient balance to pay for this promotion.", "error");
      return;
    }
    setBalance((b) => b - promo.fee);
    await updateRecord("promotions", promo.id, { paid: true });
    setPromotions((p) => p.map((pr) => (pr.id === promo.id ? { ...pr, paid: true } : pr)));
  };
  const submitVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const photoFile = data.get("photo") as File;
    const uploadedPhoto =
      photoFile?.size > 0
        ? await uploadMedia(photoFile, `seller-verifications/${user?.uid || "demo"}`)
        : null;
    const submission: Vendor = {
      id: verification?.id || crypto.randomUUID(),
      name: sanitizeInput(String(data.get("brandName"))),
      campus: sanitizeInput(String(data.get("campus"))),
      products: sellerProducts.length,
      rating: verification?.rating || 0,
      status: "Pending",
      socialHandle: sanitizeInput(String(data.get("socialHandle"))),
      photo:
        uploadedPhoto ||
        (photoFile?.size > 0 ? URL.createObjectURL(photoFile) : verification?.photo) ||
        "Business photo submitted",
      ownerUid: user?.uid || "demo-seller",
      rejectionReason: "",
    };
    try {
      if (verification) {
        await updateRecord("vendors", verification.id, submission);
        setVendors((items) =>
          items.map((item) => (item.id === verification.id ? submission : item)),
        );
      } else {
        const result = await createRecord("vendors", submission);
        setVendors((items) => [{ ...submission, id: result?.id || submission.id }, ...items]);
      }
      if (user?.uid) await updateUserData(user.uid, { verificationStatus: "pending" });
      notify("Verification sent to the admin review queue");
      setPage("dashboard");
    } finally {
      setLoading(false);
    }
  };
  const replyToBuyer = async (message: Message, content: string) => {
    const reply: Message = {
      id: crypto.randomUUID(),
      from: sellerName,
      to: message.from === sellerName ? message.to : message.from,
      orderId: message.orderId,
      content: sanitizeInput(content),
      read: false,
    };
    await createRecord("messages", reply);
    setMessages((items) => [...items, reply]);
    notify("Reply sent to buyer");
  };
  return (
    <>
      <div className="mobile-shell seller-shell">
        <Header
          title={sellerName}
          subtitle={isVerified ? "Verified Seller Centre" : "Seller Centre"}
          onLogout={onLogout}
          onProfile={() => setPage("profile")}
          onNotifications={() =>
            showToastLocal(
              isVerified
                ? "Verification approved. Your store can publish products."
                : verification?.status === "Rejected"
                  ? `Verification rejected: ${verification.rejectionReason}. Open Verification to resubmit.`
                  : verification?.status === "Pending"
                    ? "Your verification is still under admin review."
                    : "Complete seller verification to start publishing.",
              "info",
            )
          }
        />
        <main className="mobile-content">
        {page === "dashboard" && (
          <>
            <button
              className={`verification-strip ${isVerified ? "approved" : ""}`}
              onClick={() => setPage("verification")}
            >
              <ShieldCheck size={22} />
              <span>
                <strong>
                  {isVerified
                    ? "Your business is verified"
                    : verification?.status === "Pending"
                      ? "Verification is under review"
                      : verification?.status === "Rejected"
                        ? "Verification needs attention"
                        : "Verify your seller business"}
                </strong>
                <small>
                  {verification?.rejectionReason ||
                    (isVerified
                      ? "Customers can trust and shop your verified storefront."
                      : "Verification is required before your first product goes live.")}
                </small>
              </span>
              <ChevronRight size={18} />
            </button>
            <div className="balance-card">
              <div>
                <small>Available balance</small>
                <h2>{money(balance)}</h2>
                <p>{money(74500)} pending escrow</p>
              </div>
              <button onClick={() => setPage("wallet")}>Withdraw</button>
            </div>
            <div className="metric-grid">
              <Metric label="Today's sales" value={money(142500)} detail="+18.4%" />
              <Metric
                label="Active orders"
                value={String(sellerOrders.filter((o) => o.status !== "Completed").length)}
                detail="Tap to manage"
              />
              <Metric
                label="Products"
                value={String(sellerProducts.length)}
                detail="Manage inventory"
              />
              <Metric
                label="Low stock"
                value={String(sellerProducts.filter((p) => p.stock < 5).length)}
                detail="Needs attention"
                style={{
                  color:
                    sellerProducts.filter((p) => p.stock < 5).length > 0
                      ? "var(--danger)"
                      : "inherit",
                }}
              />
            </div>
            <SectionTitle
              title="Recent orders"
              action="View all"
              onAction={() => setPage("orders")}
            />
            <OrderList
              orders={sellerOrders.slice(0, 3)}
              advance={advance}
              onViewDetails={setOrderDetailModal}
            />
            <SectionTitle
              title="Promotions"
              action="Open growth studio"
              onAction={() => setPage("growth")}
            />
            <div className="stack">
              {promotions
                .filter((p) => p.vendor === sellerName)
                .map((p) => (
                  <div className="promo-row" key={p.id}>
                    <Tag />
                    <div>
                      <code>{p.code}</code>
                      <p>{p.title}</p>
                      <small>
                        {p.status === "Approved" && !p.paid
                          ? `Pay ${money(p.fee)} to activate`
                          : p.status === "Approved" && p.paid
                            ? "Active"
                            : p.status}
                      </small>
                    </div>
                    <div>
                      <Badge status={p.status} />
                      {p.status === "Approved" && !p.paid && (
                        <button className="button primary small" onClick={() => payForPromotion(p)}>
                          Pay {money(p.fee)}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
        {page === "orders" && (
          <>
            <SectionTitle title="Manage orders" subtitle="Move orders through fulfilment" />
            <OrderList
              orders={sellerOrders}
              advance={advance}
              onViewDetails={setOrderDetailModal}
            />
          </>
        )}
        {page === "products" && (
          <>
            <SectionTitle
              title="Your products"
              subtitle={`${sellerProducts.length} active listings`}
              action="Add product"
              onAction={() => (isVerified ? setModal("product") : setPage("verification"))}
            />
            <div className="stack">
              {sellerProducts.map((p) => (
                <div className="inventory-row" key={p.id}>
                  <img src={p.image} />
                  <div>
                    <strong>{p.name}</strong>
                    <small style={{ color: p.stock < 5 ? "var(--danger)" : "var(--muted)" }}>
                      {p.stock} units in stock {p.stock < 5 && "(Low stock!)"}
                    </small>
                    <b>{money(p.price)}</b>
                  </div>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <button
                      onClick={() => {
                        setEditingProduct(p);
                        setModal("edit");
                      }}
                      style={{ background: "var(--soft)" }}
                    >
                      <Settings size={17} />
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm("Delete this product?")) {
                          await deleteRecord("products", p.id);
                          setProducts((x) => x.filter((i) => i.id !== p.id));
                          notify("Product deleted");
                        }
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {page === "analytics" && (
          <>
            <SectionTitle title="Analytics" subtitle="Sales trends and performance" />
            <div className="balance-card" style={{ marginBottom: "12px" }}>
              <div>
                <small>Total revenue (30 days)</small>
                <h2>{money(486200)}</h2>
                <p>+18.4% from last month</p>
              </div>
            </div>
            <div className="stack">
              <div className="panel" style={{ padding: "16px" }}>
                <h3 style={{ fontSize: "14px", marginBottom: "12px" }}>Sales by category</h3>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {[
                    { label: "Electronics", value: 45, color: "#3b82f6" },
                    { label: "Fashion", value: 30, color: "#10b981" },
                    { label: "Study", value: 25, color: "#f59e0b" },
                  ].map((cat) => (
                    <div key={cat.label} style={{ flex: 1, minWidth: "80px" }}>
                      <div
                        style={{
                          height: "80px",
                          background: cat.color,
                          borderRadius: "8px",
                          marginBottom: "4px",
                        }}
                      />
                      <small>{cat.label}</small>
                      <b>{cat.value}%</b>
                    </div>
                  ))}
                </div>
              </div>
              <div className="panel" style={{ padding: "16px" }}>
                <h3 style={{ fontSize: "14px", marginBottom: "12px" }}>Top products</h3>
                {sellerProducts.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--line)",
                    }}
                  >
                    <span>{p.name}</span>
                    <b>{money(p.price * Math.floor(Math.random() * 20 + 5))}</b>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {page === "growth" && (
          <>
            <SectionTitle
              title="Growth studio"
              subtitle="Run free offers or buy premium visibility when you need it"
              action="New campaign"
              onAction={() => setModal("promotion")}
            />
            <div className="campaign-hero">
              <span>
                <Megaphone size={17} /> Seller ads
              </span>
              <h2>Put your brand where campus shoppers look first.</h2>
              <p>Choose one placement and a duration. Pricing is transparent before you submit.</p>
              <button onClick={() => setModal("promotion")}>Build a campaign</button>
            </div>
            <div className="placement-grid">
              {[
                ["Promo deals", "Free", "Create a code or product offer for your store."],
                ["Flash sales", "Free", "Run a time-limited deal without a listing fee."],
                ["24 hours", "₦5,000", "Display banner for 24 hours."],
                ["3 days", "₦10,000", "Display banner for 3 days."],
                ["7 days", "₦20,000", "Display banner for 7 days."],
              ].map(([title, price, copy]) => (
                <article className="placement-card" key={title}>
                  <div>
                    <Megaphone size={18} />
                  </div>
                  <strong>{title}</strong>
                  <b>{price}</b>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
            <SectionTitle title="Your campaigns" subtitle="Approval, payment and live status" />
            <div className="stack">
              {promotions
                .filter((promotion) => promotion.vendor === sellerName)
                .map((promotion) => (
                  <div className="promo-row" key={promotion.id}>
                    <Tag />
                    <div>
                      <code>{promotion.code}</code>
                      <p>{promotion.title}</p>
                      <small>
                        {promotion.placement} · {promotion.duration} ·{" "}
                        {promotion.fee ? money(promotion.fee) : "No charge"}
                      </small>
                    </div>
                    <div>
                      <Badge status={promotion.paid ? promotion.status : "Payment due"} />
                      {promotion.status === "Approved" && !promotion.paid && (
                        <button
                          className="button primary small"
                          onClick={() => payForPromotion(promotion)}
                        >
                          Pay {money(promotion.fee)}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
        {page === "messages" && (
          <>
            <SectionTitle
              title="Buyer messages"
              subtitle="Keep every order conversation in one place"
            />
            {sellerMessages.length === 0 ? (
              <Empty
                icon={<MessageSquare />}
                title="No buyer messages yet"
                action="View orders"
                onAction={() => setPage("orders")}
              />
            ) : (
              <div className="stack">
                {sellerMessages.map((message) => (
                  <article className="message-card" key={message.id}>
                    <div>
                      <span>{message.from === sellerName ? "You" : "Buyer"}</span>
                      {message.orderId && <code>#{message.orderId}</code>}
                    </div>
                    <p>{message.content}</p>
                    {message.from !== sellerName && (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          const form = event.currentTarget;
                          const value = new FormData(form).get("reply")?.toString() || "";
                          if (!value.trim()) return;
                          replyToBuyer(message, value);
                          form.reset();
                        }}
                      >
                        <input name="reply" required placeholder="Reply to buyer…" />
                        <button aria-label="Send reply">
                          <Send size={17} />
                        </button>
                      </form>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
        {page === "verification" && (
          <>
            <SectionTitle
              title="Seller verification"
              subtitle="Build trust and unlock product publishing"
            />
            {isVerified ? (
              <div className="verification-success">
                <ShieldCheck size={34} />
                <h2>Business verified</h2>
                <p>
                  {verification?.name} is approved. Your verified badge is visible to buyers and you
                  can publish products.
                </p>
                <button className="button primary" onClick={() => setPage("products")}>
                  Manage products
                </button>
              </div>
            ) : verification?.status === "Pending" ? (
              <div className="verification-success pending">
                <Loader2 size={34} />
                <h2>Review in progress</h2>
                <p>
                  The admin team has your brand, social handle and business photo. You will see the
                  decision here and in notifications.
                </p>
                <button className="button ghost" onClick={() => setPage("dashboard")}>
                  Back to overview
                </button>
              </div>
            ) : (
              <form className="panel verification-form" onSubmit={submitVerification}>
                {verification?.status === "Rejected" && (
                  <div className="rejection-note">
                    <strong>Changes requested</strong>
                    <p>{verification.rejectionReason}</p>
                  </div>
                )}
                <label>
                  Brand name
                  <input
                    name="brandName"
                    required
                    defaultValue={verification?.name || sellerName}
                    placeholder="Your trading name"
                  />
                </label>
                <label>
                  TikTok or Instagram business handle
                  <input
                    name="socialHandle"
                    required
                    defaultValue={verification?.socialHandle}
                    placeholder="@yourbrand"
                  />
                </label>
                <label>
                  Campus / service area
                  <input
                    name="campus"
                    required
                    defaultValue={verification?.campus}
                    placeholder="University of Lagos"
                  />
                </label>
                <label>
                  Business or product photo
                  <input
                    name="photo"
                    type="file"
                    accept="image/*"
                    required={!verification?.photo}
                  />
                  <small>A clear storefront, workspace or product display works best.</small>
                </label>
                <button className="button primary full" disabled={loading}>
                  {loading ? <Loader2 className="spin" size={18} /> : "Submit for verification"}
                </button>
              </form>
            )}
          </>
        )}
        {page === "wallet" && (
          <>
            <SectionTitle title="Seller wallet" subtitle="Payouts and transaction history" />
            <div className="balance-card">
              <div>
                <small>Withdrawable balance</small>
                <h2>{money(balance)}</h2>
                <p>Connect your bank account to withdraw</p>
              </div>
            </div>
            {balance > 0 && (
              <div className="summary">
                <p>
                  <span>Gross amount</span>
                  <b>{money(balance)}</b>
                </p>
                <p>
                  <span>Platform commission (6.5%)</span>
                  <b>−{money(balance * 0.065)}</b>
                </p>
                <p className="grand">
                  <span>Net payout</span>
                  <b>{money(balance * 0.935)}</b>
                </p>
              </div>
            )}
            <button
              className="button primary full"
              disabled={!balance}
              onClick={async () => {
                const commission = balance * 0.065;
                const netPayout = balance * 0.935;
                await createRecord("walletTransactions", {
                  vendor: sellerName,
                  grossAmount: balance,
                  commission,
                  netAmount: netPayout,
                  type: "withdrawal",
                });
                setBalance(0);
              }}
            >
              Withdraw {balance > 0 ? money(balance * 0.935) : "full balance"}
            </button>
            <div className="stack transactions">
              {balance === 0 && (
                <p style={{ textAlign: "center", color: "var(--muted)", padding: "20px" }}>
                  No transactions yet
                </p>
              )}
            </div>
          </>
        )}
        {page === "profile" && (
          <>
            <button className="button ghost" onClick={() => setPage("dashboard")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Profile Settings" subtitle="Edit your account information" />
            <div className="profile-card">
              <div className="avatar">
                {(user?.email?.split("@")[0] || "SL").slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                {editingSellerName ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input
                      type="text"
                      value={editingSellerNameValue}
                      onChange={(e) => setEditingSellerNameValue(e.target.value)}
                      onBlur={async () => {
                        if (user?.uid && editingSellerNameValue) {
                          await updateUserData(user.uid, { sellerName: editingSellerNameValue });
                        }
                        setEditingSellerName(false);
                      }}
                      onKeyDown={async (e) => {
                        if (e.key === "Enter" && user?.uid && editingSellerNameValue) {
                          await updateUserData(user.uid, { sellerName: editingSellerNameValue });
                          setEditingSellerName(false);
                        }
                      }}
                      autoFocus
                      style={{ padding: "4px 8px", fontSize: "17px", fontWeight: 700, borderRadius: "6px", border: "1px solid var(--line)" }}
                    />
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3>{sellerName}</h3>
                    <button
                      onClick={() => {
                        setEditingSellerNameValue(sellerName);
                        setEditingSellerName(true);
                      }}
                      style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--muted)" }}
                    >
                      <Pen size={14} />
                    </button>
                  </div>
                )}
                <p>{user?.email || "seller@smp.ng"}</p>
              </div>
            </div>
            <div className={`verification-strip ${verification?.status === "Verified" ? "approved" : verification?.status === "Rejected" ? "" : ""}`}>
              <ShieldCheck size={22} />
              <span>
                <strong>
                  {verification?.status === "Verified"
                    ? "Account Verified"
                    : verification?.status === "Pending"
                      ? "Verification Pending"
                      : verification?.status === "Rejected"
                        ? "Verification Rejected"
                        : "Not Verified"}
                </strong>
                <small>
                  {verification?.rejectionReason ||
                    (verification?.status === "Verified"
                      ? "Your account is verified and trusted by customers."
                      : verification?.status === "Pending"
                        ? "Your verification is under admin review."
                        : verification?.status === "Rejected"
                          ? "Please resubmit with correct information."
                          : "Verify your account to start selling.")}
                </small>
              </span>
            </div>
            {verification?.status !== "Verified" && (
              <button
                className="button primary full"
                style={{ marginTop: "12px", background: "var(--ink)" }}
                onClick={() => setVerifyModal(true)}
              >
                <ShieldCheck size={16} style={{ marginRight: "8px" }} />
                Verify Account
              </button>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (user?.uid) {
                  await updateUserData(user.uid, {
                    displayName: profileName || userData?.displayName,
                    sellerName: profileBrand || userData?.sellerName,
                  });
                  notify("Profile updated successfully");
                }
              }}
            >
              <label>
                Display Name
                <input
                  type="text"
                  value={profileName || userData?.displayName || ""}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Your name"
                />
              </label>
              <label>
                Brand/Store Name
                <input
                  type="text"
                  value={profileBrand || userData?.sellerName || ""}
                  onChange={(e) => setProfileBrand(e.target.value)}
                  placeholder="Your brand name"
                />
              </label>
              <label>
                Bank Name
                <input
                  type="text"
                  value={profileBank}
                  onChange={(e) => setProfileBank(e.target.value)}
                  placeholder="e.g., Access Bank"
                />
              </label>
              <label>
                Account Number
                <input
                  type="text"
                  value={profileAccount}
                  onChange={(e) => setProfileAccount(e.target.value)}
                  placeholder="10-digit account number"
                  maxLength={10}
                />
              </label>
              <button className="button primary full" type="submit">
                Save Changes
              </button>
            </form>
            <div style={{ marginTop: "16px", borderTop: "1px solid var(--border)", paddingTop: "16px" }}>
              <button className="button ghost full" onClick={() => setPage("settings")}>
                <Settings size={16} style={{ marginRight: "8px" }} />
                Open Settings
              </button>
              <button
                className="button ghost full"
                style={{ color: "var(--danger)", marginTop: "8px" }}
                onClick={onLogout}
              >
                <LogOut size={16} style={{ marginRight: "8px" }} />
                Sign Out
              </button>
            </div>
          </>
        )}
        {page === "settings" && (
          <>
            <button className="button ghost" onClick={() => setPage("dashboard")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Settings" subtitle="Account and app information" />
            <div className="panel" style={{ padding: "16px" }}>
              <div className="stack">
                <button className="menu-row" onClick={() => setPage("seller-about")}>
                  <Info size={18} />
                  <span>About</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("seller-terms")}>
                  <FileText size={18} />
                  <span>Terms of Service</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("seller-privacy")}>
                  <Shield size={18} />
                  <span>Privacy Policy</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("seller-contact")}>
                  <Mail size={18} />
                  <span>Contact Us</span>
                  <ChevronRight size={16} />
                </button>
                <button className="menu-row" onClick={() => setPage("seller-refund")}>
                  <RefreshCw size={18} />
                  <span>Refund Policy</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
        {page === "seller-about" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="About" subtitle="About SMp Marketplace" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>SMp is a student marketplace built for campus commerce. Connect with verified sellers, buy essentials, and grow your own business.</p>
            </div>
          </>
        )}
        {page === "seller-terms" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Terms of Service" subtitle="Our terms and conditions" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>By using SMp, you agree to our terms of service. Be respectful, follow campus rules, and conduct honest transactions.</p>
            </div>
          </>
        )}
        {page === "seller-privacy" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Privacy Policy" subtitle="How we protect your data" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Your privacy matters. We only collect necessary data for transactions and never share it without consent.</p>
            </div>
          </>
        )}
        {page === "seller-contact" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Contact Us" subtitle="Get in touch" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Email us at support@smp.ng for help with orders, accounts, or any issues.</p>
            </div>
          </>
        )}
        {page === "seller-refund" && (
          <>
            <button className="button ghost" onClick={() => setPage("settings")} style={{ marginBottom: "16px" }}>
              <ArrowLeft size={18} style={{ marginRight: "8px" }} />
              Back
            </button>
            <SectionTitle title="Refund Policy" subtitle="Our refund guidelines" />
            <div className="panel" style={{ padding: "16px" }}>
              <p>Refunds are available for eligible orders within 7 days of delivery. Contact support to start a refund request.</p>
            </div>
          </>
        )}
      </main>
      <nav className="bottom-nav">
        {[
          ["dashboard", "Overview", LayoutDashboard],
          ["orders", "Orders", ClipboardList],
          ["products", "Products", Package],
          ["growth", "Promote", Megaphone],
          ["messages", "Messages", MessageSquare],
          ["wallet", "Wallet", Wallet],
        ].map(([key, label, Icon]) => (
          <button
            key={key as string}
            className={page === key ? "active" : ""}
            onClick={() => setPage(key as typeof page)}
          >
            <Icon size={20} />
            <small>{label as string}</small>
          </button>
        ))}
      </nav>
      {modal && (
        <div className="modal-backdrop">
          <form
            className="modal"
            onSubmit={
              modal === "product" ? addProduct : modal === "edit" ? editProduct : addPromotion
            }
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => {
                setModal(null);
                setEditingProduct(null);
              }}
            >
              <X />
            </button>
            <p className="eyebrow">
              {modal === "product" ? "Inventory" : modal === "edit" ? "Edit product" : "Campaign"}
            </p>
            <h2>
              {modal === "product"
                ? "Add a new product"
                : modal === "edit"
                  ? "Edit product"
                  : "Create promotion"}
            </h2>
            {modal === "product" || modal === "edit" ? (
              <>
                <label>
                  Product name
                  <input name="name" required defaultValue={editingProduct?.name} />
                </label>
                <div className="form-grid">
                  <label>
                    Price (₦)
                    <input
                      name="price"
                      type="number"
                      min="1"
                      required
                      defaultValue={editingProduct?.price}
                    />
                  </label>
                  <label>
                    Stock
                    <input
                      name="stock"
                      type="number"
                      min="0"
                      required
                      defaultValue={editingProduct?.stock}
                    />
                  </label>
                </div>
                <label>
                  Category
                  <select name="category" defaultValue={editingProduct?.category}>
                    <option>Electronics</option>
                    <option>Fashion</option>
                    <option>Study</option>
                  </select>
                </label>
                <label>
                  Product image
                  <input name="image" type="file" accept="image/*" disabled={uploadingImage} />
                  {uploadingImage && <small>Uploading image...</small>}
                </label>
              </>
            ) : (
              <>
                <label>
                  Promotion code
                  <input name="code" required placeholder="STUDY15" />
                </label>
                <label>
                  Offer description
                  <input name="title" required placeholder="15% off study accessories" />
                </label>
                <label>
                  Campaign type
                  <select name="placement" required defaultValue="Promo deal">
                    <option>Promo deal</option>
                    <option>Flash sale</option>
                    <option>Native banner</option>
                    <option>Display banner</option>
                    <option>Native + display</option>
                  </select>
                </label>
                <label>
                  Duration
                  <select name="duration" required defaultValue="3 days">
                    <option>24 hours</option>
                    <option>3 days</option>
                    <option>7 days</option>
                    <option>1 month</option>
                  </select>
                </label>
                <div className="pricing-note">
                  Promo deals and flash sales are free. Paid ad pricing starts at ₦3,500 and is
                  calculated from your placement and duration.
                </div>
              </>
            )}
            <button className="button primary full" disabled={loading}>
              {loading ? (
                <Loader2 size={18} className="spin" />
              ) : modal === "product" ? (
                "Publish product"
              ) : modal === "edit" ? (
                "Update product"
              ) : (
                "Submit for approval"
              )}
            </button>
          </form>
        </div>
      )}
      {orderDetailModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setOrderDetailModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Order details</p>
            <h2>#{orderDetailModal.id}</h2>
            <div className="stack" style={{ marginTop: "16px" }}>
              <p>
                <strong>Customer:</strong> {orderDetailModal.customer}
              </p>
              <p>
                <strong>Items:</strong> {orderDetailModal.item}
              </p>
              <p>
                <strong>Total:</strong> {money(orderDetailModal.total)}
              </p>
              <p>
                <strong>Status:</strong> <Badge status={orderDetailModal.status} />
              </p>
              <p className="muted">The buyer keeps the delivery PIN private until handoff.</p>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
      {pinModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setPinModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Delivery verification</p>
            <h2>Enter delivery PIN</h2>
            <p className="muted">Ask the customer for their 4-digit PIN to complete this order.</p>
            <label>
              Delivery PIN
              <input
                type="text"
                maxLength={4}
                value={pinModal.pin}
                onChange={(e) => setPinModal({ ...pinModal, pin: e.target.value })}
                placeholder="0000"
                autoFocus
              />
            </label>
            <button className="button primary full" onClick={verifyPin}>
              Verify and complete order
            </button>
          </div>
        </div>
      )}
      {verifyModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setVerifyModal(false)}>
              <X />
            </button>
            <p className="eyebrow">Verify Your Account</p>
            <h2>Seller verification</h2>
            <p className="muted">Submit your business details to become a verified seller.</p>
            <form onSubmit={submitVerification}>
              <label>
                Brand/Store Name
                <input
                  type="text"
                  name="brandName"
                  required
                  defaultValue={verification?.name || sellerName}
                  placeholder="Your brand name"
                />
              </label>
              <label>
                Social Handle (Instagram or TikTok)
                <input
                  type="text"
                  name="socialHandle"
                  required
                  defaultValue={verification?.socialHandle || ""}
                  placeholder="@yourhandle"
                />
              </label>
              <label>
                Campus
                <input
                  type="text"
                  name="campus"
                  required
                  defaultValue={verification?.campus || ""}
                  placeholder="Your campus"
                />
              </label>
              <label>
                Selfie Photo
                <input
                  type="file"
                  name="photo"
                  accept="image/*"
                  required
                  onChange={(e) => setVerifySelfie(e.target.files?.[0] || null)}
                />
              </label>
              <button className="button primary full" type="submit" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : "Submit for verification"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
    {toasts.length > 0 && (
      <div className="toast-container">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    )}
  </>
  );
}

function Metric({
  label,
  value,
  detail,
  style,
}: {
  label: string;
  value: string;
  detail: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className="metric" style={style}>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{detail}</span>
    </div>
  );
}
function OrderList({
  orders,
  advance,
  onViewDetails,
}: {
  orders: Order[];
  advance: (order: Order) => void;
  onViewDetails?: (order: Order) => void;
}) {
  return (
    <div className="stack">
      {orders.map((o) => (
        <article className="seller-order" key={o.id}>
          <div>
            <code>#{o.id}</code>
            <h4>{o.customer}</h4>
            <p>{o.item}</p>
          </div>
          <div>
            <b>{money(o.total)}</b>
            <Badge status={o.status} />
            <div style={{ display: "flex", gap: "4px", marginTop: "5px" }}>
              {onViewDetails && (
                <button className="ghost" onClick={() => onViewDetails(o)}>
                  Details
                </button>
              )}
              {o.status !== "Completed" && o.status !== "Cancelled" && (
                <button onClick={() => advance(o)}>
                  {o.status === "Incoming"
                    ? "Accept"
                    : o.status === "Accepted"
                      ? "Send"
                      : "Complete"}
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function AdminApp({
  vendors,
  setVendors,
  orders,
  refunds,
  setRefunds,
  promotions,
  setPromotions,
  onLogout,
  showToast,
  userData,
}: {
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
  orders: Order[];
  refunds: Refund[];
  setRefunds: React.Dispatch<React.SetStateAction<Refund[]>>;
  promotions: Promotion[];
  setPromotions: React.Dispatch<React.SetStateAction<Promotion[]>>;
  onLogout: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  userData: UserData | null;
}) {
  const [page, setPage] = useState<
    "dashboard" | "vendors" | "orders" | "refunds" | "promotions" | "analytics" | "profile" | "categories"
  >("dashboard");
  const [menu, setMenu] = useState(false);
  const [adminName, setAdminName] = useState(userData?.displayName || "");
  const [adminEmail, setAdminEmail] = useState(userData?.email || "");
  const [editingAdminName, setEditingAdminName] = useState(false);
  const [editingAdminNameValue, setEditingAdminNameValue] = useState("");
  const [orderDetailModal, setOrderDetailModal] = useState<Order | null>(null);
  const [categories, setCategories] = useState<string[]>(["Electronics", "Fashion", "Study", "Food", "Sports"]);
  const [newCategory, setNewCategory] = useState("");
  const updateVendor = async (id: string, status: Vendor["status"], reason = "") => {
    try {
      const vendor = vendors.find((item) => item.id === id);
      if (!vendor) return;
      
      await updateRecord("vendors", id, { status, rejectionReason: reason });
      
      if (vendor?.ownerUid) {
        await updateUserData(vendor.ownerUid, {
          verificationStatus:
            status === "Verified" ? "approved" : status === "Rejected" ? "rejected" : "pending",
          rejectionReason: reason,
          ...(status === "Verified" ? { sellerName: vendor.name } : {}),
        });
        await createRecord("notifications", {
          userId: vendor.ownerUid,
          title: status === "Verified" ? "Seller verification approved" : "Verification update",
          message:
            status === "Verified"
              ? "Your storefront is verified. You can now publish products."
              : reason || `Your verification status changed to ${status}.`,
          read: false,
        });
      }
      setVendors((all) =>
        all.map((item) => (item.id === id ? { ...item, status, rejectionReason: reason } : item)),
      );
    } catch (error) {
      console.error("Error updating vendor:", error);
    }
  };

  const addCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories([...categories, newCategory.trim()]);
      setNewCategory("");
    }
  };

  const removeCategory = (category: string) => {
    setCategories(categories.filter((c) => c !== category));
  };
  const rejectVendor = (vendor: Vendor) => {
    const reason = window.prompt(
      `Why is ${vendor.name}'s verification being rejected? This will be shown to the seller.`,
      "Please upload a clearer business photo and confirm your social handle.",
    );
    if (reason?.trim()) updateVendor(vendor.id, "Rejected", sanitizeInput(reason));
  };
  const updateRefund = async (id: string, status: Refund["status"]) => {
    await updateRecord("refunds", id, { status });
    setRefunds((all) => all.map((r) => (r.id === id ? { ...r, status } : r)));
  };
  const approvePromo = async (id: string) => {
    const promo = promotions.find((p) => p.id === id);
    await updateRecord("promotions", id, { status: "Approved" });
    setPromotions((all) => all.map((p) => (p.id === id ? { ...p, status: "Approved" } : p)));
    
    // Find the vendor associated with this promotion
    const vendor = vendors.find((v) => v.name === promo?.vendor);
    if (vendor?.ownerUid) {
      await createRecord("notifications", {
        userId: vendor.ownerUid,
        title: "Promotion approved - Payment required",
        message: `Your promotion "${promo?.title}" has been approved. Please pay ${money(promo?.fee || 0)} to make it live.`,
        read: false,
      });
    }
  };
  const labels = {
    dashboard: ["Dashboard", "Real-time marketplace health across partner campuses."],
    vendors: ["Vendors", "Review applications and manage merchant quality."],
    orders: ["Orders", "Monitor fulfilment and marketplace transactions."],
    refunds: ["Refund queue", "Resolve eligible customer refund requests."],
    promotions: ["Campaigns", "Review free promotions and paid advertising placements."],
    analytics: ["Analytics", "Marketplace performance and trends."],
    categories: ["Categories", "Manage product categories for the marketplace."],
    profile: ["Profile", "Edit your admin account settings."],
  };
  return (
    <div className="admin-shell">
      <aside className={menu ? "open" : ""}>
        <div>
          <div className="brand">
            <span>SM</span>
            <div>
              <strong>SMp Console</strong>
              <small>Marketplace Ops</small>
            </div>
          </div>
          <nav>
            {[
              ["dashboard", "Dashboard", LayoutDashboard],
              ["vendors", "Vendors", Store],
              ["orders", "Orders", ClipboardList],
              ["refunds", "Refund queue", ArrowLeft],
              ["promotions", "Promotions", BadgePercent],
              ["categories", "Categories", Tag],
              ["analytics", "Analytics", BookOpen],
            ].map(([key, label, Icon]) => (
              <button
                key={key as string}
                className={page === key ? "active" : ""}
                onClick={() => {
                  setPage(key as typeof page);
                  setMenu(false);
                }}
              >
                <Icon size={19} />
                {label as string}
                {key === "refunds" && <i>{refunds.filter((r) => r.status === "Pending").length}</i>}
              </button>
            ))}
          </nav>
        </div>
        <button className="admin-user" onClick={() => setPage("profile")}>
          <div>OA</div>
          <span>
            <strong>Ops Admin</strong>
            <small>ops@smp.ng</small>
          </span>
        </button>
      </aside>
      <section className="admin-main">
        <Header
          title={labels[page][0]}
          subtitle={labels[page][1]}
          onLogout={onLogout}
          onNotifications={() =>
            showToast(
              `${vendors.filter((vendor) => vendor.status === "Pending").length} seller verifications and ${refunds.filter((refund) => refund.status === "Pending").length} refunds need review.`,
              "info",
            )
          }
          mobileMenu={() => setMenu(!menu)}
        />
        <main className="admin-content">
          {page === "dashboard" && (
            <>
              <div className="admin-metrics">
                <Metric
                  label="Gross merchandise value"
                  value={money(12480000)}
                  detail="+12.8% this month"
                />
                <Metric
                  label="Live vendors"
                  value={String(vendors.filter((v) => v.status === "Verified").length)}
                  detail={`${vendors.filter((v) => v.status === "Pending").length} pending review`}
                />
                <Metric
                  label="Orders today"
                  value={String(orders.length)}
                  detail="96.4% fulfilment"
                />
                <Metric
                  label="Platform revenue"
                  value={money(12480000 * 0.065)}
                  detail="6.5% seller commission"
                />
              </div>
              <div className="admin-grid">
                <section className="panel">
                  <SectionTitle
                    title="Vendor applications"
                    action="Review all"
                    onAction={() => setPage("vendors")}
                  />
                  {vendors
                    .filter((v) => v.status === "Pending")
                    .map((v) => (
                      <div className="review-row" key={v.id}>
                        <div>
                          <strong>{v.name}</strong>
                          <small>
                            {v.campus} · {v.products} listings
                          </small>
                        </div>
                        <div className="actions">
                          <button onClick={() => updateVendor(v.id, "Verified")}>Approve</button>
                          <button className="ghost" onClick={() => rejectVendor(v)}>
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                </section>
                <section className="panel">
                  <SectionTitle
                    title="Refund queue"
                    action="Open queue"
                    onAction={() => setPage("refunds")}
                  />
                  {refunds
                    .filter((r) => r.status === "Pending")
                    .map((r) => (
                      <div className="review-row" key={r.id}>
                        <div>
                          <strong>{r.customer}</strong>
                          <small>
                            #{r.orderId} · {r.reason}
                          </small>
                        </div>
                        <b>{money(r.amount)}</b>
                      </div>
                    ))}
                </section>
              </div>
            </>
          )}
          {page === "vendors" && (
            <DataTable headers={["Vendor", "Social", "Campus", "Products", "Status", "Actions"]}>
              {vendors.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="verification-vendor">
                      <img
                        src={v.photo?.startsWith("http") ? v.photo : productImages[1]}
                        alt={`${v.name} verification`}
                      />
                      <strong>{v.name}</strong>
                    </div>
                  </td>
                  <td>{v.socialHandle || "—"}</td>
                  <td>{v.campus}</td>
                  <td>{v.products}</td>
                  <td>
                    <Badge status={v.status} />
                  </td>
                  <td className="actions">
                    {v.status === "Pending" && (
                      <>
                        <button onClick={() => updateVendor(v.id, "Verified")}>Approve</button>
                        <button className="ghost" onClick={() => rejectVendor(v)}>
                          Reject
                        </button>
                      </>
                    )}
                    {v.status === "Rejected" && (
                      <button onClick={() => updateVendor(v.id, "Verified")}>
                        Approve resubmission
                      </button>
                    )}
                    <button
                      className="ghost"
                      onClick={() =>
                        updateVendor(v.id, v.status === "Banned" ? "Warned" : "Banned")
                      }
                    >
                      {v.status === "Banned" ? "Restore" : "Suspend"}
                    </button>
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
          {page === "orders" && (
            <DataTable headers={["Order", "Customer", "Vendor", "Total", "Status", "Action"]}>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <code>#{o.id}</code>
                  </td>
                  <td>{o.customer}</td>
                  <td>
                    <strong>{o.sellerId}</strong>
                  </td>
                  <td>{money(o.total)}</td>
                  <td>
                    <Badge status={o.status} />
                  </td>
                  <td>
                    <button className="ghost" onClick={() => setOrderDetailModal(o)}>
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
          {page === "refunds" && (
            <div className="stack">
              {refunds.map((r) => (
                <article className="queue-card" key={r.id}>
                  <div>
                    <code>
                      {r.id} · #{r.orderId}
                    </code>
                    <h3>
                      {r.customer} vs {r.vendor}
                    </h3>
                    <p>Reason: {r.reason}</p>
                  </div>
                  <b>{money(r.amount)}</b>
                  <Badge status={r.status} />
                  {r.status === "Pending" && (
                    <div className="actions">
                      <button onClick={() => updateRefund(r.id, "Approved")}>Approve refund</button>
                      <button className="ghost" onClick={() => updateRefund(r.id, "Rejected")}>
                        Reject
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          {page === "analytics" && (
            <>
              <div className="admin-metrics" style={{ marginBottom: "18px" }}>
                <Metric label="Total GMV" value={money(12480000)} detail="+12.8% this month" />
                <Metric label="Active users" value="2,847" detail="+8.4% this week" />
                <Metric label="Conversion rate" value="4.2%" detail="+0.8% vs last month" />
                <Metric label="Avg order value" value={money(4380)} detail="Stable" />
              </div>
              <div className="admin-grid">
                <section className="panel" style={{ padding: "16px" }}>
                  <h3 style={{ fontSize: "14px", marginBottom: "12px" }}>Sales trend (7 days)</h3>
                  <div
                    style={{ height: "150px", display: "flex", alignItems: "flex-end", gap: "8px" }}
                  >
                    {[65, 78, 52, 91, 84, 72, 95].map((val, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          background: "var(--ink)",
                          borderRadius: "4px",
                          height: `${val}%`,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: "8px",
                      fontSize: "10px",
                      color: "var(--muted)",
                    }}
                  >
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                    <span>Sat</span>
                    <span>Sun</span>
                  </div>
                </section>
                <section className="panel" style={{ padding: "16px" }}>
                  <h3 style={{ fontSize: "14px", marginBottom: "12px" }}>Top categories</h3>
                  {[
                    { label: "Electronics", value: 42, color: "#3b82f6" },
                    { label: "Fashion", value: 28, color: "#10b981" },
                    { label: "Study", value: 18, color: "#f59e0b" },
                    { label: "Other", value: 12, color: "#64748b" },
                  ].map((cat) => (
                    <div
                      key={cat.label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <div
                        style={{
                          width: "12px",
                          height: "12px",
                          background: cat.color,
                          borderRadius: "50%",
                        }}
                      />
                      <span style={{ flex: 1, fontSize: "12px" }}>{cat.label}</span>
                      <b style={{ fontSize: "12px" }}>{cat.value}%</b>
                    </div>
                  ))}
                </section>
              </div>
            </>
          )}
          {page === "promotions" && (
            <DataTable
              headers={["Campaign", "Vendor", "Placement", "Duration", "Fee", "Status", "Action"]}
            >
              {promotions.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                  </td>
                  <td>{p.vendor}</td>
                  <td>{p.placement || "Promo deal"}</td>
                  <td>{p.duration || "7 days"}</td>
                  <td>{money(p.fee)}</td>
                  <td>
                    <Badge status={p.paid ? "Approved" : p.status} />
                  </td>
                  <td>
                    {p.status === "Pending" ? (
                      <button onClick={() => approvePromo(p.id)}>Approve</button>
                    ) : p.status === "Approved" && !p.paid ? (
                      <span className="muted">Awaiting payment</span>
                    ) : (
                      <span className="muted">Live</span>
                    )}
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
          {page === "categories" && (
            <div className="panel" style={{ padding: "24px", maxWidth: "600px" }}>
              <SectionTitle title="Product Categories" subtitle="Manage marketplace categories" />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addCategory();
                }}
                style={{ display: "flex", gap: "10px", marginBottom: "20px" }}
              >
                <label style={{ flex: 1, margin: 0 }}>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="New category name"
                  />
                </label>
                <button type="submit" className="button primary">
                  <Plus size={16} />
                  Add
                </button>
              </form>
              <div className="stack">
                {categories.map((category) => (
                  <div
                    key={category}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      background: "white",
                      border: "1px solid var(--line)",
                      borderRadius: "10px",
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{category}</span>
                    <button
                      onClick={() => removeCategory(category)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--danger)" }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {page === "profile" && (
            <div className="panel" style={{ padding: "24px", maxWidth: "500px" }}>
              <SectionTitle title="Admin Profile" subtitle="Edit your account information" />
              <div className="profile-card" style={{ marginBottom: "20px" }}>
                <div className="avatar">OA</div>
                <div style={{ flex: 1 }}>
                  {editingAdminName ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <input
                        type="text"
                        value={editingAdminNameValue}
                        onChange={(e) => setEditingAdminNameValue(e.target.value)}
                        onBlur={async () => {
                          if (editingAdminNameValue) {
                            setAdminName(editingAdminNameValue);
                            showToast("Profile updated successfully", "success");
                          }
                          setEditingAdminName(false);
                        }}
                        onKeyDown={async (e) => {
                          if (e.key === "Enter" && editingAdminNameValue) {
                            setAdminName(editingAdminNameValue);
                            showToast("Profile updated successfully", "success");
                            setEditingAdminName(false);
                          }
                        }}
                        autoFocus
                        style={{ padding: "4px 8px", fontSize: "17px", fontWeight: 700, borderRadius: "6px", border: "1px solid var(--line)" }}
                      />
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h3>{adminName}</h3>
                      <button
                        onClick={() => {
                          setEditingAdminNameValue(adminName);
                          setEditingAdminName(true);
                        }}
                        style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--muted)" }}
                      >
                        <Pen size={14} />
                      </button>
                    </div>
                  )}
                  <p>{adminEmail}</p>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setAdminName(adminName);
                  setAdminEmail(adminEmail);
                  showToast("Profile updated successfully", "success");
                }}
              >
                <label>
                  Display Name
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@smp.ng"
                  />
                </label>
                <button className="button primary full" type="submit">
                  Save Changes
                </button>
              </form>
              <div style={{ marginTop: "20px", borderTop: "1px solid var(--border)", paddingTop: "20px" }}>
                <button
                  className="button ghost full"
                  style={{ color: "var(--danger)" }}
                  onClick={onLogout}
                >
                  <LogOut size={16} style={{ marginRight: "8px" }} />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </main>
      </section>
      {orderDetailModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button type="button" className="modal-close" onClick={() => setOrderDetailModal(null)}>
              <X />
            </button>
            <p className="eyebrow">Order details</p>
            <h2>#{orderDetailModal.id}</h2>
            <div className="stack" style={{ marginTop: "16px" }}>
              <p>
                <strong>Customer:</strong> {orderDetailModal.customer}
              </p>
              <p>
                <strong>Customer UID:</strong> {orderDetailModal.customerUid}
              </p>
              <p>
                <strong>Vendor:</strong> {orderDetailModal.sellerId}
              </p>
              <p>
                <strong>Items:</strong> {orderDetailModal.item}
              </p>
              <p>
                <strong>Total:</strong> {money(orderDetailModal.total)}
              </p>
              <p>
                <strong>Status:</strong> <Badge status={orderDetailModal.status} />
              </p>
              <p>
                <strong>Delivery PIN:</strong> {orderDetailModal.deliveryPin}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function DataTable({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const unsubscribe = watchAuth(async (currentUser) => {
      if (!currentUser) {
        setRole(null);
        setUser(null);
        setUserData(null);
        return;
      }
      setUser(currentUser);
      const userRole = await getUserRole(currentUser);
      setRole(userRole);
      const data = await getUserData(currentUser);
      setUserData(data);
    });
    return () => unsubscribe();
  }, []);
  useEffect(() => {
    if (!firebaseEnabled || !role) return;
    const setters = [
      subscribeToCollection<Product>("products", setProducts),
      subscribeToCollection<Order>("orders", setOrders),
      subscribeToCollection<Message>("messages", setMessages),
      ...(role === "admin"
        ? [
            subscribeToCollection<Vendor>("vendors", setVendors),
            subscribeToCollection<Refund>("refunds", setRefunds),
            subscribeToCollection<Promotion>("promotions", setPromotions),
          ]
        : []),
    ];
    return () => setters.forEach((off) => off());
  }, [role]);
  const logout = async () => {
    await logOut();
    setRole(null);
    setUser(null);
    setUserData(null);
  };
  const enterDemo = (demoRole: Role) => {
    const profiles: Record<Role, { uid: string; email: string; data: UserData }> = {
      customer: {
        uid: "user-001",
        email: "tobi@smp.ng",
        data: { email: "tobi@smp.ng", role: "customer", displayName: "Tobi Adeyemi" },
      },
      seller: {
        uid: "seller-tech-hub",
        email: "seller@smp.ng",
        data: {
          email: "seller@smp.ng",
          role: "seller",
          displayName: "Tech Hub NG",
          sellerName: "Tech Hub NG",
        },
      },
      admin: {
        uid: "admin-ops",
        email: "ops@smp.ng",
        data: { email: "ops@smp.ng", role: "admin", displayName: "Ops Admin" },
      },
    };
    const profile = profiles[demoRole];
    setUser({ uid: profile.uid, email: profile.email });
    setUserData(profile.data);
    setRole(demoRole);
  };
  if (!role) return <AuthScreen onDemo={enterDemo} showToast={showToast} />;
  if (role === "customer")
    return (
      <CustomerApp
        products={products}
        orders={orders}
        setOrders={setOrders}
        messages={messages}
        setMessages={setMessages}
        user={user}
        userData={userData}
        onLogout={logout}
        showToast={showToast}
      />
    );
  if (role === "seller")
    return (
      <SellerApp
        products={products}
        setProducts={setProducts}
        orders={orders}
        setOrders={setOrders}
        promotions={promotions}
        setPromotions={setPromotions}
        vendors={vendors}
        setVendors={setVendors}
        messages={messages}
        setMessages={setMessages}
        user={user}
        userData={userData}
        onLogout={logout}
        showToast={showToast}
      />
    );
  return (
    <>
      <AdminApp
        vendors={vendors}
        setVendors={setVendors}
        orders={orders}
        refunds={refunds}
        setRefunds={setRefunds}
        promotions={promotions}
        setPromotions={setPromotions}
        onLogout={logout}
        showToast={showToast}
        userData={userData}
      />
      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
          ))}
        </div>
      )}
    </>
  );
}
