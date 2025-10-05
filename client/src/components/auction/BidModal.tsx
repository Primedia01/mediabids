import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuctionWithInventory } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface BidModalProps {
  auction: AuctionWithInventory | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function BidModal({ auction, isOpen, onClose }: BidModalProps) {
  const [bidAmount, setBidAmount] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const placeBidMutation = useMutation({
    mutationFn: async (data: { auctionId: string; amount: number }) => {
      await apiRequest("POST", "/api/bids", data);
    },
    onSuccess: () => {
      toast({
        title: "Bid Placed",
        description: `Your bid of R${bidAmount} has been placed successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auctions"] });
      onClose();
      setBidAmount("");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      
      toast({
        title: "Bid Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!auction) return null;

  const currentBid = parseFloat(auction.currentHighestBid || "0");
  const reservePrice = parseFloat(auction.inventory.reservePrice);
  const minimumBid = Math.max(currentBid + 0.01, reservePrice);
  const userBid = auction.userBid ? parseFloat(auction.userBid.amount) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(bidAmount);
    
    if (amount < minimumBid) {
      toast({
        title: "Invalid Bid",
        description: `Bid must be at least R${minimumBid.toFixed(2)}`,
        variant: "destructive",
      });
      return;
    }

    placeBidMutation.mutate({
      auctionId: auction.id,
      amount,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-bid">
        <DialogHeader>
          <DialogTitle>Place Bid</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-muted rounded-lg p-4">
            <h3 className="font-medium text-foreground mb-2" data-testid="text-auction-title">
              {auction.inventory.title}
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Format</p>
                <p className="font-medium capitalize" data-testid="text-format">
                  {auction.inventory.format}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Dimensions</p>
                <p className="font-medium" data-testid="text-dimensions">
                  {auction.inventory.dimensions}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Reserve Price</p>
                <p className="font-medium" data-testid="text-reserve-price">
                  R{reservePrice.toLocaleString('en-ZA')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Current Bid</p>
                <p className="font-medium" data-testid="text-current-bid">
                  R{currentBid > 0 ? currentBid.toLocaleString('en-ZA') : reservePrice.toLocaleString('en-ZA')}
                </p>
              </div>
            </div>
            {userBid > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-muted-foreground text-sm">Your Current Bid</p>
                <p className="font-medium text-accent" data-testid="text-user-current-bid">
                  R{userBid.toLocaleString('en-ZA')}
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="bidAmount">Bid Amount</Label>
              <Input
                id="bidAmount"
                type="number"
                step="0.01"
                min={minimumBid}
                placeholder={`Minimum: R${minimumBid.toFixed(2)}`}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                required
                data-testid="input-bid-amount"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Minimum bid: R${minimumBid.toFixed(2)}
              </p>
            </div>

            <div className="flex space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={placeBidMutation.isPending}
                className="flex-1"
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={placeBidMutation.isPending || !bidAmount}
                className="flex-1"
                data-testid="button-place-bid"
              >
                {placeBidMutation.isPending ? "Placing Bid..." : "Place Bid"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
