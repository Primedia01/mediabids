import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import AuctionCard from "@/components/auction/AuctionCard";
import BidModal from "@/components/auction/BidModal";
import NotificationToast from "@/components/NotificationToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { Filter, Search } from "lucide-react";
import { AuctionWithInventory } from "@shared/schema";

export default function Auctions() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [selectedAuction, setSelectedAuction] = useState<AuctionWithInventory | null>(null);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [sortBy, setSortBy] = useState("endTime");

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

  const { data: auctions = [] } = useQuery({
    queryKey: ['/api/auctions'],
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

  // Filter and sort auctions
  const filteredAuctions = auctions
    .filter((auction: AuctionWithInventory) => {
      const matchesSearch = auction.inventory.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           auction.inventory.platformName?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFormat = formatFilter === "all" || auction.inventory.format === formatFilter;
      return matchesSearch && matchesFormat;
    })
    .sort((a: AuctionWithInventory, b: AuctionWithInventory) => {
      switch (sortBy) {
        case "endTime":
          return new Date(a.endTime).getTime() - new Date(b.endTime).getTime();
        case "currentBid":
          return parseFloat(b.currentHighestBid || "0") - parseFloat(a.currentHighestBid || "0");
        case "bidders":
          return (b.totalBidders || 0) - (a.totalBidders || 0);
        default:
          return 0;
      }
    });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <NotificationToast />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>All Auctions</CardTitle>
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search auctions..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64"
                      data-testid="input-search"
                    />
                  </div>
                  
                  <Select value={formatFilter} onValueChange={setFormatFilter}>
                    <SelectTrigger className="w-48" data-testid="select-format-filter">
                      <SelectValue placeholder="All Formats" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Formats</SelectItem>
                      <SelectItem value="banner">Banner Ads</SelectItem>
                      <SelectItem value="video">Video Ads</SelectItem>
                      <SelectItem value="mobile">Mobile Ads</SelectItem>
                      <SelectItem value="display">Display Ads</SelectItem>
                      <SelectItem value="native">Native Ads</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-48" data-testid="select-sort">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="endTime">Ending Soon</SelectItem>
                      <SelectItem value="currentBid">Highest Bid</SelectItem>
                      <SelectItem value="bidders">Most Bidders</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button variant="outline" data-testid="button-filter">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredAuctions.length > 0 ? (
                <div className="space-y-4">
                  {filteredAuctions.map((auction: AuctionWithInventory) => (
                    <AuctionCard
                      key={auction.id}
                      auction={auction}
                      onBid={handleBid}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="text-muted-foreground text-lg mb-2">
                    No auctions found
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Try adjusting your search or filter criteria
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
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
