import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";
import { Link } from "wouter";

export default function PaymentCancelledPage() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split('?')[1]);
  const paymentId = params.get('payment_id');

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card className="border-red-500">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <XCircle className="h-16 w-16 text-red-500" />
          </div>
          <CardTitle className="text-2xl">Payment Cancelled</CardTitle>
          <CardDescription>
            Your payment was not completed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-center text-muted-foreground">
              No charges were made to your account. You can try again or contact support if you're experiencing issues.
            </p>
            {paymentId && (
              <p className="text-xs text-center text-muted-foreground mt-2" data-testid="text-payment-id">
                Reference: {paymentId}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Link href="/dashboard">
              <Button className="w-full" size="lg" data-testid="button-try-again">
                Try Again
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full" data-testid="button-back-to-dashboard">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
