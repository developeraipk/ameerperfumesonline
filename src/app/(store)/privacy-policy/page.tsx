export const metadata = {
  title: "Privacy Policy | Ameer Perfumes",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-8">
      <div className="text-center max-w-xl mx-auto">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Legal & Privacy
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Privacy Policy
        </h1>
      </div>

      <div className="space-y-6 text-xs sm:text-sm text-muted font-light leading-relaxed bg-surface p-8 sm:p-12 border border-border">
        <h2 className="font-serif text-lg text-foreground font-normal">1. Personal Information We Collect</h2>
        <p>
          At Ameer Perfumes, we respect your privacy. When you browse our catalog, register an account, or place an order, we collect essential details such as your name, delivery address in Pakistan, mobile phone number, and email.
        </p>

        <h2 className="font-serif text-lg text-foreground font-normal pt-4">2. Use of Information</h2>
        <p>
          Information is utilized strictly for processing consignments, dispatching courier tracking updates, delivering Cash on Delivery notifications, and personalizing fragrance recommendations. We never sell or lease customer records to third-party telemarketers.
        </p>

        <h2 className="font-serif text-lg text-foreground font-normal pt-4">3. Security</h2>
        <p>
          Your account passwords are encrypted using high-security hashing standards. Data exchanges are protected with SSL/TLS transport layer encryption.
        </p>
      </div>
    </div>
  );
}
