import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Monitor, Video, Smartphone, Users, Clock, DollarSign } from "lucide-react";
import { AuctionWithInventory } from "@shared/schema";
import { useState, useEffect } from "react";

interface AuctionCardProps {
  auction: AuctionWithInventory;
  onBid: (auctionId: string) => void;
}

export default function AuctionCard({ auction, onBid }: AuctionCardProps) {
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      const endTime = new Date(auction.endTime).getTime();
      const distance = endTime - now;

      if (distance > 0) {
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        
        setTimeRemaining(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      } else {
        setTimeRemaining('ENDED');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [auction.endTime]);

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'mobile':
        return <Smartphone className="h-5 w-5" />;
      default:
        return <Monitor className="h-5 w-5" />;
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'video':
        return 'bg-accent/10 text-accent';
      case 'mobile':
        return 'bg-chart-1/10 text-chart-1';
      default:
        return 'bg-primary/10 text-primary';
    }
  };

  const currentBid = parseFloat(auction.currentHighestBid || "0");
  const userBid = auction.userBid ? parseFloat(auction.userBid.amount) : 0;
  const isLeading = userBid > 0 && userBid === currentBid;
  const hasUserBid = userBid > 0;

  return (
    <Card className="hover:bg-muted/50 transition-colors" data-testid={`card-auction-${auction.id}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className={`rounded-lg w-10 h-10 flex items-center justify-center ${getFormatColor(auction.inventory.format)}`}>
              {getFormatIcon(auction.inventory.format)}
            </div>
            <div>
              <h3 className="font-medium text-foreground" data-testid="text-auction-title">
                {auction.inventory.title}
              </h3>
              <p className="text-sm text-muted-foreground" data-testid="text-auction-details">
                {auction.inventory.dimensions} • {auction.inventory.estimatedImpressions?.toLocaleString()} impressions
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Time Remaining</p>
            <p
              className={`font-mono font-bold ${
                timeRemaining === 'ENDED' ? 'text-muted-foreground' : 'text-destructive'
              } ${timeRemaining !== 'ENDED' ? 'animate-pulse' : ''}`}
              data-testid="text-time-remaining"
            >
              {timeRemaining}
            </p>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div>
              <p className="text-xs text-muted-foreground">Current Bid</p>
              <p className="font-bold text-foreground" data-testid="text-current-bid">
                R{currentBid > 0 ? currentBid.toLocaleString('en-ZA') : parseFloat(auction.inventory.reservePrice).toLocaleString('en-ZA')}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Your Bid</p>
              <p className={`font-bold ${hasUserBid ? 'text-accent' : 'text-muted-foreground'}`} data-testid="text-user-bid">
                {hasUserBid ? `R${userBid.toLocaleString('en-ZA')}` : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Bidders</p>
              <p className="font-bold text-foreground flex items-center" data-testid="text-bidder-count">
                <Users className="h-3 w-3 mr-1" />
                {auction.totalBidders || 0}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {isLeading && (
              <Badge variant="secondary" className="bg-accent text-accent-foreground">
                Leading
              </Badge>
            )}
            <Button
              onClick={() => onBid(auction.id)}
              disabled={timeRemaining === 'ENDED'}
              data-testid="button-bid"
            >
              {hasUserBid ? 'Increase Bid' : 'Place Bid'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
