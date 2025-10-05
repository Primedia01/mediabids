import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function PaymentSuccessPage() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split('?')[1]);
  const paymentId = params.get('payment_id');

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card className="border-green-500">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl">Payment Successful!</CardTitle>
          <CardDescription>
            Your payment has been processed successfully
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-center text-muted-foreground">
              Thank you for your payment. You will receive a confirmation email shortly.
            </p>
            {paymentId && (
              <p className="text-xs text-center text-muted-foreground mt-2" data-testid="text-payment-id">
                Payment ID: {paymentId}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Link href="/dashboard">
              <Button className="w-full" size="lg" data-testid="button-view-dashboard">
                View Dashboard
              </Button>
            </Link>
            <Link href="/auctions">
              <Button variant="outline" className="w-full" data-testid="button-browse-auctions">
                Browse More Auctions
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
