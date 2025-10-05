import { useEffect } from "react";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function NotificationToast() {
  const { user } = useAuth();
  const { subscribe, subscribeToUser } = useWebSocket();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;

    // Subscribe to user-specific updates
    subscribeToUser(user.id);

    // Handle bid updates
    subscribe('bid_update', (data) => {
      toast({
        title: "Bid Update",
        description: `New bid of $${data.amount} placed on auction`,
      });
    });

    // Handle auction end
    subscribe('auction_ended', (data) => {
      toast({
        title: "Auction Ended",
        description: "An auction you were participating in has ended",
      });
    });

    // Handle outbid notifications
    subscribe('outbid', (data) => {
      toast({
        title: "You've been outbid!",
        description: data.message,
        variant: "destructive",
      });
    });

  }, [user, subscribe, subscribeToUser, toast]);

  return null; // This component doesn't render anything, just handles notifications
}
