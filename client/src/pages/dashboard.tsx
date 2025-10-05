import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import AuctionCard from "@/components/auction/AuctionCard";
import BidModal from "@/components/auction/BidModal";
import BidPerformanceChart from "@/components/charts/BidPerformanceChart";
import NotificationToast from "@/components/NotificationToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DollarSign, Trophy, Clock, TrendingUp, Check, X, Gavel, Plus, CreditCard } from "lucide-react";
import { AuctionWithInventory, Notification } from "@shared/schema";
import { Link } from "wouter";

export default function Dashboard() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [selectedAuction, setSelectedAuction] = useState<AuctionWithInventory | null>(null);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats } = useQuery<{
    totalSpent: string;
    winRate: number;
    activeBids: number;
    avgCostPerWin: string;
  }>({
    queryKey: ['/api/users/stats'],
    enabled: !!isAuthenticated,
  });

  const { data: auctions = [] } = useQuery<AuctionWithInventory[]>({
    queryKey: ['/api/auctions'],
    enabled: !!isAuthenticated,
  });

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['/api/users/notifications'],
    enabled: !!isAuthenticated,
  });

  const { data: wonAuctions = [] } = useQuery<AuctionWithInventory[]>({
    queryKey: ['/api/users/won-auctions'],
    enabled: !!isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  const handleBid = (auctionId: string) => {
    const auction = auctions.find((a: AuctionWithInventory) => a.id === auctionId);
    if (auction) {
      setSelectedAuction(auction);
      setIsBidModalOpen(true);
    }
  };

  const recentNotifications = notifications.slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <NotificationToast />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card data-testid="card-total-spent">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Spent</p>
                    <p className="text-2xl font-bold text-foreground">
                      R{stats?.totalSpent ? parseFloat(stats.totalSpent).toLocaleString('en-ZA') : '0'}
                    </p>
                    <p className="text-xs text-accent">+12% vs last month</p>
                  </div>
                  <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center">
                    <DollarSign className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-win-rate">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Win Rate</p>
                    <p className="text-2xl font-bold text-foreground">
                      {stats?.winRate || 0}%
                    </p>
                    <p className="text-xs text-accent">+3.2% vs last month</p>
                  </div>
                  <div className="bg-accent/10 text-accent rounded-full w-12 h-12 flex items-center justify-center">
                    <Trophy className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-active-auctions">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Auctions</p>
                    <p className="text-2xl font-bold text-foreground">
                      {auctions.filter((a: AuctionWithInventory) => a.status === 'active').length}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {auctions.filter((a: AuctionWithInventory) => 
                        a.status === 'active' && new Date(a.endTime) < new Date(Date.now() + 3600000)
                      ).length} ending soon
                    </p>
                  </div>
                  <div className="bg-chart-1/10 text-chart-1 rounded-full w-12 h-12 flex items-center justify-center">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-avg-cost">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Avg. Cost per Win</p>
                    <p className="text-2xl font-bold text-foreground">
                      R{stats?.avgCostPerWin ? parseFloat(stats.avgCostPerWin).toLocaleString('en-ZA') : '0'}
                    </p>
                    <p className="text-xs text-destructive">-5.4% vs last month</p>
                  </div>
                  <div className="bg-chart-2/10 text-chart-2 rounded-full w-12 h-12 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Active Auctions */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Active Auctions</CardTitle>
                    <Button variant="ghost" size="sm" data-testid="button-view-all-auctions">
                      View All
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {auctions.slice(0, 3).map((auction: AuctionWithInventory) => (
                      <AuctionCard
                        key={auction.id}
                        auction={auction}
                        onBid={handleBid}
                      />
                    ))}
                    {auctions.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        No active auctions found
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Bid Performance Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Bid Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <BidPerformanceChart />
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentNotifications.map((notification: Notification) => {
                      let icon;
                      let iconColor;
                      
                      switch (notification.type) {
                        case 'auction_won':
                          icon = <Check className="h-4 w-4" />;
                          iconColor = 'bg-accent text-accent-foreground';
                          break;
                        case 'auction_lost':
                        case 'outbid':
                          icon = <X className="h-4 w-4" />;
                          iconColor = 'bg-destructive text-destructive-foreground';
                          break;
                        case 'bid_placed':
                          icon = <Gavel className="h-4 w-4" />;
                          iconColor = 'bg-primary text-primary-foreground';
                          break;
                        default:
                          icon = <Plus className="h-4 w-4" />;
                          iconColor = 'bg-chart-1 text-white';
                      }

                      return (
                        <div key={notification.id} className="flex items-center space-x-3" data-testid={`notification-${notification.id}`}>
                          <div className={`rounded-full w-8 h-8 flex items-center justify-center ${iconColor}`}>
                            {icon}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-foreground">
                              {notification.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {notification.message}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {notification.createdAt && new Date(notification.createdAt).toLocaleString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            })}
                          </p>
                        </div>
                      );
                    })}
                    {recentNotifications.length === 0 && (
                      <div className="text-center py-4 text-muted-foreground">
                        No recent activity
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Won Auctions Section */}
          {wonAuctions.length > 0 && (
            <div className="mt-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-accent" />
                      <CardTitle>Your Won Auctions</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {wonAuctions.map((auction: AuctionWithInventory) => (
                      <div
                        key={auction.id}
                        className="flex items-center justify-between p-4 border border-border rounded-lg bg-accent/5"
                        data-testid={`won-auction-${auction.id}`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Check className="h-4 w-4 text-accent" />
                            <h4 className="font-semibold text-foreground">
                              {auction.inventory.title}
                            </h4>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {auction.inventory.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              Ended: {new Date(auction.endTime).toLocaleDateString('en-ZA', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              Winning Bid: R{parseFloat(auction.currentHighestBid || '0').toLocaleString('en-ZA')}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4 flex flex-col gap-2">
                          <div className="bg-accent/10 text-accent rounded-full px-4 py-2 text-sm font-medium text-center">
                            Won
                          </div>
                          <Link href={`/payment/${auction.id}`}>
                            <Button 
                              size="sm" 
                              className="w-full whitespace-nowrap"
                              data-testid={`button-pay-${auction.id}`}
                            >
                              <CreditCard className="h-4 w-4 mr-1" />
                              Pay Now
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>

      <BidModal
        auction={selectedAuction}
        isOpen={isBidModalOpen}
        onClose={() => {
          setIsBidModalOpen(false);
          setSelectedAuction(null);
        }}
      />
    </div>
  );
}
