import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";

export default function AdminCustomersPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Customer Management
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Registered patrons, order history, VIP tiers, and customer service notes
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
            <Users className="w-4 h-4 text-gold" />
            Phase 7 Customer Profiles
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <p>
            Customer lifetime value reporting, order frequency metrics, address registries, and role assignments will be managed here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
