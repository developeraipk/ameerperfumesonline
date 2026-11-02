"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { formatPKR, formatDate } from "@/lib/format";
import { toast } from "sonner";
import { Search, ExternalLink, Printer } from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

export interface AdminOrderListItem {
  id: string;
  orderNumber: string;
  createdAt: string | Date;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number | { toString(): string };
  trackingNumber?: string | null;
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
  items: {
    id: string;
    productName: string;
    variantSize: string;
    quantity: number;
  }[];
}

interface OrderListTableProps {
  initialOrders: AdminOrderListItem[];
}

export function OrderListTable({ initialOrders }: OrderListTableProps) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Filter orders locally
  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    const matchesPayment = paymentFilter === "ALL" || o.paymentStatus === paymentFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      search === "" ||
      o.orderNumber.toLowerCase().includes(q) ||
      (o.trackingNumber && o.trackingNumber.toLowerCase().includes(q)) ||
      (o.user.name && o.user.name.toLowerCase().includes(q)) ||
      o.user.email.toLowerCase().includes(q) ||
      (o.user.phone && o.user.phone.includes(q));
    return matchesStatus && matchesPayment && matchesSearch;
  });

  const handleQuickStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update status");
      }

      toast.success(`Order transitioned to ${newStatus}.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "SHIPPED":
        return "bg-gold/15 text-gold-dark border-gold/30";
      case "CANCELLED":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      case "PROCESSING":
      case "CONFIRMED":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default:
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    }
  };

  const getPaymentStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case "PAID":
        return "text-emerald-600 bg-emerald-50 border-emerald-200";
      case "FAILED":
        return "text-red-600 bg-red-50 border-red-200";
      default:
        return "text-amber-600 bg-amber-50 border-amber-200";
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-surface-warm p-1 rounded-sm border border-border overflow-x-auto">
          {(["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const).map(
            (s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs uppercase tracking-wider font-medium rounded-sm transition-colors whitespace-nowrap ${
                  statusFilter === s
                    ? "bg-foreground text-background shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {s}
              </button>
            )
          )}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-9 px-2 text-xs uppercase tracking-wider border border-border bg-background rounded-sm focus:outline-none focus:border-gold"
          >
            <option value="ALL">Payment: All</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PENDING">Pending Verification</option>
            <option value="PAID">Paid</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, patron, phone..."
              className="pl-8 h-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4">Order Ref</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Fragrances</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Status & Transition</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-surface-warm/40 transition-colors">
                    {/* Order Reference */}
                    <td className="py-3 px-4">
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="font-semibold text-foreground hover:text-gold-dark hover:underline block"
                      >
                        {ord.orderNumber}
                      </Link>
                      <span className="text-[11px] text-muted-foreground block">
                        {formatDate(ord.createdAt)}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <span className="font-medium text-foreground block">
                        {ord.user.name || "Guest Patron"}
                      </span>
                      <span className="text-[11px] text-muted-foreground block">
                        {ord.user.phone || ord.user.email}
                      </span>
                    </td>

                    {/* Fragrances */}
                    <td className="py-3 px-4 text-muted-foreground">
                      <div className="space-y-0.5">
                        {ord.items.map((i) => (
                          <div key={i.id} className="text-xs">
                            <span className="font-medium text-foreground">{i.productName}</span>{" "}
                            <span className="text-[11px]">
                              ({i.variantSize}) &times; {i.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* Payment */}
                    <td className="py-3 px-4">
                      <span className="font-medium text-foreground block">
                        {ord.paymentMethod}
                      </span>
                      <span
                        className={`inline-block px-1.5 py-0.2 rounded text-[9px] uppercase tracking-wider font-semibold border ${getPaymentStatusBadge(
                          ord.paymentStatus
                        )}`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>

                    {/* Status & Quick Transition */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border ${getOrderStatusBadge(
                            ord.status
                          )}`}
                        >
                          {ord.status}
                        </span>

                        {ord.status !== "CANCELLED" && (
                          <select
                            disabled={updatingId === ord.id}
                            value={ord.status}
                            onChange={(e) =>
                              handleQuickStatusChange(ord.id, e.target.value as OrderStatus)
                            }
                            className="h-7 text-[10px] uppercase tracking-wider border border-border bg-background rounded px-1.5 focus:outline-none focus:border-gold"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="CONFIRMED">Confirm</option>
                            <option value="PROCESSING">Process</option>
                            <option value="SHIPPED">Ship</option>
                            <option value="DELIVERED">Delivered</option>
                          </select>
                        )}
                      </div>
                    </td>

                    {/* Total Amount */}
                    <td className="py-3 px-4 font-serif font-semibold text-foreground">
                      {formatPKR(Number(ord.totalAmount))}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/orders/${ord.id}/invoice`}
                          target="_blank"
                          title="Print Packing Slip / Royal Invoice"
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          title="Full Order Details"
                          className="p-1.5 text-muted-foreground hover:text-gold-dark hover:bg-muted rounded transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
