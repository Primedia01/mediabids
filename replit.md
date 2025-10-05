# Media Auction Platform

## Overview

This is a full-stack media auction platform where users can participate in real-time bidding for digital advertising inventory. The application provides a comprehensive bidding system with live auction updates, user analytics, and inventory management capabilities. Built as a modern web application with real-time features, it serves as a professional platform for programmatic advertising auctions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern development
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, professional UI
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live auction updates and notifications

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for RESTful API endpoints
- **Language**: TypeScript throughout the stack for consistency and type safety
- **Authentication**: Replit Auth integration with OpenID Connect for secure user management
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **Real-time Features**: WebSocket server for live bidding updates and notifications

### Database Design
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Structure**:
  - Users table with balance tracking and profile information
  - Media inventory with ad format categorization (banner, video, mobile, native, display)
  - Auctions with status tracking (active, completed, cancelled)
  - Bids with relationships to users and auctions
  - Notifications system for user alerts
  - Payments table tracking PayFast transactions with status and merchant references
  - Sessions table for authentication state persistence

### Authentication & Authorization
- **Strategy**: Replit Auth with OIDC for seamless integration
- **Session Security**: HTTP-only cookies with secure flags and CSRF protection
- **User Management**: Automatic user creation and profile synchronization
- **Protected Routes**: Middleware-based authentication checks on both client and server
- **Role-Based Access Control**: 
  - Three user roles: 'bidder' (default), 'admin', and 'super_admin'
  - New users automatically assigned 'bidder' role upon registration
  - **Super Admin permissions**: Assign/revoke admin roles, manage all users, all admin permissions
  - **Admin permissions**: Create inventory, create auctions, all bidder permissions
  - **Bidder permissions**: View inventory, place bids, participate in auctions
  - Frontend: Role-specific controls (User Management for super_admin, Create buttons for admin/super_admin)
  - Backend: Role validation on POST /api/inventory, POST /api/auctions (admin/super_admin), and user management endpoints (super_admin only)

### Real-time Features
- **WebSocket Implementation**: Custom WebSocket server for auction updates
- **Event Types**: Bid updates, auction endings, outbid notifications, general alerts
- **Client Management**: User-specific subscription channels for targeted notifications
- **State Synchronization**: Automatic UI updates when auction states change

## External Dependencies

### Core Infrastructure
- **Database**: PostgreSQL database (configured for Neon serverless)
- **Authentication**: Replit Auth service for user management and OIDC integration
- **Session Storage**: PostgreSQL-backed session store for scalable session management

### Development & Build Tools
- **Build System**: Vite for fast development and optimized production builds
- **TypeScript**: Full-stack type safety with shared schema definitions
- **Drizzle Kit**: Database migration and schema management tools

### UI & Styling Dependencies
- **Component Library**: Radix UI primitives with shadcn/ui abstractions
- **Charts & Visualization**: Recharts for analytics dashboards and performance metrics
- **Icons**: Lucide React for consistent iconography
- **Form Management**: React Hook Form with Zod validation for type-safe forms

### Payment Integration
- **PayFast Gateway**: South African payment gateway for local payment method support
- **Payment Flow**: 
  1. Winner clicks "Pay Now" on dashboard
  2. Backend creates payment record and generates signed PayFast form data
  3. Frontend auto-submits form redirecting user to PayFast checkout
  4. User completes payment via EFT, credit card, SnapScan, or Zapper
  5. PayFast sends ITN (Instant Transaction Notification) webhook to backend
  6. Backend validates signature, amount, and merchant ID before updating payment status
  7. User redirected to success/cancelled page based on payment outcome
- **Security**: MD5 signature validation, amount verification, merchant ID checks, production environment variable requirements
- **Environment Variables Required (Production)**:
  - `PAYFAST_MERCHANT_ID`: PayFast merchant account ID
  - `PAYFAST_MERCHANT_KEY`: PayFast merchant secret key  
  - `PAYFAST_PASSPHRASE`: Custom passphrase for signature generation
- **Sandbox Mode**: Uses default sandbox credentials in development for testing

### Monitoring & Development
- **Error Handling**: Replit-specific error overlays and development tools
- **Code Quality**: ESLint and TypeScript strict mode for code reliability
- **Development Experience**: Hot reload, cartographer, and dev banner plugins for Replit environment