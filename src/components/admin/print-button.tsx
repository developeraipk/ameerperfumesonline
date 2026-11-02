"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className="gap-2 text-xs print:hidden"
    >
      <Printer className="w-3.5 h-3.5" />
      Print Official Slip
    </Button>
  );
}
