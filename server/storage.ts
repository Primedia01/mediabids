import {
  users,
  mediaInventory,
  auctions,
  bids,
  notifications,
  payments,
  assistantLogs,
  type User,
  type UpsertUser,
  type MediaInventory,
  type InsertMediaInventory,
  type Auction,
  type InsertAuction,
  type Bid,
  type InsertBid,
  type Notification,
  type InsertNotification,
  type Payment,
  type InsertPayment,
  type AssistantLog,
  type InsertAssistantLog,
  type AuctionWithInventory,
  type AuctionWithDetails,
  type BidWithUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gt, asc, or, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserBalance(userId: string, amount: string): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: string): Promise<User | undefined>;
  getAdminUsers(): Promise<User[]>;

  // Media Inventory operations
  createMediaInventory(inventory: InsertMediaInventory): Promise<MediaInventory>;
  getAllMediaInventory(): Promise<MediaInventory[]>;
  getMediaInventory(id: string): Promise<MediaInventory | undefined>;

  // Auction operations
  createAuction(auction: InsertAuction): Promise<Auction>;
  getActiveAuctions(): Promise<AuctionWithInventory[]>;
  getAuctionWithDetails(id: string): Promise<AuctionWithDetails | undefined>;
  updateAuctionStatus(id: string, status: 'active' | 'completed' | 'cancelled'): Promise<void>;
  updateAuctionHighestBid(auctionId: string, bidAmount: string, bidId: string): Promise<void>;

  // Bid operations
  createBid(bid: InsertBid): Promise<Bid>;
  getUserBids(userId: string): Promise<Bid[]>;
  getAuctionBids(auctionId: string): Promise<BidWithUser[]>;
  getUserBidForAuction(userId: string, auctionId: string): Promise<Bid | undefined>;
  updateBidStatus(bidId: string, status: 'active' | 'won' | 'lost' | 'cancelled'): Promise<void>;

  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;

  // Analytics operations
  getUserBidStats(userId: string): Promise<{
    totalSpent: string;
    winRate: number;
    activeBids: number;
    avgCostPerWin: string;
  }>;

  // Get won auctions for user
  getUserWonAuctions(userId: string): Promise<AuctionWithInventory[]>;

  // Admin revenue analytics
  getRevenueStats(): Promise<{
    totalRevenue: string;
    potentialRevenue: string;
  }>;

  // Payment operations
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPayment(id: string): Promise<Payment | undefined>;
  getPaymentByMerchantId(merchantPaymentId: string): Promise<Payment | undefined>;
  getPaymentByAuction(auctionId: string): Promise<Payment | undefined>;
  getUserPayments(userId: string): Promise<Payment[]>;
  updatePaymentStatus(id: string, status: 'pending' | 'completed' | 'failed' | 'cancelled', payfastData?: Partial<Payment>): Promise<void>;

  // Assistant Log operations
  createAssistantLog(log: InsertAssistantLog): Promise<AssistantLog>;
  getUserAssistantLogs(userId: string): Promise<AssistantLog[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserBalance(userId: string, amount: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ balance: amount, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUserRole(userId: string, role: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAdminUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(or(
        eq(users.role, 'admin'),
        eq(users.role, 'super_admin')
      ));
  }

  // Media Inventory operations
  async createMediaInventory(inventory: InsertMediaInventory): Promise<MediaInventory> {
    const [item] = await db.insert(mediaInventory).values(inventory).returning();
    return item;
  }

  async getAllMediaInventory(): Promise<MediaInventory[]> {
    return await db.select().from(mediaInventory).where(eq(mediaInventory.isActive, true));
  }

  async getMediaInventory(id: string): Promise<MediaInventory | undefined> {
    const [item] = await db.select().from(mediaInventory).where(eq(mediaInventory.id, id));
    return item;
  }

  // Auction operations
  async createAuction(auction: InsertAuction): Promise<Auction> {
    const [newAuction] = await db.insert(auctions).values(auction).returning();
    return newAuction;
  }

  async getActiveAuctions(): Promise<AuctionWithInventory[]> {
    const result = await db
      .select({
        auction: auctions,
        inventory: mediaInventory,
      })
      .from(auctions)
      .innerJoin(mediaInventory, eq(auctions.inventoryId, mediaInventory.id))
      .where(and(
        eq(auctions.status, 'active'),
        gt(auctions.endTime, new Date())
      ))
      .orderBy(asc(auctions.endTime));

    return result.map(row => ({
      ...row.auction,
      inventory: row.inventory,
    }));
  }

  async getAuctionWithDetails(id: string): Promise<AuctionWithDetails | undefined> {
    const [auction] = await db
      .select({
        auction: auctions,
        inventory: mediaInventory,
      })
      .from(auctions)
      .innerJoin(mediaInventory, eq(auctions.inventoryId, mediaInventory.id))
      .where(eq(auctions.id, id));

    if (!auction) return undefined;

    const auctionBids = await this.getAuctionBids(id);

    return {
      ...auction.auction,
      inventory: auction.inventory,
      bids: auctionBids,
    };
  }

  async updateAuctionStatus(id: string, status: 'active' | 'completed' | 'cancelled'): Promise<void> {
    await db
      .update(auctions)
      .set({ status, updatedAt: new Date() })
      .where(eq(auctions.id, id));
  }

  async updateAuctionHighestBid(auctionId: string, bidAmount: string, bidId: string): Promise<void> {
    await db
      .update(auctions)
      .set({ 
        currentHighestBid: bidAmount,
        winningBidId: bidId,
        updatedAt: new Date() 
      })
      .where(eq(auctions.id, auctionId));
  }

  // Bid operations
  async createBid(bid: InsertBid): Promise<Bid> {
    const [newBid] = await db.insert(bids).values({
      ...bid,
      amount: bid.amount.toString()
    }).returning();
    
    // Update auction with new highest bid
    await this.updateAuctionHighestBid(bid.auctionId, bid.amount.toString(), newBid.id);
    
    // Increment total bidders count
    await db
      .update(auctions)
      .set({ 
        totalBidders: sql`${auctions.totalBidders} + 1`,
        updatedAt: new Date()
      })
      .where(eq(auctions.id, bid.auctionId));

    return newBid;
  }

  async getUserBids(userId: string): Promise<Bid[]> {
    return await db
      .select()
      .from(bids)
      .where(eq(bids.userId, userId))
      .orderBy(desc(bids.createdAt));
  }

  async getAuctionBids(auctionId: string): Promise<BidWithUser[]> {
    const result = await db
      .select({
        bid: bids,
        user: users,
      })
      .from(bids)
      .innerJoin(users, eq(bids.userId, users.id))
      .where(eq(bids.auctionId, auctionId))
      .orderBy(desc(bids.amount));

    return result.map(row => ({
      ...row.bid,
      user: row.user,
    }));
  }

  async getUserBidForAuction(userId: string, auctionId: string): Promise<Bid | undefined> {
    const [bid] = await db
      .select()
      .from(bids)
      .where(and(
        eq(bids.userId, userId),
        eq(bids.auctionId, auctionId),
        eq(bids.status, 'active')
      ))
      .orderBy(desc(bids.amount))
      .limit(1);
    
    return bid;
  }

  async updateBidStatus(bidId: string, status: 'active' | 'won' | 'lost' | 'cancelled'): Promise<void> {
    await db
      .update(bids)
      .set({ status, updatedAt: new Date() })
      .where(eq(bids.id, bidId));
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));
  }

  // Analytics operations
  async getUserBidStats(userId: string): Promise<{
    totalSpent: string;
    winRate: number;
    activeBids: number;
    avgCostPerWin: string;
  }> {
    const [wonBidsStats] = await db
      .select({
        totalSpent: sql<string>`COALESCE(SUM(${bids.amount}), 0)`,
        totalWon: sql<number>`COUNT(*)`,
      })
      .from(bids)
      .where(and(
        eq(bids.userId, userId),
        eq(bids.status, 'won')
      ));

    const [totalBidsCount] = await db
      .select({
        count: sql<number>`COUNT(*)`,
      })
      .from(bids)
      .where(eq(bids.userId, userId));

    const [activeBidsCount] = await db
      .select({
        count: sql<number>`COUNT(*)`,
      })
      .from(bids)
      .where(and(
        eq(bids.userId, userId),
        eq(bids.status, 'active')
      ));

    const winRate = totalBidsCount.count > 0 ? (wonBidsStats.totalWon / totalBidsCount.count) * 100 : 0;
    const avgCostPerWin = wonBidsStats.totalWon > 0 ? 
      (parseFloat(wonBidsStats.totalSpent) / wonBidsStats.totalWon).toFixed(2) : '0.00';

    return {
      totalSpent: wonBidsStats.totalSpent || '0.00',
      winRate: Math.round(winRate * 10) / 10,
      activeBids: activeBidsCount.count,
      avgCostPerWin,
    };
  }

  async getUserWonAuctions(userId: string): Promise<AuctionWithInventory[]> {
    const result = await db
      .select({
        auction: auctions,
        inventory: mediaInventory,
      })
      .from(bids)
      .innerJoin(auctions, eq(bids.auctionId, auctions.id))
      .innerJoin(mediaInventory, eq(auctions.inventoryId, mediaInventory.id))
      .where(and(
        eq(bids.userId, userId),
        eq(bids.status, 'won'),
        eq(auctions.status, 'completed')
      ))
      .orderBy(desc(auctions.endTime));

    // Dedupe by auction ID to avoid duplicates
    const uniqueAuctions = new Map<string, AuctionWithInventory>();
    result.forEach(row => {
      if (!uniqueAuctions.has(row.auction.id)) {
        uniqueAuctions.set(row.auction.id, {
          ...row.auction,
          inventory: row.inventory,
        });
      }
    });

    return Array.from(uniqueAuctions.values());
  }

  async getRevenueStats(): Promise<{
    totalRevenue: string;
    potentialRevenue: string;
  }> {
    // Total Revenue: Sum of all winning bids from completed auctions
    const [totalRevenueResult] = await db
      .select({
        total: sql<string>`COALESCE(SUM(${bids.amount}), 0)`,
      })
      .from(bids)
      .innerJoin(auctions, eq(bids.auctionId, auctions.id))
      .where(and(
        eq(bids.status, 'won'),
        eq(auctions.status, 'completed')
      ));

    // Potential Revenue: Sum of current highest bids from active auctions
    const [potentialRevenueResult] = await db
      .select({
        total: sql<string>`COALESCE(SUM(${auctions.currentHighestBid}), 0)`,
      })
      .from(auctions)
      .where(eq(auctions.status, 'active'));

    return {
      totalRevenue: totalRevenueResult.total || '0.00',
      potentialRevenue: potentialRevenueResult.total || '0.00',
    };
  }

  // Payment operations
  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async getPayment(id: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment;
  }

  async getPaymentByMerchantId(merchantPaymentId: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.merchantPaymentId, merchantPaymentId));
    return payment;
  }

  async getPaymentByAuction(auctionId: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.auctionId, auctionId));
    return payment;
  }

  async getUserPayments(userId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt));
  }

  async updatePaymentStatus(id: string, status: 'pending' | 'completed' | 'failed' | 'cancelled', payfastData?: Partial<Payment>): Promise<void> {
    await db
      .update(payments)
      .set({
        status,
        ...payfastData,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, id));
  }

  // Assistant Log operations
  async createAssistantLog(log: InsertAssistantLog): Promise<AssistantLog> {
    const [newLog] = await db.insert(assistantLogs).values(log).returning();
    return newLog;
  }

  async getUserAssistantLogs(userId: string): Promise<AssistantLog[]> {
    return await db
      .select()
      .from(assistantLogs)
      .where(eq(assistantLogs.userId, userId))
      .orderBy(desc(assistantLogs.createdAt))
      .limit(50);
  }
}

export const storage = new DatabaseStorage();
