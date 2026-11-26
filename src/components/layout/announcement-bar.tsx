import Link from "next/link";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

const getAnnouncementSettings = unstable_cache(
  async () => {
    return prisma.storeSetting.findMany({
      where: {
        key: {
          in: [
            "announcement_bar_enabled",
            "announcement_bar_text",
            "announcement_bar_link",
            "announcement_bar_highlight",
            "free_delivery_nationwide_enabled",
            "free_delivery_nationwide_start_date",
            "free_delivery_nationwide_end_date",
            "free_delivery_nationwide_label",
          ],
        },
      },
    });
  },
  ["announcement-bar-settings-cache"],
  { revalidate: 300, tags: ["announcement-bar", "store-settings"] }
);

export async function AnnouncementBar() {
  let isEnabled = true;
  let text = "Cash on Delivery available nationwide";
  let link = "";
  let highlight = "";

  try {
    const settings = await getAnnouncementSettings();

    const getVal = (key: string, fallback = "") =>
      settings.find((s) => s.key === key)?.value ?? fallback;

    // Check if Nationwide Free Delivery Campaign is actively running
    const isFreeCampaignEnabled = getVal("free_delivery_nationwide_enabled", "false") === "true";
    const freeStart = getVal("free_delivery_nationwide_start_date", "").trim();
    const freeEnd = getVal("free_delivery_nationwide_end_date", "").trim();
    const freeLabel = getVal("free_delivery_nationwide_label", "Free Delivery All Over Pakistan").trim();

    let isFreeCampaignActive = false;
    if (isFreeCampaignEnabled) {
      const now = new Date();
      const startDate = freeStart ? new Date(`${freeStart}T00:00:00`) : null;
      const endDate = freeEnd ? new Date(`${freeEnd}T23:59:59`) : null;
      const afterStart = !startDate || isNaN(startDate.getTime()) || now >= startDate;
      const beforeEnd = !endDate || isNaN(endDate.getTime()) || now <= endDate;
      isFreeCampaignActive = afterStart && beforeEnd;
    }

    if (isFreeCampaignActive) {
      isEnabled = true;
      highlight = "FREE DELIVERY OFFER:";
      text = freeEnd
        ? `${freeLabel} — Valid Until ${freeEnd}`
        : `${freeLabel} On All Orders Across Pakistan`;
      link = "/shop";
    } else {
      isEnabled = getVal("announcement_bar_enabled", "true") !== "false";
      text = getVal("announcement_bar_text", "Cash on Delivery available nationwide");
      link = getVal("announcement_bar_link", "");
      highlight = getVal("announcement_bar_highlight", "");
    }
  } catch (error) {
    console.error("Failed to fetch announcement bar setting:", error);
  }

  if (!isEnabled || !text.trim()) {
    return null;
  }

  const content = (
    <div className="w-full bg-[#0a0a0a] text-white/90 py-2 px-4 text-center text-[10.5px] sm:text-[11px] tracking-[0.2em] uppercase border-b border-white/10 select-none transition-colors group-hover:bg-[#141414]">
      {highlight && (
        <span className="text-gold font-semibold mr-1.5">{highlight}</span>
      )}
      <span>{text}</span>
    </div>
  );

  if (link && link.trim() !== "") {
    return (
      <Link href={link} className="block group focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
