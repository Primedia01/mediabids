import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Auctions from "@/pages/auctions";
import Inventory from "@/pages/inventory";
import Analytics from "@/pages/analytics";
import Users from "@/pages/users";
import Payment from "@/pages/payment";
import PaymentSuccess from "@/pages/payment-success";
import PaymentCancelled from "@/pages/payment-cancelled";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <>
      <Switch>
        {isLoading || !isAuthenticated ? (
          <Route path="/" component={Landing} />
        ) : (
          <>
            <Route path="/" component={Dashboard} />
            <Route path="/auctions" component={Auctions} />
            <Route path="/inventory" component={Inventory} />
            <Route path="/analytics" component={Analytics} />
            <Route path="/users" component={Users} />
            <Route path="/payment/:auctionId" component={Payment} />
            <Route path="/payment-success" component={PaymentSuccess} />
            <Route path="/payment-cancelled" component={PaymentCancelled} />
          </>
        )}
        <Route component={NotFound} />
      </Switch>
      {isAuthenticated && !isLoading && <VoiceAssistant />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
