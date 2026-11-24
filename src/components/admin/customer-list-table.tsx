"use client";

import { useState } from "react";
import Link from "next/link";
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
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="w-full h-10 pl-9 pr-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50/80 dark:bg-neutral-800/40 border-b border-neutral-200 dark:border-neutral-800 uppercase tracking-wider text-[11px] text-neutral-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">City / Region</th>
                <th className="py-3 px-4">Total Orders</th>
                <th className="py-3 px-4">Total Spend</th>
                <th className="py-3 px-4">Customer Since</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    <User className="w-6 h-6 mx-auto mb-2 opacity-30" />
                    No customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/30 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="font-semibold text-neutral-900 dark:text-neutral-100 hover:underline block"
                      >
                        {c.name}
                      </Link>
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-neutral-900 dark:text-neutral-100 block font-medium">
                        {c.email}
                      </span>
                      <span className="text-[11px] text-neutral-500 block">
                        {c.phone || "No phone on file"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">{c.location}</td>

                    <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100">
                      {c.totalOrders} order{c.totalOrders !== 1 ? "s" : ""}
                    </td>

                    <td className="py-3 px-4 font-bold text-neutral-900 dark:text-neutral-100">
                      {formatPKR(c.totalSpend)}
                    </td>

                    <td className="py-3 px-4 text-neutral-500 font-mono text-[11px]">
                      {formatDate(c.createdAt)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        title="View Full Profile"
                        className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg inline-flex transition-colors"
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
