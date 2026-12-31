"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import { formatPKR } from "@/lib/format";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  PAKISTANI_PROVINCES,
  PAKISTANI_DISTRICTS,
  PakistaniProvince,
  getDefaultDistrict,
} from "@/lib/pakistan-locations";
import { toast } from "sonner";
import {
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
  Tag,
  Loader2,
  AlertCircle,
  HelpCircle,
  ChevronDown,
  ArrowLeft,
  Copy,
  Check,
  Upload,
  X,
  Truck,
} from "lucide-react";

const emptySubscribe = () => () => {};

export default function CheckoutPage() {
  const router = useRouter();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cartItems = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  // Contact Details
  const [email, setEmail] = useState("");
  const [newsletter, setNewsletter] = useState(false);

  // Delivery State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [province, setProvince] = useState<PakistaniProvince>("Punjab");
  const [city, setCity] = useState("Lahore");
  const [customCity, setCustomCity] = useState("");
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [saveInfo, setSaveInfo] = useState(true);

  const availableDistricts = PAKISTANI_DISTRICTS[province] || [];

  const handleProvinceChange = (newProvince: PakistaniProvince) => {
    setProvince(newProvince);
    const defaultDist = getDefaultDistrict(newProvince);
    setCity(defaultDist);
    setIsCustomCity(false);
    setCustomCity("");
  };

  const handleDistrictChange = (selected: string) => {
    if (selected === "__OTHER__") {
      setIsCustomCity(true);
      setCity("");
    } else {
      setIsCustomCity(false);
      setCity(selected);
    }
  };

  // Payment UI & Method State (Defaults to COD — Pakistan standard)
  const [selectedPaymentUI, setSelectedPaymentUI] = useState<
    "CARD" | "COD" | "BANK_DEPOSIT" | "JAZZCASH" | "EASYPAISA"
  >("COD");

  // Advance Payment Verification State
  const [transactionReference, setTransactionReference] = useState("");
  const [senderAccount, setSenderAccount] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const proofFileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Payment & Store Settings from Admin Dashboard
  const [storeSettings, setStoreSettings] = useState({
    bankName: "Meezan Bank Limited",
    bankTitle: "Ameer Perfumes (Pvt) Ltd",
    bankNumber: "0102-0105829101",
    bankIban: "PK36 MEZN 0001 0201 0582 9101",
    jazzcashNumber: "03328847147",
    jazzcashTitle: "Muhammad hassan",
    easypaisaNumber: "03299969277",
    easypaisaTitle: "Taimur Khan",
    isNationwideFreeActive: false,
    nationwideFreeLabel: "Free Delivery All Over Pakistan",
  });

  useEffect(() => {
    fetch("/api/settings/public", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setStoreSettings((prev) => ({ ...prev, ...data.data }));
        }
      })
      .catch((err) => console.error("Failed to load store settings:", err));
  }, []);

  const copyToClipboard = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => {
        setCopiedField((prev) => (prev === label ? null : prev));
      }, 2000);
    }
  };

  const compressImageBeforeUpload = async (file: File): Promise<File> => {
    // If not in browser or already tiny (< 80KB), return as is
    if (typeof window === "undefined" || file.size < 80 * 1024) return file;

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const maxWidth = 1200;
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(file);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const compressed = new File(
                [blob],
                file.name.replace(/\.[^.]+$/, ".webp"),
                { type: "image/webp", lastModified: Date.now() }
              );
              resolve(compressed);
            },
            "image/webp",
            0.8
          );
        };
        img.onerror = () => resolve(file);
      };
      reader.onerror = () => resolve(file);
    });
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(file.type)) {
      toast.error("Please upload an image screenshot (JPG, PNG, or WebP)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Screenshot file size must be under 10 MB");
      return;
    }

    try {
      setUploadingProof(true);
      // Auto-compress on client side: reduces 5MB smartphone photos to ~80KB WebP
      const fileToUpload = await compressImageBeforeUpload(file);

      const fd = new FormData();
      fd.append("file", fileToUpload);

      const res = await fetch("/api/checkout/upload-proof", {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to upload screenshot");
      }

      setPaymentScreenshot(json.data.url);
      toast.success("Payment screenshot uploaded successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload error";
      toast.error(msg);
    } finally {
      setUploadingProof(false);
    }
  };

  // Coupon State
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Quote / Server Pricing
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quote, setQuote] = useState<{
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    originalShippingFee?: number;
    totalAmount: number;
    shippingZoneName: string;
    estimatedDelivery: string;
    freeShippingQualified: boolean;
  }>({
    subtotal: 0,
    discountAmount: 0,
    shippingFee: 250,
    originalShippingFee: 250,
    totalAmount: 0,
    shippingZoneName: "Express Delivery",
    estimatedDelivery: "2-4 Business Days",
    freeShippingQualified: false,
  });

  // Idempotency Key (client-side submission ref)
  const idempotencyKeyRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const isValidPakistaniPhone = (val: string): boolean => {
    const clean = val.trim().replace(/[-\s()]/g, "");
    return /^(?:\+92|0092|92|0)?3[0-9]{9}$/.test(clean);
  };

  const isValidEmail = (val: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  };

  const isValidContact = (val: string): boolean => {
    return isValidEmail(val) || isValidPakistaniPhone(val);
  };

  const handleContactChange = (val: string) => {
    setEmail(val);
    // If patron enters a mobile number in Contact and delivery phone is empty, auto-sync it
    const clean = val.trim().replace(/[-\s()]/g, "");
    if (!val.includes("@") && isValidPakistaniPhone(clean) && !phone) {
      setPhone(val);
    }
  };

  // Real-time field errors
  const emailFieldError =
    touched.email && (!email.trim() || !isValidContact(email))
      ? "Please enter a valid email or 11-digit mobile number (e.g. 03001234567)."
      : null;

  const firstNameError =
    touched.firstName && !firstName.trim() ? "First name is required." : null;

  const lastNameError =
    touched.lastName && !lastName.trim() ? "Last name is required." : null;

  const phoneFieldError =
    touched.phone && (!phone.trim() || !isValidPakistaniPhone(phone))
      ? "Enter a valid 11-digit Pakistani mobile (e.g. 03001234567)."
      : null;

  const addressError =
    touched.address && (!addressLine1.trim() || addressLine1.trim().length < 5)
      ? "Please enter your complete address and house/flat number."
      : null;

  const customCityError =
    isCustomCity && touched.city && !customCity.trim()
      ? "Please enter your specific city or town."
      : null;

  // Check user session & load saved info
  useEffect(() => {
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((session) => {
        if (session?.user) {
          setIsLoggedIn(true);
          if (session.user.email) {
            setUserEmail(session.user.email);
            setEmail(session.user.email);
          }
          if (session.user.name) {
            const parts = session.user.name.split(" ");
            setFirstName(parts[0] || "");
            setLastName(parts.slice(1).join(" ") || "");
          }
          if (session.user.phone) {
            setPhone(session.user.phone);
          }
        } else {
          // Restore saved guest info if available
          try {
            const saved = localStorage.getItem("ameer_checkout_pref");
            if (saved) {
              const parsed = JSON.parse(saved);
              if (parsed.email) setEmail(parsed.email);
              if (parsed.firstName) setFirstName(parsed.firstName);
              if (parsed.lastName) setLastName(parsed.lastName);
              if (parsed.phone) setPhone(parsed.phone);
              if (parsed.addressLine1) setAddressLine1(parsed.addressLine1);
              if (parsed.addressLine2) setAddressLine2(parsed.addressLine2);
              if (parsed.postalCode) setPostalCode(parsed.postalCode);
              if (parsed.province) setProvince(parsed.province);
              if (parsed.city) setCity(parsed.city);
            }
          } catch {
            // Ignore parse errors
          }
        }
      })
      .catch(() => {});
  }, []);

  // Fetch Authoritative Server Quote
  useEffect(() => {
    if (!isHydrated || cartItems.length === 0) return;

    let isMounted = true;
    const fetchQuote = async () => {
      try {
        setQuoteLoading(true);
        const finalCity = isCustomCity ? customCity.trim() || city : city;
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            province,
            city: finalCity,
            couponCode: appliedCoupon?.code || null,
          }),
        });

        const data = await res.json();
        if (res.ok && isMounted) {
          setQuote(data.data);
        }
      } catch (err: unknown) {
        console.error("Failed to update quote:", err);
      } finally {
        if (isMounted) setQuoteLoading(false);
      }
    };

    fetchQuote();

    return () => {
      isMounted = false;
    };
  }, [isHydrated, cartItems, province, city, customCity, isCustomCity, appliedCoupon]);

  // Coupon handling
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    try {
      setValidatingCoupon(true);
      const subtotal = cartItems.reduce((acc, i) => acc + i.price * i.quantity, 0);

      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Invalid coupon code");
      }

      setAppliedCoupon(data.data.coupon);
      setCouponInput("");
      toast.success(data.message || "Coupon applied successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to apply coupon";
      toast.error(msg);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    toast.info("Coupon removed.");
  };

  // Submit Order
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setTouched({
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      address: true,
      city: true,
    });

    const computedFullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    // Determine contact phone and email
    const contactIsPhone = !email.includes("@");
    const effectivePhone = phone.trim() || (contactIsPhone ? email.trim() : "");

    // Validation
    const issues: string[] = [];
    if (!computedFullName || computedFullName.length < 2) {
      issues.push("Please enter your first and last name.");
    }
    if (!effectivePhone || !isValidPakistaniPhone(effectivePhone)) {
      issues.push("Please enter a valid Pakistani mobile number (e.g. 03001234567).");
    }
    if (!email.trim() || !isValidContact(email)) {
      issues.push("Please enter a valid email address or mobile number under Contact.");
    }

    const finalCity = isCustomCity ? customCity.trim() : city.trim();
    if (!finalCity) issues.push("Please select or enter your district / city.");

    if (!addressLine1.trim() || addressLine1.trim().length < 5) {
      issues.push("Please enter your complete street address or house number.");
    }
    if (cartItems.length === 0) issues.push("Your shopping bag is empty.");

    // Advance Payment (without COD) verification check
    if (selectedPaymentUI === "CARD") {
      issues.push(
        "Direct credit/debit card processing is currently unavailable. Please select Cash on Delivery (COD), Bank Deposit, JazzCash, or Easypaisa."
      );
    } else if (selectedPaymentUI !== "COD") {
      const hasTrx = transactionReference.trim().length >= 4;
      const hasProof = !!paymentScreenshot;
      if (!hasTrx && !hasProof) {
        issues.push(
          "Please transfer the exact amount and enter either your Transaction ID (TRX ID) or upload a payment screenshot / receipt proof. Non-COD orders require at least one proof."
        );
      }
    }

    if (issues.length > 0) {
      setErrors(issues);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Save preference to localStorage if checked
    if (saveInfo && typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "ameer_checkout_pref",
          JSON.stringify({
            email: email.trim(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim(),
            postalCode: postalCode.trim(),
            province,
            city: finalCity,
          })
        );
      } catch {
        // Storage might be full or disabled
      }
    }

    try {
      setSubmitting(true);

      // Determine valid payment method enum
      let resolvedPaymentMethod: "COD" | "BANK_TRANSFER" | "EASYPAISA" | "JAZZCASH" = "COD";
      if (selectedPaymentUI === "COD") {
        resolvedPaymentMethod = "COD";
      } else if (selectedPaymentUI === "BANK_DEPOSIT") {
        resolvedPaymentMethod = "BANK_TRANSFER";
      } else if (selectedPaymentUI === "JAZZCASH") {
        resolvedPaymentMethod = "JAZZCASH";
      } else if (selectedPaymentUI === "EASYPAISA") {
        resolvedPaymentMethod = "EASYPAISA";
      } else if (selectedPaymentUI === "CARD") {
        resolvedPaymentMethod = "BANK_TRANSFER";
      }

      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = `IDEMP-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      }

      const cleanPhoneDigits = effectivePhone.replace(/[-\s()]/g, "");
      const normalizedPhone = cleanPhoneDigits.startsWith("+92")
        ? cleanPhoneDigits
        : cleanPhoneDigits.startsWith("92")
        ? `+${cleanPhoneDigits}`
        : cleanPhoneDigits.startsWith("0")
        ? `+92${cleanPhoneDigits.slice(1)}`
        : `+92${cleanPhoneDigits}`;

      const submissionEmail = contactIsPhone
        ? `${cleanPhoneDigits.replace(/[^0-9]/g, "")}@customer.ameerperfumes.pk`
        : email.trim().toLowerCase();

      const payload = {
        items: cartItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        shippingAddress: {
          fullName: computedFullName,
          phone: normalizedPhone,
          email: submissionEmail,
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || null,
          city: finalCity,
          province,
          postalCode: postalCode.trim() || null,
          country: "Pakistan",
        },
        billingAddress: null,
        paymentMethod: resolvedPaymentMethod,
        transactionReference: selectedPaymentUI !== "COD" ? (transactionReference.trim() || null) : null,
        senderAccount: selectedPaymentUI !== "COD" ? (senderAccount.trim() || null) : null,
        paymentScreenshot: selectedPaymentUI !== "COD" ? (paymentScreenshot.trim() || null) : null,
        couponCode: appliedCoupon?.code || null,
        customerNotes: customerNotes.trim() || null,
        idempotencyKey: idempotencyKeyRef.current,
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error?.details && Array.isArray(data.error.details)) {
          setErrors(
            data.error.details.map(
              (d: { field: string; message: string }) => `${d.field}: ${d.message}`
            )
          );
        } else {
          setErrors([data.error?.message || "Failed to place order. Please review your details."]);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Success
      clearCart();
      const orderNumber = data.data.order.orderNumber;
      toast.success("Your royal order has been placed successfully!");
      router.push(`/checkout/confirmation?orderNumber=${encodeURIComponent(orderNumber)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to place order";
      setErrors([msg]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 mx-auto mb-4 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center rounded-full bg-neutral-50 dark:bg-neutral-900">
          <ShoppingBag className="w-8 h-8 text-neutral-400" />
        </div>
        <h1 className="font-serif text-3xl font-normal text-neutral-900 dark:text-neutral-100 mb-2">
          Your Fragrance Bag is Empty
        </h1>
        <p className="text-xs text-neutral-500 uppercase tracking-wider mb-8">
          Explore our signature creations to select your bespoke olfactory formulations.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center px-8 py-3.5 bg-neutral-900 hover:bg-black text-white text-xs uppercase tracking-widest font-semibold rounded-md shadow-sm transition"
        >
          Discover Fragrances
        </Link>
      </div>
    );
  }

  const cartSubtotal = cartItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const totalSavings =
    (quote.discountAmount || 0) +
    (quote.shippingFee === 0 && quote.freeShippingQualified ? (quote.originalShippingFee || 250) : 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Breadcrumb */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/cart"
            className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to bag</span>
          </Link>
          <span className="text-xs tracking-wider uppercase text-neutral-400 font-medium">
            Ameer Perfumes &middot; Secure Checkout
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* ================= LEFT COLUMN: FORM ================= */}
          <div className="lg:col-span-7 space-y-7">
            {/* Nationwide Free Delivery Active Campaign Header Banner */}
            {storeSettings.isNationwideFreeActive && (
              <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 dark:from-emerald-950/40 dark:via-neutral-900 dark:to-emerald-950/40 shadow-xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                      {storeSettings.nationwideFreeLabel}
                    </span>
                    <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                      Active Campaign
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                    Rs. 0 Free Express Courier delivery is automatically applied across all cities in Pakistan for your consignment!
                  </p>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errors.length > 0 && (
              <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-lg text-red-600 dark:text-red-400 text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Please complete the following details:
                </div>
                <ul className="list-disc list-inside space-y-0.5 ml-1">
                  {errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-8">
              {/* 1. CONTACT SECTION */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    Contact
                  </h2>
                  {isLoggedIn ? (
                    <span className="text-xs text-neutral-500">
                      {userEmail} &middot;{" "}
                      <Link
                        href="/account"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Account
                      </Link>
                    </span>
                  ) : (
                    <Link
                      href="/login?callbackUrl=/checkout"
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Sign in
                    </Link>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => handleContactChange(e.target.value)}
                    onBlur={() => markTouched("email")}
                    placeholder="mhassan@email.com or 03001234567"
                    className={`w-full h-12 px-3.5 pr-10 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                      emailFieldError
                        ? "border-red-500 focus:ring-1 focus:ring-red-500"
                        : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 dark:focus:border-white"
                    }`}
                    required
                  />
                  <div
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 cursor-help"
                    title="We'll send your royal order confirmation and courier dispatch tracking here"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </div>
                </div>
                {emailFieldError && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailFieldError}</span>
                  </p>
                )}

                <label className="flex items-center gap-2.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={newsletter}
                    onChange={(e) => setNewsletter(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                  />
                  <span>Email me with news and offers</span>
                </label>
              </div>

              {/* 2. DELIVERY SECTION */}
              <div className="space-y-3 pt-2">
                <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Delivery
                </h2>

                {/* Row 1: Country/Region & Province (2 Columns) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  {/* Country / Region */}
                  <div className="relative">
                    <label className="block text-[10px] uppercase font-medium text-neutral-500 absolute top-1.5 left-3.5 pointer-events-none">
                      Country/Region
                    </label>
                    <select
                      disabled
                      className="w-full h-13 pt-3.5 px-3.5 text-sm bg-neutral-100/70 dark:bg-neutral-800/40 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 cursor-not-allowed appearance-none"
                    >
                      <option>Pakistan</option>
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Province / Territory Dropdown */}
                  <div className="relative">
                    <label className="block text-[10px] uppercase font-medium text-neutral-500 absolute top-1.5 left-3.5 pointer-events-none">
                      Province / Territory
                    </label>
                    <select
                      value={province}
                      onChange={(e) => handleProvinceChange(e.target.value as PakistaniProvince)}
                      className="w-full h-13 pt-3.5 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 dark:focus:border-white transition cursor-pointer appearance-none"
                    >
                      {PAKISTANI_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Row 2: District/City & Postal Code (2 Columns) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  {/* District / City Dropdown */}
                  <div className="relative">
                    <label className="block text-[10px] uppercase font-medium text-neutral-500 absolute top-1.5 left-3.5 pointer-events-none">
                      District / City
                    </label>
                    <select
                      value={isCustomCity ? "__OTHER__" : city}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full h-13 pt-3.5 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 dark:focus:border-white transition cursor-pointer appearance-none"
                    >
                      {availableDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                      <option value="__OTHER__">Other / Specific Tehsil or Town</option>
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Postal code (optional) */}
                  <div className="relative">
                    <label className="block text-[10px] uppercase font-medium text-neutral-500 absolute top-1.5 left-3.5 pointer-events-none">
                      Postal Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="e.g. 54000"
                      className="w-full h-13 pt-3.5 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                    />
                  </div>
                </div>

                {/* Specific town/tehsil if "Other" is chosen */}
                {isCustomCity && (
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      onBlur={() => markTouched("city")}
                      placeholder="Enter your specific town, tehsil, or city *"
                      className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                        customCityError
                          ? "border-red-500 focus:ring-1 focus:ring-red-500"
                          : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                      }`}
                      required
                    />
                    {customCityError && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{customCityError}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Row 3: First name & Last name (Responsive on mobile) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      onBlur={() => markTouched("firstName")}
                      placeholder="Muhammad *"
                      className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                        firstNameError
                          ? "border-red-500 focus:ring-1 focus:ring-red-500"
                          : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                      }`}
                      required
                    />
                    {firstNameError && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{firstNameError}</span>
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      onBlur={() => markTouched("lastName")}
                      placeholder="Hassan *"
                      className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                        lastNameError
                          ? "border-red-500 focus:ring-1 focus:ring-red-500"
                          : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                      }`}
                      required
                    />
                    {lastNameError && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lastNameError}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Row 4: Street Address & Apartment / Landmark (2 Columns) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      onBlur={() => markTouched("address")}
                      placeholder="Address (House/flat, street, sector) *"
                      className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                        addressError
                          ? "border-red-500 focus:ring-1 focus:ring-red-500"
                          : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                      }`}
                      required
                    />
                    {addressError && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{addressError}</span>
                      </p>
                    )}
                  </div>

                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Apartment, suite, landmark (optional)"
                    className="w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                  />
                </div>

                {/* Row 5: Delivery Phone Number for Doorstep Courier Contact */}
                <div className="space-y-1">
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onBlur={() => markTouched("phone")}
                      placeholder="Delivery Phone Number (e.g. 03001234567) *"
                      className={`w-full h-12 px-3.5 pr-10 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                        phoneFieldError
                          ? "border-red-500 focus:ring-1 focus:ring-red-500"
                          : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                      }`}
                      required
                    />
                    <div
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 cursor-help"
                      title="Courier rider will contact this phone number for doorstep delivery"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </div>
                  </div>
                  {phoneFieldError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{phoneFieldError}</span>
                    </p>
                  )}
                </div>

                {/* Save info checkbox */}
                <label className="flex items-center gap-2.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={saveInfo}
                    onChange={(e) => setSaveInfo(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                  />
                  <span>Save this information for next time</span>
                </label>
              </div>

              {/* 3. SHIPPING METHOD SECTION */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                    Shipping method
                  </h2>
                  {quote.shippingFee === 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                      <Truck className="w-3 h-3" /> Free Delivery Active
                    </span>
                  )}
                </div>

                {storeSettings.isNationwideFreeActive && (
                  <div className="p-3 rounded-lg border border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/90 dark:bg-emerald-950/30 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                    <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold">{storeSettings.nationwideFreeLabel}</span>
                      <span className="block text-[11px] text-emerald-700 dark:text-emerald-300">
                        Enjoy complimentary courier delivery across all Pakistani cities on your order!
                      </span>
                    </div>
                  </div>
                )}
                <div className="p-4 rounded-lg border-2 border-blue-600/80 bg-blue-50/20 dark:bg-blue-950/20 flex items-center justify-between transition">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Standard Shipping
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {quote.shippingZoneName} &middot; {quote.estimatedDelivery}
                    </p>
                  </div>
                  <div className="text-right">
                    {quote.shippingFee === 0 ? (
                      <div className="flex flex-col items-end">
                        {quote.freeShippingQualified && (
                          <span className="text-xs line-through text-neutral-400">
                            {formatPKR(quote.originalShippingFee || 250)}
                          </span>
                        )}
                        <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                          FREE
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {formatPKR(quote.shippingFee)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* 4. PAYMENT SECTION */}
              <div className="space-y-2 pt-2">
                <h2 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Payment
                </h2>
                <p className="text-xs text-neutral-500 mb-3">
                  All transactions are secure and encrypted.
                </p>

                <div className="border border-neutral-300 dark:border-neutral-700 rounded-lg overflow-hidden divide-y divide-neutral-200 dark:divide-neutral-700/80 bg-white dark:bg-neutral-900">
                  {/* Option 1: Cash on Delivery (COD) - Default & Standard in Pakistan */}
                  <div
                    onClick={() => {
                      setSelectedPaymentUI("COD");
                    }}
                    className={`p-4 cursor-pointer transition flex items-center justify-between ${
                      selectedPaymentUI === "COD"
                        ? "bg-neutral-50/70 dark:bg-neutral-800/40 border-l-2 border-l-neutral-900 dark:border-l-white"
                        : ""
                    }`}
                  >
                    <label className="flex items-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentUI"
                        checked={selectedPaymentUI === "COD"}
                        onChange={() => {
                          setSelectedPaymentUI("COD");
                        }}
                        className="w-4 h-4 accent-neutral-900"
                      />
                      <span>Cash on Delivery (COD)</span>
                    </label>
                    <Banknote className="w-4 h-4 text-neutral-400" />
                  </div>
                  {selectedPaymentUI === "COD" && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      <p>
                        Pay in exact cash directly to the courier rider upon delivery at your
                        doorstep anywhere in Pakistan.
                      </p>
                    </div>
                  )}

                  {/* Option 2: Bank Deposit / Online Transfer */}
                  <div
                    onClick={() => {
                      setSelectedPaymentUI("BANK_DEPOSIT");
                    }}
                    className={`p-4 cursor-pointer transition flex items-center justify-between ${
                      selectedPaymentUI === "BANK_DEPOSIT"
                        ? "bg-neutral-50/70 dark:bg-neutral-800/40 border-l-2 border-l-blue-600"
                        : ""
                    }`}
                  >
                    <label className="flex items-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentUI"
                        checked={selectedPaymentUI === "BANK_DEPOSIT"}
                        onChange={() => {
                          setSelectedPaymentUI("BANK_DEPOSIT");
                        }}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span>Bank Deposit / Online Transfer</span>
                    </label>
                    <CreditCard className="w-4 h-4 text-neutral-400" />
                  </div>
                  {selectedPaymentUI === "BANK_DEPOSIT" && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300 space-y-3 leading-relaxed">
                      {/* Exact Amount Banner */}
                      <div className="p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 dark:text-amber-300 block">
                            Exact Transfer Amount Required
                          </span>
                          <span className="text-base sm:text-lg font-bold font-mono text-amber-950 dark:text-amber-100">
                            {formatPKR(quote.totalAmount)}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
                          Must Pay Exact
                        </span>
                      </div>

                      {/* Bank Details Card with Copy Buttons */}
                      <div className="p-3.5 bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs space-y-2.5">
                        <div className="pb-1.5 border-b border-neutral-100 dark:border-neutral-800">
                          <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-medium">Bank Name</span>
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">{storeSettings.bankName}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2 py-0.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Account Title</span>
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">{storeSettings.bankTitle}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.bankTitle, "Bank Account Title")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "Bank Account Title" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 py-0.5 border-t border-neutral-100 dark:border-neutral-800 pt-1.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Account Number</span>
                            <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">{storeSettings.bankNumber}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.bankNumber.replace(/[^0-9]/g, ""), "Bank Account Number")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "Bank Account Number" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-1.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">IBAN</span>
                            <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">{storeSettings.bankIban}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.bankIban.replace(/\s+/g, ""), "IBAN")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "IBAN" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Special Note: Bilingual Transfer Instructions (English & Urdu) */}
                      <div className="p-3.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-gradient-to-br from-amber-50/90 to-amber-100/40 dark:from-amber-950/40 dark:to-neutral-900 text-xs space-y-2.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider text-[11px]">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Special Note &bull; ضروری ہدایات</span>
                        </div>

                        {/* English Section */}
                        <div className="space-y-1 text-neutral-800 dark:text-neutral-200 text-[11px] leading-relaxed">
                          <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                            1. Transfer the exact amount ({formatPKR(quote.totalAmount)}) to the Meezan Bank account above.
                          </p>
                          <p>
                            2. After transfer, enter your <strong>Transaction Reference (TRX ID)</strong> or upload your <strong>screenshot receipt</strong> below (one proof is mandatory).
                          </p>
                          <p>
                            3. Our team will verify the payment and confirm your order before dispatch.
                          </p>
                        </div>

                        {/* Urdu Section */}
                        <div dir="rtl" className="pt-2 border-t border-amber-200/80 dark:border-amber-900/60 space-y-1 text-[12px] text-neutral-800 dark:text-neutral-200 leading-relaxed font-normal">
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            ١. براہ کرم اوپر دیے گئے میزان بینک اکاؤنٹ پر مکمل رقم ({formatPKR(quote.totalAmount)}) ٹرانسفر کریں۔
                          </p>
                          <p>
                            ٢. رقم بھیجنے کے بعد نیچے اپنی <strong>ٹرانزیکشن آئی ڈی (TRX ID)</strong> لکھیں یا ادائیگی کا <strong>اسکرین شاٹ</strong> اپلوڈ کریں (کوئی ایک ثبوت لازمی ہے)۔
                          </p>
                          <p>
                            ٣. ہماری ٹیم تصدیق کے بعد آپ کا آرڈر پیک کر کے روانہ کرے گی۔
                          </p>
                        </div>
                      </div>

                      {/* Required Verification Fields (TID OR Screenshot Mandatory, Sender Optional) */}
                      <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            Payment Proof Submission
                          </span>
                          {(transactionReference.trim().length >= 4 || paymentScreenshot) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Proof Provided
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Transaction Reference Number (TRX ID){" "}
                            {paymentScreenshot ? (
                              <span className="text-neutral-400 font-normal">(Optional since screenshot attached)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or upload screenshot below)</span>
                            )}
                          </label>
                          <input
                            type="text"
                            value={transactionReference}
                            onChange={(e) => setTransactionReference(e.target.value)}
                            placeholder="e.g. 0291048192 or Bank Transfer Reference #"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>

                        {/* Divider */}
                        <div className="relative flex items-center justify-center py-1">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-neutral-200 dark:border-neutral-700"></div>
                          </div>
                          <span className="relative bg-neutral-50 dark:bg-neutral-800/80 px-2 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                            OR UPLOAD SCREENSHOT PROOF
                          </span>
                        </div>

                        {/* Screenshot Upload Field */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Payment Receipt / Screenshot{" "}
                            {transactionReference.trim().length >= 4 ? (
                              <span className="text-neutral-400 font-normal">(Optional since TRX ID entered)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or enter TRX ID above)</span>
                            )}
                          </label>

                          <input
                            type="file"
                            ref={proofFileInputRef}
                            accept="image/jpeg,image/png,image/webp,image/jpg"
                            onChange={handleProofUpload}
                            className="hidden"
                          />

                          {paymentScreenshot ? (
                            <div className="flex items-center justify-between p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative w-12 h-12 rounded border border-emerald-300 dark:border-emerald-700 overflow-hidden bg-white shrink-0">
                                  <Image
                                    src={paymentScreenshot}
                                    alt="Receipt Preview"
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1 truncate">
                                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    Receipt Attached
                                  </p>
                                  <a
                                    href={paymentScreenshot}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline truncate block"
                                  >
                                    View uploaded receipt image
                                  </a>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentScreenshot("");
                                  if (proofFileInputRef.current) proofFileInputRef.current.value = "";
                                }}
                                className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded transition cursor-pointer"
                                title="Remove screenshot"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={uploadingProof}
                              onClick={() => proofFileInputRef.current?.click()}
                              className="w-full border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-lg p-3 text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer bg-white dark:bg-neutral-900 disabled:opacity-50"
                            >
                              {uploadingProof ? (
                                <div className="flex items-center gap-2 py-1 text-xs text-neutral-600 dark:text-neutral-300">
                                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                                  <span>Uploading screenshot proof...</span>
                                </div>
                              ) : (
                                <>
                                  <div className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500">
                                    <Upload className="w-4 h-4" />
                                  </div>
                                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                                    Click to attach payment receipt screenshot
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    JPG, PNG, or WebP up to 5MB
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Sender Account Name / Mobile (Optional) */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Sender Account Name / Mobile Number <span className="text-neutral-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={senderAccount}
                            onChange={(e) => setSenderAccount(e.target.value)}
                            placeholder="e.g. Account Title or Mobile number sent from"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Option 3: JazzCash Mobile Wallet */}
                  <div
                    onClick={() => {
                      setSelectedPaymentUI("JAZZCASH");
                    }}
                    className={`p-4 cursor-pointer transition flex items-center justify-between ${
                      selectedPaymentUI === "JAZZCASH"
                        ? "bg-neutral-50/70 dark:bg-neutral-800/40 border-l-2 border-l-amber-600"
                        : ""
                    }`}
                  >
                    <label className="flex items-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentUI"
                        checked={selectedPaymentUI === "JAZZCASH"}
                        onChange={() => {
                          setSelectedPaymentUI("JAZZCASH");
                        }}
                        className="w-4 h-4 accent-amber-600"
                      />
                      <span>JazzCash Mobile Account</span>
                    </label>
                    <Smartphone className="w-4 h-4 text-amber-600" />
                  </div>
                  {selectedPaymentUI === "JAZZCASH" && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300 space-y-3 leading-relaxed">
                      {/* Exact Amount Banner */}
                      <div className="p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 dark:text-amber-300 block">
                            Exact Transfer Amount Required
                          </span>
                          <span className="text-base sm:text-lg font-bold font-mono text-amber-950 dark:text-amber-100">
                            {formatPKR(quote.totalAmount)}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
                          Must Pay Exact
                        </span>
                      </div>

                      {/* JazzCash Receiver Box with Copy Buttons */}
                      <div className="p-3.5 bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs space-y-2.5">
                        <div className="pb-1.5 border-b border-neutral-100 dark:border-neutral-800">
                          <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-medium">Provider</span>
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">JazzCash Mobile Account / Till</span>
                        </div>

                        <div className="flex items-center justify-between gap-2 py-0.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Account Title</span>
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">{storeSettings.jazzcashTitle}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.jazzcashTitle, "JazzCash Account Title")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "JazzCash Account Title" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-1.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Receiver Mobile / Till Number</span>
                            <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">{storeSettings.jazzcashNumber}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.jazzcashNumber.replace(/[^0-9]/g, ""), "JazzCash Mobile Number")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "JazzCash Mobile Number" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Special Note: Bilingual Transfer Instructions (English & Urdu) */}
                      <div className="p-3.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-gradient-to-br from-amber-50/90 to-amber-100/40 dark:from-amber-950/40 dark:to-neutral-900 text-xs space-y-2.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider text-[11px]">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Special Note &bull; ضروری ہدایات</span>
                        </div>

                        {/* English Section */}
                        <div className="space-y-1 text-neutral-800 dark:text-neutral-200 text-[11px] leading-relaxed">
                          <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                            1. Open your JazzCash app and transfer the exact amount ({formatPKR(quote.totalAmount)}) to {storeSettings.jazzcashNumber}.
                          </p>
                          <p>
                            2. Enter your <strong>JazzCash Transaction ID (TID)</strong> or upload your <strong>screenshot receipt</strong> below.
                          </p>
                          <p>
                            3. Our team will verify the payment and confirm your order for dispatch.
                          </p>
                        </div>

                        {/* Urdu Section */}
                        <div dir="rtl" className="pt-2 border-t border-amber-200/80 dark:border-amber-900/60 space-y-1 text-[12px] text-neutral-800 dark:text-neutral-200 leading-relaxed font-normal">
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            ١. اپنی جاز کیش ایپ کھولیں اور اوپر دیے گئے نمبر ({storeSettings.jazzcashNumber}) پر مکمل رقم ({formatPKR(quote.totalAmount)}) ٹرانسفر کریں۔
                          </p>
                          <p>
                            ٢. ادائیگی کے بعد اپنی <strong>ٹرانزیکشن آئی ڈی (TID)</strong> درج کریں یا ادائیگی کا <strong>اسکرین شاٹ</strong> اپلوڈ کریں۔
                          </p>
                          <p>
                            ٣. ہماری ٹیم تصدیق کے بعد آپ کا آرڈر پیک کر کے روانہ کرے گی۔
                          </p>
                        </div>
                      </div>

                      {/* Required Verification Fields */}
                      <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            Payment Proof Submission
                          </span>
                          {(transactionReference.trim().length >= 4 || paymentScreenshot) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Proof Provided
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            JazzCash Transaction ID (TID){" "}
                            {paymentScreenshot ? (
                              <span className="text-neutral-400 font-normal">(Optional since screenshot attached)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or upload screenshot below)</span>
                            )}
                          </label>
                          <input
                            type="text"
                            value={transactionReference}
                            onChange={(e) => setTransactionReference(e.target.value)}
                            placeholder="e.g. 12-digit JazzCash Transaction ID"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>

                        {/* Divider */}
                        <div className="relative flex items-center justify-center py-1">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-neutral-200 dark:border-neutral-700"></div>
                          </div>
                          <span className="relative bg-neutral-50 dark:bg-neutral-800/80 px-2 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                            OR UPLOAD SCREENSHOT PROOF
                          </span>
                        </div>

                        {/* Screenshot Upload Field */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            JazzCash Payment Screenshot / Receipt{" "}
                            {transactionReference.trim().length >= 4 ? (
                              <span className="text-neutral-400 font-normal">(Optional since TID entered)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or enter TID above)</span>
                            )}
                          </label>

                          <input
                            type="file"
                            ref={proofFileInputRef}
                            accept="image/jpeg,image/png,image/webp,image/jpg"
                            onChange={handleProofUpload}
                            className="hidden"
                          />

                          {paymentScreenshot ? (
                            <div className="flex items-center justify-between p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative w-12 h-12 rounded border border-emerald-300 dark:border-emerald-700 overflow-hidden bg-white shrink-0">
                                  <Image
                                    src={paymentScreenshot}
                                    alt="Receipt Preview"
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1 truncate">
                                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    Receipt Attached
                                  </p>
                                  <a
                                    href={paymentScreenshot}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline truncate block"
                                  >
                                    View uploaded receipt image
                                  </a>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentScreenshot("");
                                  if (proofFileInputRef.current) proofFileInputRef.current.value = "";
                                }}
                                className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded transition cursor-pointer"
                                title="Remove screenshot"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={uploadingProof}
                              onClick={() => proofFileInputRef.current?.click()}
                              className="w-full border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-lg p-3 text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer bg-white dark:bg-neutral-900 disabled:opacity-50"
                            >
                              {uploadingProof ? (
                                <div className="flex items-center gap-2 py-1 text-xs text-neutral-600 dark:text-neutral-300">
                                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                                  <span>Uploading screenshot proof...</span>
                                </div>
                              ) : (
                                <>
                                  <div className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500">
                                    <Upload className="w-4 h-4" />
                                  </div>
                                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                                    Click to attach payment receipt screenshot
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    JPG, PNG, or WebP up to 5MB
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Sender Mobile Number (Optional) */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Sender Mobile Number <span className="text-neutral-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={senderAccount}
                            onChange={(e) => setSenderAccount(e.target.value)}
                            placeholder="e.g. 03001234567"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Option 4: Easypaisa Mobile Wallet */}
                  <div
                    onClick={() => {
                      setSelectedPaymentUI("EASYPAISA");
                    }}
                    className={`p-4 cursor-pointer transition flex items-center justify-between ${
                      selectedPaymentUI === "EASYPAISA"
                        ? "bg-neutral-50/70 dark:bg-neutral-800/40 border-l-2 border-l-emerald-600"
                        : ""
                    }`}
                  >
                    <label className="flex items-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentUI"
                        checked={selectedPaymentUI === "EASYPAISA"}
                        onChange={() => {
                          setSelectedPaymentUI("EASYPAISA");
                        }}
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span>Easypaisa Mobile Account</span>
                    </label>
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                  </div>
                  {selectedPaymentUI === "EASYPAISA" && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300 space-y-3 leading-relaxed">
                      {/* Exact Amount Banner */}
                      <div className="p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 dark:text-amber-300 block">
                            Exact Transfer Amount Required
                          </span>
                          <span className="text-base sm:text-lg font-bold font-mono text-amber-950 dark:text-amber-100">
                            {formatPKR(quote.totalAmount)}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
                          Must Pay Exact
                        </span>
                      </div>

                      {/* Easypaisa Receiver Box with Copy Buttons */}
                      <div className="p-3.5 bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs space-y-2.5">
                        <div className="pb-1.5 border-b border-neutral-100 dark:border-neutral-800">
                          <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-medium">Provider</span>
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">Easypaisa Mobile Account / Till</span>
                        </div>

                        <div className="flex items-center justify-between gap-2 py-0.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Account Title</span>
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">{storeSettings.easypaisaTitle}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.easypaisaTitle, "Easypaisa Account Title")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "Easypaisa Account Title" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-1.5">
                          <div>
                            <span className="text-[10px] text-neutral-400 block font-medium">Receiver Mobile / Till Number</span>
                            <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">{storeSettings.easypaisaNumber}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(storeSettings.easypaisaNumber.replace(/[^0-9]/g, ""), "Easypaisa Mobile Number")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer transition shadow-2xs"
                          >
                            {copiedField === "Easypaisa Mobile Number" ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Special Note: Bilingual Transfer Instructions (English & Urdu) */}
                      <div className="p-3.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-gradient-to-br from-amber-50/90 to-amber-100/40 dark:from-amber-950/40 dark:to-neutral-900 text-xs space-y-2.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider text-[11px]">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Special Note &bull; ضروری ہدایات</span>
                        </div>

                        {/* English Section */}
                        <div className="space-y-1 text-neutral-800 dark:text-neutral-200 text-[11px] leading-relaxed">
                          <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                            1. Open your Easypaisa app and transfer the exact amount ({formatPKR(quote.totalAmount)}) to {storeSettings.easypaisaNumber}.
                          </p>
                          <p>
                            2. Enter your <strong>Easypaisa Transaction ID (TID)</strong> or upload your <strong>screenshot receipt</strong> below.
                          </p>
                          <p>
                            3. Our team will verify the payment and confirm your order for dispatch.
                          </p>
                        </div>

                        {/* Urdu Section */}
                        <div dir="rtl" className="pt-2 border-t border-amber-200/80 dark:border-amber-900/60 space-y-1 text-[12px] text-neutral-800 dark:text-neutral-200 leading-relaxed font-normal">
                          <p className="font-medium text-neutral-900 dark:text-neutral-100">
                            ١. اپنی ایزی پیسہ ایپ کھولیں اور اوپر دیے گئے نمبر ({storeSettings.easypaisaNumber}) پر مکمل رقم ({formatPKR(quote.totalAmount)}) ٹرانسفر کریں۔
                          </p>
                          <p>
                            ٢. ادائیگی کے بعد اپنی <strong>ٹرانزیکشن آئی ڈی (TID)</strong> درج کریں یا ادائیگی کا <strong>اسکرین شاٹ</strong> اپلوڈ کریں۔
                          </p>
                          <p>
                            ٣. ہماری ٹیم تصدیق کے بعد آپ کا آرڈر پیک کر کے روانہ کرے گی۔
                          </p>
                        </div>
                      </div>

                      {/* Required Verification Fields */}
                      <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                            Payment Proof Submission
                          </span>
                          {(transactionReference.trim().length >= 4 || paymentScreenshot) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Proof Provided
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Easypaisa Transaction ID (TID){" "}
                            {paymentScreenshot ? (
                              <span className="text-neutral-400 font-normal">(Optional since screenshot attached)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or upload screenshot below)</span>
                            )}
                          </label>
                          <input
                            type="text"
                            value={transactionReference}
                            onChange={(e) => setTransactionReference(e.target.value)}
                            placeholder="e.g. 12-digit Easypaisa Transaction ID"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>

                        {/* Divider */}
                        <div className="relative flex items-center justify-center py-1">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-neutral-200 dark:border-neutral-700"></div>
                          </div>
                          <span className="relative bg-neutral-50 dark:bg-neutral-800/80 px-2 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                            OR UPLOAD SCREENSHOT PROOF
                          </span>
                        </div>

                        {/* Screenshot Upload Field */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Easypaisa Payment Screenshot / Receipt{" "}
                            {transactionReference.trim().length >= 4 ? (
                              <span className="text-neutral-400 font-normal">(Optional since TID entered)</span>
                            ) : (
                              <span className="text-red-500 font-semibold">* (or enter TID above)</span>
                            )}
                          </label>

                          <input
                            type="file"
                            ref={proofFileInputRef}
                            accept="image/jpeg,image/png,image/webp,image/jpg"
                            onChange={handleProofUpload}
                            className="hidden"
                          />

                          {paymentScreenshot ? (
                            <div className="flex items-center justify-between p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative w-12 h-12 rounded border border-emerald-300 dark:border-emerald-700 overflow-hidden bg-white shrink-0">
                                  <Image
                                    src={paymentScreenshot}
                                    alt="Receipt Preview"
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1 truncate">
                                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    Receipt Attached
                                  </p>
                                  <a
                                    href={paymentScreenshot}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline truncate block"
                                  >
                                    View uploaded receipt image
                                  </a>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentScreenshot("");
                                  if (proofFileInputRef.current) proofFileInputRef.current.value = "";
                                }}
                                className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded transition cursor-pointer"
                                title="Remove screenshot"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={uploadingProof}
                              onClick={() => proofFileInputRef.current?.click()}
                              className="w-full border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-lg p-3 text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer bg-white dark:bg-neutral-900 disabled:opacity-50"
                            >
                              {uploadingProof ? (
                                <div className="flex items-center gap-2 py-1 text-xs text-neutral-600 dark:text-neutral-300">
                                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                                  <span>Uploading screenshot proof...</span>
                                </div>
                              ) : (
                                <>
                                  <div className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500">
                                    <Upload className="w-4 h-4" />
                                  </div>
                                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                                    Click to attach payment receipt screenshot
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    JPG, PNG, or WebP up to 5MB
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Sender Mobile Number (Optional) */}
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 mb-1">
                            Sender Mobile Number <span className="text-neutral-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={senderAccount}
                            onChange={(e) => setSenderAccount(e.target.value)}
                            placeholder="e.g. 03001234567"
                            className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Option 5: Debit - Credit Card (Disabled / Informational) */}
                  <div
                    onClick={() => setSelectedPaymentUI("CARD")}
                    className={`p-4 cursor-pointer transition flex items-center justify-between opacity-75 ${
                      selectedPaymentUI === "CARD" ? "bg-neutral-50/70 dark:bg-neutral-800/40" : ""
                    }`}
                  >
                    <label className="flex items-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentUI"
                        checked={selectedPaymentUI === "CARD"}
                        onChange={() => setSelectedPaymentUI("CARD")}
                        className="w-4 h-4 accent-neutral-900"
                      />
                      <span>Debit - Credit Card</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border border-neutral-200 dark:border-neutral-700">
                        Under Maintenance
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 text-[10px] font-black italic tracking-tighter bg-blue-900 text-white rounded">
                        VISA
                      </span>
                      <span className="flex -space-x-1 items-center px-1 py-0.5 bg-neutral-100 rounded border border-neutral-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                      </span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-700 text-white rounded">
                        UnionPay
                      </span>
                    </div>
                  </div>
                  {selectedPaymentUI === "CARD" && (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border-t border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 leading-relaxed space-y-1">
                      <p className="font-semibold">Direct card gateway is currently offline for scheduled maintenance.</p>
                      <p>
                        To place your order today, please select <strong>Cash on Delivery (COD)</strong>, <strong>Bank Deposit</strong>, <strong>JazzCash</strong>, or <strong>Easypaisa</strong>.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Fragrance Packaging & Delivery Notes (Optional) */}
              <div className="pt-2">
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Order notes, gift wrapping, or specific delivery instructions (optional)"
                  className="w-full h-12 px-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                />
              </div>

              {/* Complete Order Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || quoteLoading || selectedPaymentUI === "CARD"}
                  className="w-full h-13 bg-neutral-900 hover:bg-black text-white text-sm font-semibold rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Completing Order...</span>
                    </>
                  ) : selectedPaymentUI === "COD" ? (
                    <span>Complete Order — Cash on Delivery</span>
                  ) : selectedPaymentUI === "CARD" ? (
                    <span>Select COD or Bank Deposit to Proceed</span>
                  ) : (
                    <span>Verify Payment & Place Order ({formatPKR(quote.totalAmount)})</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* ================= RIGHT COLUMN: ORDER SUMMARY ================= */}
          <div className="lg:col-span-5">
            <div className="bg-[#fafaf7] dark:bg-neutral-900/60 p-6 sm:p-8 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 space-y-6 sticky top-28">
              {/* Product list */}
              <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                {cartItems.map((item) => (
                  <div key={item.variantId} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Thumbnail with overlay circular quantity badge */}
                      <div className="relative w-16 h-16 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shrink-0">
                        <Image
                          src={optimizeCloudinaryUrl(item.image || "/images/placeholder.jpg", 200)}
                          alt={item.name}
                          fill
                          className="object-cover rounded-lg"
                        />
                        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-neutral-600 text-white text-[11px] font-bold flex items-center justify-center shadow-xs z-10">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">{item.size}</p>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 shrink-0">
                      {formatPKR(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Discount Code Input */}
              <div className="pt-2">
                {appliedCoupon ? (
                  <div className="p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
                      <div>
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {appliedCoupon.code}
                        </span>
                        <span className="text-[11px] text-neutral-500 block">
                          {appliedCoupon.description}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[11px] text-red-600 hover:underline font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Discount code"
                      className="flex-1 h-11 px-3.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 dark:focus:border-white transition uppercase"
                    />
                    <button
                      type="submit"
                      disabled={validatingCoupon || !couponInput.trim()}
                      className="h-11 px-5 rounded-lg bg-neutral-200/80 hover:bg-neutral-300/80 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-sm font-medium transition disabled:opacity-40 cursor-pointer"
                    >
                      {validatingCoupon ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Apply"
                      )}
                    </button>
                  </form>
                )}
              </div>

              {/* Financial Breakdown */}
              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-3 text-sm">
                <div className="flex justify-between items-center text-neutral-600 dark:text-neutral-400">
                  <span>Subtotal</span>
                  <span className="text-neutral-900 dark:text-neutral-100 font-medium">
                    {formatPKR(quote.subtotal || cartSubtotal)}
                  </span>
                </div>

                <div className="flex justify-between items-start text-neutral-600 dark:text-neutral-400">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <span>Shipping</span>
                      <div
                        className="cursor-help"
                        title="Free express courier delivery across all Pakistan districts on qualifying orders"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
                      </div>
                    </div>
                    {quote.shippingFee === 0 && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <Tag className="w-3 h-3" /> FREE DELIVERY
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    {quote.shippingFee === 0 ? (
                      <div className="flex items-center gap-1.5">
                        {quote.freeShippingQualified && (
                          <span className="text-xs line-through text-neutral-400">
                            {formatPKR(quote.originalShippingFee || 250)}
                          </span>
                        )}
                        <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          FREE
                        </span>
                      </div>
                    ) : (
                      <span className="text-neutral-900 dark:text-neutral-100 font-medium">
                        {formatPKR(quote.shippingFee)}
                      </span>
                    )}
                  </div>
                </div>

                {quote.discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5" /> Coupon Discount
                    </span>
                    <span>- {formatPKR(quote.discountAmount)}</span>
                  </div>
                )}

                <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 flex justify-between items-baseline">
                  <span className="text-sm font-normal text-neutral-600 dark:text-neutral-400">
                    Total
                  </span>
                  <div className="text-right">
                    <span className="text-xs text-neutral-500 mr-2 font-normal">PKR</span>
                    <span className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                      {formatPKR(quote.totalAmount || cartSubtotal)}
                    </span>
                  </div>
                </div>

                {/* TOTAL SAVINGS line matching reference screenshot */}
                {totalSavings > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 pt-1">
                    <Tag className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="font-semibold tracking-wide text-neutral-700 dark:text-neutral-300">
                      TOTAL SAVINGS
                    </span>
                    <span className="font-bold text-neutral-900 dark:text-neutral-100">
                      {formatPKR(totalSavings)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
