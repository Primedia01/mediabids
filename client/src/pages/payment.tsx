import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { AuctionWithInventory } from "@shared/schema";
import { ArrowLeft, CreditCard, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useRef } from "react";

export default function PaymentPage() {
  const [, params] = useRoute("/payment/:auctionId");
  const auctionId = params?.auctionId;
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const hasSubmitted = useRef(false);

  // Fetch auction details
  const { data: auction, isLoading: auctionLoading } = useQuery<AuctionWithInventory>({
    queryKey: ['/api/auctions', auctionId],
    enabled: !!auctionId,
  });

  // Check if payment exists for this auction
  const { data: existingPayment, isLoading: paymentLoading } = useQuery<any>({
    queryKey: ['/api/payments/auction', auctionId],
    enabled: !!auctionId,
  });

  // Initiate payment mutation
  const { mutate: initiatePayment, data: paymentData, isPending } = useMutation<any>({
    mutationFn: async () => {
      const response = await fetch('/api/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({ auctionId }),
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to initiate payment');
      }
      
      return await response.json();
    },
    onError: (error: any) => {
      toast({
        title: "Payment Error",
        description: error.message || "Failed to initiate payment",
        variant: "destructive",
      });
    },
  });

  // Auto-submit form when payment data is received
  useEffect(() => {
    if (paymentData && !hasSubmitted.current && formRef.current) {
      hasSubmitted.current = true;
      formRef.current.submit();
    }
  }, [paymentData]);

  if (auctionLoading || paymentLoading) {
    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Auction not found</p>
            <Link href="/dashboard">
              <Button className="mt-4" data-testid="button-back-to-dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if payment is already completed
  if (existingPayment?.status === 'completed') {
    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Card className="border-green-500">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-6 w-6 text-green-500" />
              <CardTitle>Payment Complete</CardTitle>
            </div>
            <CardDescription>
              This auction has already been paid for
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard">
              <Button data-testid="button-back-to-dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard">
          <Button variant="ghost" data-testid="button-back">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-6 w-6" />
            Complete Payment
          </CardTitle>
          <CardDescription>
            Pay for your winning bid to secure this advertising space
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Auction Details */}
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg" data-testid="text-inventory-title">{auction.inventory.title}</h3>
              {auction.inventory.description && (
                <p className="text-sm text-muted-foreground mt-1" data-testid="text-inventory-description">
                  {auction.inventory.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Format</p>
                <p className="font-medium capitalize" data-testid="text-format">
                  {auction.inventory.format}
                </p>
              </div>
              {auction.inventory.town && (
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="font-medium" data-testid="text-location">
                    {auction.inventory.town}, {auction.inventory.province}
                  </p>
                </div>
              )}
            </div>

            {/* Payment Amount */}
            <div className="border-t pt-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Total Amount</span>
                <span className="text-2xl font-bold text-primary" data-testid="text-amount">
                  R{parseFloat(auction.currentHighestBid || '0').toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Method Info */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <h4 className="font-semibold text-sm">Payment Methods Accepted</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Credit & Debit Cards</li>
              <li>• Instant EFT</li>
              <li>• SnapScan & Zapper</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">
              Payments are securely processed by PayFast
            </p>
          </div>

          {/* Payment Action */}
          <div className="space-y-3">
            <Button
              onClick={() => initiatePayment()}
              disabled={isPending || !!paymentData}
              className="w-full"
              size="lg"
              data-testid="button-proceed-to-payment"
            >
              <CreditCard className="mr-2 h-5 w-5" />
              {isPending ? "Processing..." : "Proceed to Payment"}
            </Button>

            {existingPayment?.status === 'pending' && (
              <p className="text-sm text-amber-600 text-center">
                You have a pending payment for this auction
              </p>
            )}
          </div>

          {/* Hidden PayFast Form */}
          {paymentData && (
            <form
              ref={formRef}
              action={paymentData.payFastUrl}
              method="POST"
              className="hidden"
            >
              <input type="hidden" name="merchant_id" value={paymentData.paymentData.merchant_id} />
              <input type="hidden" name="merchant_key" value={paymentData.paymentData.merchant_key} />
              <input type="hidden" name="return_url" value={paymentData.paymentData.return_url} />
              <input type="hidden" name="cancel_url" value={paymentData.paymentData.cancel_url} />
              <input type="hidden" name="notify_url" value={paymentData.paymentData.notify_url} />
              <input type="hidden" name="name_first" value={paymentData.paymentData.name_first} />
              {paymentData.paymentData.name_last && (
                <input type="hidden" name="name_last" value={paymentData.paymentData.name_last} />
              )}
              <input type="hidden" name="email_address" value={paymentData.paymentData.email_address} />
              <input type="hidden" name="m_payment_id" value={paymentData.paymentData.m_payment_id} />
              <input type="hidden" name="amount" value={paymentData.paymentData.amount} />
              <input type="hidden" name="item_name" value={paymentData.paymentData.item_name} />
              {paymentData.paymentData.item_description && (
                <input type="hidden" name="item_description" value={paymentData.paymentData.item_description} />
              )}
              <input type="hidden" name="signature" value={paymentData.paymentData.signature} />
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
