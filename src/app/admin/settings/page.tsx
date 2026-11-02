import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function AdminSettingsPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Store Settings & Configuration
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Shipping rates, free delivery thresholds, Pakistani payment gateways, and store policies
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
            <Settings className="w-4 h-4 text-gold" />
            Phase 7 System Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <p>
            Configure shipping zones (Karachi, Punjab, Nationwide), COD charges, bank transfer account numbers, JazzCash & Easypaisa merchant credentials, and announcement bars.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
