import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertBidSchema, insertAuctionSchema, insertMediaInventorySchema, insertPaymentSchema } from "@shared/schema";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { createPayFastService } from "./payfast";
import crypto from 'crypto';

interface WebSocketClient extends WebSocket {
  userId?: string;
  auctionId?: string;
}

// Admin/Super Admin middleware
const isAdmin = async (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  const userId = req.user.claims.sub;
  const user = await storage.getUser(userId);
  
  if (user?.role !== 'admin' && user?.role !== 'super_admin') {
    return res.status(403).json({ message: "Access denied. Admin role required." });
  }
  
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User routes
  app.get('/api/users/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserBidStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  // Admin revenue stats
  app.get('/api/admin/revenue', isAdmin, async (req: any, res) => {
    try {
      const revenueStats = await storage.getRevenueStats();
      res.json(revenueStats);
    } catch (error) {
      console.error("Error fetching revenue stats:", error);
      res.status(500).json({ message: "Failed to fetch revenue stats" });
    }
  });

  app.get('/api/users/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch('/api/notifications/:id/read', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationAsRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.get('/api/users/won-auctions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wonAuctions = await storage.getUserWonAuctions(userId);
      res.json(wonAuctions);
    } catch (error) {
      console.error("Error fetching won auctions:", error);
      res.status(500).json({ message: "Failed to fetch won auctions" });
    }
  });

  // User management routes (Super Admin only)
  app.get('/api/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied. Only super administrators can view users." });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch('/api/users/:id/role', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied. Only super administrators can update user roles." });
      }

      const { id } = req.params;
      const { role } = req.body;

      // Validate role
      if (!['bidder', 'admin', 'super_admin'].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Must be 'bidder', 'admin', or 'super_admin'." });
      }

      const updatedUser = await storage.updateUserRole(id, role);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // Media Inventory routes
  app.get('/api/inventory', async (req, res) => {
    try {
      const inventory = await storage.getAllMediaInventory();
      res.json(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post('/api/inventory', isAuthenticated, async (req: any, res) => {
    try {
      // Check if user has admin role
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (user.role !== 'admin' && user.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied. Only administrators can create inventory." });
      }
      
      const validatedData = insertMediaInventorySchema.parse(req.body);
      const inventory = await storage.createMediaInventory(validatedData);
      res.status(201).json(inventory);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid inventory data", errors: error.errors });
      }
      console.error("Error creating inventory:", error);
      res.status(500).json({ message: "Failed to create inventory" });
    }
  });

  // Auction routes
  app.get('/api/auctions', async (req, res) => {
    try {
      const auctions = await storage.getActiveAuctions();
      
      // Add user bids if authenticated
      if (req.isAuthenticated?.()) {
        const userId = (req.user as any).claims.sub;
        for (const auction of auctions) {
          const userBid = await storage.getUserBidForAuction(userId, auction.id);
          if (userBid) {
            (auction as any).userBid = userBid;
          }
        }
      }
      
      res.json(auctions);
    } catch (error) {
      console.error("Error fetching auctions:", error);
      res.status(500).json({ message: "Failed to fetch auctions" });
    }
  });

  app.get('/api/auctions/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const auction = await storage.getAuctionWithDetails(id);
      
      if (!auction) {
        return res.status(404).json({ message: "Auction not found" });
      }

      // Add user bid if authenticated
      if (req.isAuthenticated?.()) {
        const userId = (req.user as any).claims.sub;
        const userBid = await storage.getUserBidForAuction(userId, auction.id);
        if (userBid) {
          (auction as any).userBid = userBid;
        }
      }
      
      res.json(auction);
    } catch (error) {
      console.error("Error fetching auction:", error);
      res.status(500).json({ message: "Failed to fetch auction" });
    }
  });

  app.post('/api/auctions', isAuthenticated, async (req: any, res) => {
    try {
      // Check if user has admin role
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (user.role !== 'admin' && user.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied. Only administrators can create auctions." });
      }
      
      // Create a stricter schema for auction creation that only validates client-controlled fields
      const createAuctionSchema = z.object({
        inventoryId: z.string(),
        endTime: z.string().or(z.date()).transform((val) => {
          if (typeof val === 'string') {
            const date = new Date(val);
            if (isNaN(date.getTime())) {
              throw new Error('Invalid date format');
            }
            return date;
          }
          return val;
        }).refine((date) => {
          const now = new Date();
          const minTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
          const maxTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
          return date >= minTime && date <= maxTime;
        }, {
          message: "Auction end time must be between 1 hour and 30 days from now"
        })
      });

      const validatedData = createAuctionSchema.parse(req.body);
      
      // Create the full auction object with server-managed defaults
      const auctionData = {
        inventoryId: validatedData.inventoryId,
        endTime: validatedData.endTime,
        startTime: new Date(), // Set startTime to now
        status: 'active' as const,
        currentHighestBid: null,
        winningBidId: null,
        totalBidders: 0,
      };

      const auction = await storage.createAuction(auctionData);
      res.status(201).json(auction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid auction data", errors: error.errors });
      }
      console.error("Error creating auction:", error);
      res.status(500).json({ message: "Failed to create auction" });
    }
  });

  // Bid routes
  app.post('/api/bids', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertBidSchema.parse({
        ...req.body,
        userId,
      });

      // Check if auction exists and is active
      const auction = await storage.getAuctionWithDetails(validatedData.auctionId);
      if (!auction) {
        return res.status(404).json({ message: "Auction not found" });
      }

      if (auction.status !== 'active' || new Date() > auction.endTime) {
        return res.status(400).json({ message: "Auction is not active" });
      }

      // Check if bid amount is higher than current highest bid
      const currentHighest = parseFloat(auction.currentHighestBid || "0");
      if (validatedData.amount <= currentHighest) {
        return res.status(400).json({ 
          message: `Bid must be higher than current highest bid of R${currentHighest}` 
        });
      }

      // Check if bid meets reserve price
      const reservePrice = parseFloat(auction.inventory.reservePrice);
      if (validatedData.amount < reservePrice) {
        return res.status(400).json({ 
          message: `Bid must meet reserve price of R${reservePrice}` 
        });
      }

      const bid = await storage.createBid(validatedData);

      // Create notification for the bid
      await storage.createNotification({
        userId,
        title: "Bid Placed",
        message: `Your bid of R${validatedData.amount} has been placed on ${auction.inventory.title}`,
        type: "bid_placed",
        relatedAuctionId: validatedData.auctionId,
      });

      // Notify previous highest bidder they've been outbid
      if (auction.winningBidId && auction.bids.length > 0) {
        const previousWinner = auction.bids.find(b => b.id === auction.winningBidId);
        if (previousWinner && previousWinner.userId !== userId) {
          await storage.createNotification({
            userId: previousWinner.userId,
            title: "Outbid",
            message: `You have been outbid on ${auction.inventory.title}. Current bid: R${validatedData.amount}`,
            type: "outbid",
            relatedAuctionId: validatedData.auctionId,
          });
        }
      }

      // Broadcast bid update via WebSocket
      wss.clients.forEach((client: WebSocketClient) => {
        if (client.readyState === WebSocket.OPEN && 
            (client.auctionId === validatedData.auctionId || !client.auctionId)) {
          client.send(JSON.stringify({
            type: 'bid_update',
            auctionId: validatedData.auctionId,
            amount: validatedData.amount,
            bidderCount: (auction.totalBidders || 0) + 1,
            timestamp: new Date().toISOString(),
          }));
        }
      });

      res.status(201).json(bid);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid bid data", errors: error.errors });
      }
      console.error("Error creating bid:", error);
      res.status(500).json({ message: "Failed to create bid" });
    }
  });

  app.get('/api/bids/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const bids = await storage.getUserBids(userId);
      res.json(bids);
    } catch (error) {
      console.error("Error fetching user bids:", error);
      res.status(500).json({ message: "Failed to fetch user bids" });
    }
  });

  // Object Storage routes for image uploads
  app.get("/objects/:objectPath(*)", async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/inventory-images", isAuthenticated, async (req: any, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      
      // Validate that the URL is from our object storage
      const normalizedPath = objectStorageService.normalizeObjectEntityPath(req.body.imageURL);
      if (!normalizedPath.startsWith("/objects/")) {
        return res.status(400).json({ 
          error: "Invalid image URL: must be from the object storage upload endpoint" 
        });
      }
      
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting inventory image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Payment routes
  app.post('/api/payments/initiate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { auctionId } = req.body;

      if (!auctionId) {
        return res.status(400).json({ message: "Auction ID is required" });
      }

      // Get auction details
      const auction = await storage.getAuctionWithDetails(auctionId);
      if (!auction) {
        return res.status(404).json({ message: "Auction not found" });
      }

      // Verify user won the auction
      if (!auction.winningBidId) {
        return res.status(400).json({ message: "This auction has no winner" });
      }

      const winningBid = auction.bids.find(b => b.id === auction.winningBidId);
      if (!winningBid || winningBid.userId !== userId) {
        return res.status(403).json({ message: "You did not win this auction" });
      }

      // Check if payment already exists
      const existingPayment = await storage.getPaymentByAuction(auctionId);
      if (existingPayment && existingPayment.status === 'completed') {
        return res.status(400).json({ message: "This auction has already been paid for" });
      }

      const payFastService = createPayFastService();
      const merchantPaymentId = payFastService.generateMerchantPaymentId(auctionId, userId);

      // Create payment record
      const payment = await storage.createPayment({
        userId,
        auctionId,
        amount: auction.currentHighestBid || '0',
        status: 'pending',
        merchantPaymentId,
      });

      // Get user details
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Prepare PayFast payment data
      const domain = process.env.REPLIT_DEV_DOMAIN || 'localhost:5000';
      const baseUrl = domain.startsWith('localhost') 
        ? `http://${domain}`
        : `https://${domain}`;

      const paymentData = payFastService.preparePaymentData({
        merchant_id: '',
        merchant_key: '',
        return_url: `${baseUrl}/payment-success?payment_id=${payment.id}`,
        cancel_url: `${baseUrl}/payment-cancelled?payment_id=${payment.id}`,
        notify_url: `${baseUrl}/api/payments/payfast/notify`,
        name_first: user.firstName || 'Bidder',
        ...(user.lastName && { name_last: user.lastName }),
        email_address: user.email || 'noreply@example.com',
        m_payment_id: merchantPaymentId,
        amount: auction.currentHighestBid || '0',
        item_name: auction.inventory.title,
        item_description: `Payment for winning auction: ${auction.inventory.title}`,
      });

      res.json({
        paymentId: payment.id,
        payFastUrl: payFastService.getPaymentUrl(),
        paymentData,
      });
    } catch (error) {
      console.error("Error initiating payment:", error);
      res.status(500).json({ message: "Failed to initiate payment" });
    }
  });

  app.post('/api/payments/payfast/notify', async (req, res) => {
    try {
      const payFastData = req.body;
      const payFastService = createPayFastService();
      const isProduction = process.env.NODE_ENV === 'production';

      // Validate PayFast IP addresses in production
      if (isProduction) {
        const validIPs = [
          '197.97.145.144',
          '197.97.145.145',
          '197.97.145.146',
          '197.97.145.147',
          '41.74.179.194',
          '41.74.179.195',
          '41.74.179.196',
          '41.74.179.197'
        ];
        
        const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress;
        if (clientIp && !validIPs.includes(clientIp)) {
          console.error(`Invalid PayFast IP: ${clientIp}`);
          return res.status(403).send('Invalid source IP');
        }
      }
      
      // Validate signature
      const receivedSignature = payFastData.signature;
      if (!receivedSignature) {
        console.error('Missing PayFast signature');
        return res.status(400).send('Missing signature');
      }
      
      delete payFastData.signature;

      if (!payFastService.validateSignature(payFastData, receivedSignature)) {
        console.error('Invalid PayFast signature');
        return res.status(400).send('Invalid signature');
      }

      // Find payment by merchant payment ID
      const payment = await storage.getPaymentByMerchantId(payFastData.m_payment_id);
      if (!payment) {
        console.error('Payment not found:', payFastData.m_payment_id);
        return res.status(404).send('Payment not found');
      }

      // Verify amount matches (convert to decimal for comparison)
      const expectedAmount = parseFloat(payment.amount);
      const receivedAmount = parseFloat(payFastData.amount_gross || payFastData.amount);
      
      if (Math.abs(expectedAmount - receivedAmount) > 0.01) {
        console.error(`Amount mismatch: expected ${expectedAmount}, received ${receivedAmount}`);
        return res.status(400).send('Amount mismatch');
      }

      // Verify merchant_id matches
      if (isProduction && payFastData.merchant_id !== payFastService.getMerchantId()) {
        console.error('Merchant ID mismatch');
        return res.status(400).send('Merchant ID mismatch');
      }

      // Update payment status based on PayFast response
      const paymentStatus = payFastData.payment_status;
      let newStatus: 'completed' | 'failed' | 'pending' = 'pending';

      if (paymentStatus === 'COMPLETE') {
        newStatus = 'completed';
      } else if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
        newStatus = 'failed';
      }

      await storage.updatePaymentStatus(payment.id, newStatus, {
        payfastPaymentId: payFastData.pf_payment_id,
        payfastPaymentStatus: paymentStatus,
      });

      console.log(`Payment ${payment.id} updated to ${newStatus}`);
      res.status(200).send('OK');
    } catch (error) {
      console.error("Error processing PayFast notification:", error);
      res.status(500).send('Internal server error');
    }
  });

  app.get('/api/payments/auction/:auctionId', isAuthenticated, async (req: any, res) => {
    try {
      const { auctionId } = req.params;
      const userId = req.user.claims.sub;
      
      const payment = await storage.getPaymentByAuction(auctionId);
      
      if (!payment) {
        return res.status(404).json({ message: "No payment found for this auction" });
      }

      // Verify ownership or admin/super_admin role
      const user = await storage.getUser(userId);
      const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
      
      if (payment.userId !== userId && !isAdmin) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(payment);
    } catch (error) {
      console.error("Error fetching payment:", error);
      res.status(500).json({ message: "Failed to fetch payment" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  wss.on('connection', (ws: WebSocketClient, req) => {
    console.log('WebSocket client connected');

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'subscribe_auction') {
          ws.auctionId = data.auctionId;
        } else if (data.type === 'subscribe_user') {
          ws.userId = data.userId;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connection_established',
      timestamp: new Date().toISOString(),
    }));
  });

  // Auction end checker (runs every minute)
  setInterval(async () => {
    try {
      const activeAuctions = await storage.getActiveAuctions();
      const now = new Date();
      
      for (const auction of activeAuctions) {
        if (now > auction.endTime) {
          await storage.updateAuctionStatus(auction.id, 'completed');
          
          // Determine winner and update bid statuses
          if (auction.winningBidId) {
            await storage.updateBidStatus(auction.winningBidId, 'won');
            
            // Get all bids for this auction
            const auctionBids = await storage.getAuctionBids(auction.id);
            let winnerNotified = false;
            
            for (const bid of auctionBids) {
              if (bid.id !== auction.winningBidId) {
                await storage.updateBidStatus(bid.id, 'lost');
                
                // Notify losing bidder
                try {
                  await storage.createNotification({
                    userId: bid.userId,
                    title: "Auction Lost",
                    message: `You did not win the auction for ${auction.inventory.title}`,
                    type: "auction_lost",
                    relatedAuctionId: auction.id,
                  });
                  console.log(`Sent auction lost notification to user ${bid.userId} for auction ${auction.id}`);
                } catch (error) {
                  console.error(`Failed to send auction lost notification to user ${bid.userId}:`, error);
                }
              } else {
                // Notify winning bidder
                try {
                  await storage.createNotification({
                    userId: bid.userId,
                    title: "Auction Won!",
                    message: `Congratulations! You won the auction for ${auction.inventory.title} with a bid of R${bid.amount}`,
                    type: "auction_won",
                    relatedAuctionId: auction.id,
                  });
                  winnerNotified = true;
                  console.log(`Sent auction won notification to user ${bid.userId} for auction ${auction.id}`);
                } catch (error) {
                  console.error(`Failed to send auction won notification to user ${bid.userId}:`, error);
                }
              }
            }
            
            // Safety check: if winner wasn't notified, find the winning bid directly and notify
            if (!winnerNotified && auction.winningBidId) {
              console.warn(`Winner notification not sent during auction end. Attempting direct notification for winning bid ${auction.winningBidId}`);
              const winningBid = auctionBids.find(b => b.id === auction.winningBidId);
              if (winningBid) {
                try {
                  await storage.createNotification({
                    userId: winningBid.userId,
                    title: "Auction Won!",
                    message: `Congratulations! You won the auction for ${auction.inventory.title} with a bid of R${winningBid.amount}`,
                    type: "auction_won",
                    relatedAuctionId: auction.id,
                  });
                  console.log(`Successfully sent delayed auction won notification to user ${winningBid.userId}`);
                } catch (error) {
                  console.error(`Failed to send delayed winner notification:`, error);
                }
              } else {
                console.error(`Could not find winning bid ${auction.winningBidId} in auction bids for auction ${auction.id}`);
              }
            }
            
            // Notify all admins and super admins about the auction winner
            const winningBid = auctionBids.find(b => b.id === auction.winningBidId);
            if (winningBid) {
              try {
                const adminUsers = await storage.getAdminUsers();
                for (const admin of adminUsers) {
                  await storage.createNotification({
                    userId: admin.id,
                    title: "Auction Won - Admin Notification",
                    message: `${winningBid.user.firstName} ${winningBid.user.lastName} (${winningBid.user.email}) won the auction for "${auction.inventory.title}" with a bid of R${winningBid.amount}. Auction ID: ${auction.id}`,
                    type: "auction_won",
                    relatedAuctionId: auction.id,
                  });
                }
                console.log(`Notified ${adminUsers.length} admin(s) about auction ${auction.id} winner`);
              } catch (error) {
                console.error(`Failed to notify admins about auction winner:`, error);
              }
            }
          }

          // Broadcast auction end
          wss.clients.forEach((client: WebSocketClient) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'auction_ended',
                auctionId: auction.id,
                winningBidId: auction.winningBidId,
                timestamp: new Date().toISOString(),
              }));
            }
          });
        }
      }
    } catch (error) {
      console.error('Error in auction end checker:', error);
    }
  }, 60000); // Check every minute

  // Voice Assistant route
  app.post('/api/voice-assistant', isAuthenticated, async (req: any, res) => {
    try {
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ message: "Voice assistant is not configured. OpenAI API key is missing." });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { query } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Query is required and must be a string" });
      }

      // Get active auctions with inventory details
      const activeAuctions = await storage.getActiveAuctions();

      // Build context for OpenAI
      const auctionContext = activeAuctions.map(auction => {
        const inv = auction.inventory;
        const endTime = new Date(auction.endTime);
        const now = new Date();
        const hoursRemaining = Math.max(0, Math.floor((endTime.getTime() - now.getTime()) / (1000 * 60 * 60)));
        
        return {
          name: inv.title,
          location: `${inv.town || 'N/A'}, ${inv.province || 'N/A'}${inv.mallName ? ` (${inv.mallName})` : ''}`,
          price: `R${auction.currentHighestBid || inv.reservePrice}`,
          reservePrice: `R${inv.reservePrice}`,
          timeRemaining: hoursRemaining > 24 ? `${Math.floor(hoursRemaining / 24)} days` : `${hoursRemaining} hours`,
          format: inv.format,
          venue: inv.venueType || 'N/A',
          footTraffic: inv.monthlyFootcount ? `${inv.monthlyFootcount.toLocaleString()} monthly` : 'N/A',
          impressions: inv.monthlyImpacts ? `${inv.monthlyImpacts.toLocaleString()} monthly` : 'N/A',
          audience: inv.primaryAudience || 'N/A',
          auctionId: auction.id,
        };
      });

      // System prompt for the assistant
      const systemPrompt = `You are a Media Bids Bidding Assistant. You help bidders find the best advertising assets based on budget, location, and marketing goals.
You provide clear, concise recommendations. Include auction name, location, price, and time remaining.
Only suggest assets that are live and available.
Respond in friendly, professional South African English.

Available auctions:
${JSON.stringify(auctionContext, null, 2)}

User role: ${user.role}
User balance: R${user.balance}

When suggesting auctions:
- Match budget constraints (e.g., "under R10,000" means price < 10000)
- Match location preferences (city, province, mall name)
- Match goals (e.g., "high foot traffic" → look for high monthly footcount)
- Sort by relevance, then by ending time if multiple matches
- Be conversational and helpful`;

      // Call OpenAI API
      const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: query }
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      if (!openaiResponse.ok) {
        const errorData = await openaiResponse.text();
        console.error('OpenAI API error:', errorData);
        return res.status(500).json({ message: "Failed to get response from AI assistant" });
      }

      const openaiData = await openaiResponse.json();
      const answer = openaiData.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response.";

      // Extract auction IDs mentioned in the response (simple heuristic)
      const suggestedAuctions = activeAuctions.filter(auction => 
        answer.toLowerCase().includes(auction.inventory.title.toLowerCase())
      ).slice(0, 3);

      // Log the interaction
      await storage.createAssistantLog({
        userId,
        query,
        response: answer,
      });

      res.json({
        answer,
        suggestions: suggestedAuctions,
      });
    } catch (error) {
      console.error("Error in voice assistant:", error);
      res.status(500).json({ message: "Failed to process voice assistant query" });
    }
  });

  return httpServer;
}
