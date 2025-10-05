import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import BidPerformanceChart from "@/components/charts/BidPerformanceChart";
import NotificationToast from "@/components/NotificationToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Trophy, Target, Users, BadgeDollarSign, Coins } from "lucide-react";
import type { Bid, User } from "@shared/schema";

const spendingData = [
  { month: 'Jan', amount: 4200 },
  { month: 'Feb', amount: 5100 },
  { month: 'Mar', amount: 3800 },
  { month: 'Apr', amount: 6200 },
  { month: 'May', amount: 4900 },
  { month: 'Jun', amount: 5800 },
];

const formatData = [
  { name: 'Display', value: 35, color: 'hsl(var(--primary))' },
  { name: 'Video', value: 28, color: 'hsl(var(--accent))' },
  { name: 'Mobile', value: 22, color: 'hsl(var(--chart-1))' },
  { name: 'Native', value: 15, color: 'hsl(var(--chart-2))' },
];

export default function Analytics() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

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

  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    enabled: !!isAuthenticated,
  });

  const { data: stats } = useQuery({
    queryKey: ['/api/users/stats'],
    enabled: !!isAuthenticated,
  });

  const { data: bids = [] } = useQuery<Bid[]>({
    queryKey: ['/api/bids/user'],
    enabled: !!isAuthenticated,
  });

  const { data: revenueStats } = useQuery<{ totalRevenue: string; potentialRevenue: string }>({
    queryKey: ['/api/admin/revenue'],
    enabled: !!isAuthenticated && (user?.role === 'admin' || user?.role === 'super_admin'),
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

  const totalBids = bids.length;
  const wonBids = bids.filter((bid: any) => bid.status === 'won').length;
  const activeBids = bids.filter((bid: any) => bid.status === 'active').length;
  const avgBidAmount = totalBids > 0 ? 
    bids.reduce((sum: number, bid: any) => sum + parseFloat(bid.amount), 0) / totalBids : 0;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <NotificationToast />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground mb-2">Analytics Dashboard</h1>
            <p className="text-muted-foreground">
              Track your bidding performance and spending insights
            </p>
          </div>

          {/* Key Metrics */}
          <div className={`grid grid-cols-1 md:grid-cols-2 ${user?.role === 'admin' || user?.role === 'super_admin' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-6 mb-8`}>
            <Card data-testid="card-total-bids">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Bids</p>
                    <p className="text-2xl font-bold text-foreground">{totalBids}</p>
                    <div className="flex items-center text-xs text-accent">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +8% vs last month
                    </div>
                  </div>
                  <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center">
                    <Target className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-won-auctions">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Won Auctions</p>
                    <p className="text-2xl font-bold text-foreground">{wonBids}</p>
                    <div className="flex items-center text-xs text-accent">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +12% vs last month
                    </div>
                  </div>
                  <div className="bg-accent/10 text-accent rounded-full w-12 h-12 flex items-center justify-center">
                    <Trophy className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-active-bids">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Bids</p>
                    <p className="text-2xl font-bold text-foreground">{activeBids}</p>
                    <div className="flex items-center text-xs text-destructive">
                      <TrendingDown className="h-3 w-3 mr-1" />
                      -3% vs last month
                    </div>
                  </div>
                  <div className="bg-chart-1/10 text-chart-1 rounded-full w-12 h-12 flex items-center justify-center">
                    <Users className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card data-testid="card-avg-bid">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Avg. Bid Amount</p>
                    <p className="text-2xl font-bold text-foreground">
                      R{avgBidAmount.toLocaleString('en-ZA', {maximumFractionDigits: 0})}
                    </p>
                    <div className="flex items-center text-xs text-accent">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +5% vs last month
                    </div>
                  </div>
                  <div className="bg-chart-2/10 text-chart-2 rounded-full w-12 h-12 flex items-center justify-center">
                    <DollarSign className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Admin Revenue Cards */}
            {(user?.role === 'admin' || user?.role === 'super_admin') && revenueStats && (
              <>
                <Card data-testid="card-total-revenue">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Revenue</p>
                        <p className="text-2xl font-bold text-foreground">
                          R{parseFloat(revenueStats.totalRevenue).toLocaleString('en-ZA', {maximumFractionDigits: 2})}
                        </p>
                        <div className="flex items-center text-xs text-accent">
                          <BadgeDollarSign className="h-3 w-3 mr-1" />
                          From completed auctions
                        </div>
                      </div>
                      <div className="bg-green-500/10 text-green-600 dark:text-green-400 rounded-full w-12 h-12 flex items-center justify-center">
                        <BadgeDollarSign className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-potential-revenue">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Potential Revenue</p>
                        <p className="text-2xl font-bold text-foreground">
                          R{parseFloat(revenueStats.potentialRevenue).toLocaleString('en-ZA', {maximumFractionDigits: 2})}
                        </p>
                        <div className="flex items-center text-xs text-blue-600 dark:text-blue-400">
                          <Coins className="h-3 w-3 mr-1" />
                          From active auctions
                        </div>
                      </div>
                      <div className="bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full w-12 h-12 flex items-center justify-center">
                        <Coins className="h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Spending Over Time */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Spending</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80" data-testid="chart-spending">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="month" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <Bar
                        dataKey="amount"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Ad Format Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Bid Distribution by Format</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80" data-testid="chart-format-distribution">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={formatData}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}%`}
                      >
                        {formatData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bid Performance Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Bid Performance Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <BidPerformanceChart />
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
