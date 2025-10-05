import { Button } from "@/components/ui/button";
import { Plus, Eye, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

export default function Sidebar() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: stats } = useQuery<{
    totalSpent: string;
    winRate: number;
    activeBids: number;
    avgCostPerWin: string;
  }>({
    queryKey: ['/api/users/stats'],
    enabled: !!user,
  });

  return (
    <aside className="w-64 bg-card border-r border-border">
      {user?.role === 'super_admin' && (
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">Administration</h2>
          <Button
            variant="default"
            className="w-full"
            onClick={() => setLocation('/users')}
            data-testid="button-manage-users"
          >
            <Users className="h-4 w-4 mr-2" />
            Manage Users
          </Button>
        </div>
      )}
      
      <div className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="space-y-3">
          <Button
            className="w-full"
            onClick={() => setLocation('/auctions')}
            data-testid="button-place-bid"
          >
            <Plus className="h-4 w-4 mr-2" />
            Place New Bid
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setLocation('/auctions')}
            data-testid="button-browse-inventory"
          >
            <Eye className="h-4 w-4 mr-2" />
            Browse Inventory
          </Button>
        </div>
      </div>
      
      <div className="px-6 pb-6">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
          Account Summary
        </h3>
        <div className="space-y-4">
          <div className="bg-muted rounded-lg p-4">
            <p className="text-xs text-muted-foreground">Available Balance</p>
            <p className="text-lg font-bold text-foreground" data-testid="text-balance">
              R{parseFloat(user?.balance || '0.00').toLocaleString('en-ZA')}
            </p>
          </div>
          <div className="bg-muted rounded-lg p-4">
            <p className="text-xs text-muted-foreground">Active Bids</p>
            <p className="text-lg font-bold text-foreground" data-testid="text-active-bids">
              {stats?.activeBids || 0}
            </p>
          </div>
          <div className="bg-muted rounded-lg p-4">
            <p className="text-xs text-muted-foreground">Win Rate</p>
            <p className="text-lg font-bold text-accent" data-testid="text-win-rate">
              {stats?.winRate || 0}%
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
