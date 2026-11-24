import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  // Categories section disabled for now
  redirect("/admin/products");
}
