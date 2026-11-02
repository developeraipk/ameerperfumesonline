"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { formatPKR, formatDate } from "@/lib/format";
import { Search, ExternalLink, User } from "lucide-react";

export interface AdminCustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string | Date;
  totalOrders: number;
  totalSpend: number;
  location: string;
}

interface CustomerListTableProps {
  initialCustomers: AdminCustomerItem[];
}

export function CustomerListTable({ initialCustomers }: CustomerListTableProps) {
  const [customers] = useState(initialCustomers);
  const [search, setSearch] = useState("");

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      search === "" ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone && c.phone.includes(q)) ||
      c.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <div className="flex items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patron name, email, phone..."
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4">Patron Name</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">Primary Region</th>
                <th className="py-3 px-4">Total Orders</th>
                <th className="py-3 px-4">Lifetime Spend</th>
                <th className="py-3 px-4">Patron Since</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    <User className="w-6 h-6 mx-auto mb-2 opacity-30" />
                    No registered patrons found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-warm/40 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="font-serif font-medium text-foreground hover:text-gold-dark hover:underline text-sm block"
                      >
                        {c.name}
                      </Link>
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-foreground block">{c.email}</span>
                      <span className="text-[11px] text-muted-foreground block">
                        {c.phone || "No phone on file"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-muted-foreground">{c.location}</td>

                    <td className="py-3 px-4 font-semibold text-foreground">
                      {c.totalOrders} order{c.totalOrders !== 1 ? "s" : ""}
                    </td>

                    <td className="py-3 px-4 font-serif font-semibold text-gold-dark">
                      {formatPKR(c.totalSpend)}
                    </td>

                    <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                      {formatDate(c.createdAt)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        title="View Full Profile"
                        className="p-1.5 text-muted-foreground hover:text-gold-dark hover:bg-muted rounded inline-flex transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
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
