# AlterMail - Temporary Email Service

## Overview

This is a full-stack temporary email application built with React, Express, and PostgreSQL. The application allows users to generate temporary email addresses that expire after a set time, view incoming messages, and upgrade to premium accounts for extended functionality.

**Current Status**: Fully functional with demo mode for testing. Real temporary email functionality requires RapidAPI subscription.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The application follows a modern full-stack architecture with clear separation between client and server code:

- **Frontend**: React with TypeScript, using Vite as the build tool
- **Backend**: Express.js REST API with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query for server state management

## Key Components

### Frontend Architecture
- **React SPA**: Single-page application using Wouter for routing
- **Component Library**: shadcn/ui components for consistent UI design
- **State Management**: TanStack Query for API calls and caching
- **Custom Hooks**: Reusable logic for temp mail operations, timers, and mobile detection
- **Responsive Design**: Mobile-first approach with Tailwind CSS

### Backend Architecture
- **REST API**: Express.js server with typed routes
- **Data Layer**: Drizzle ORM with PostgreSQL for data persistence
- **In-Memory Storage**: Fallback storage implementation for development
- **Middleware**: Request logging and error handling
- **Development Tools**: Vite integration for hot reloading

### Database Schema
The application uses three main tables:
- **temp_emails**: Stores temporary email addresses with expiration times and premium status
- **messages**: Stores incoming email messages linked to temp emails
- **payments**: Tracks payment transactions for premium upgrades

### Authentication & Authorization
- No traditional user authentication system
- Email access is based on unique IDs generated for each temporary email
- Premium features are unlocked through payment verification

## Data Flow

1. **Email Generation**: Client requests new temporary email → Server generates random email with expiration → Stores in database
2. **Message Retrieval**: Client polls for messages → Server fetches from external email API → Stores messages in database
3. **Premium Upgrade**: Client initiates payment → Server processes payment → Updates email premium status
4. **Email Expiration**: Server-side logic handles expired emails and cleanup

## External Dependencies

### Frontend Dependencies
- **React Ecosystem**: React 18, React DOM, TypeScript
- **UI Components**: Radix UI primitives, shadcn/ui components
- **State Management**: TanStack Query for server state
- **Styling**: Tailwind CSS, class-variance-authority for component variants
- **Icons**: Lucide React
- **Utilities**: date-fns for date manipulation, clsx for conditional classes

### Backend Dependencies
- **Server Framework**: Express.js with TypeScript support
- **Database**: Drizzle ORM with PostgreSQL driver (@neondatabase/serverless)
- **Session Management**: connect-pg-simple for PostgreSQL session storage
- **Development**: tsx for TypeScript execution, esbuild for production builds

### External Services
- **Email Services**: Integration with RapidAPI temp mail service for domain fetching and message retrieval (with demo mode fallback)
- **Payment Processing**: SSLCommerz payment gateway integration for premium upgrades
- **Monetization**: Google AdSense integration ready for ad placement

## Deployment Strategy

### Development Environment
- **Build Tools**: Vite for frontend development with hot reloading
- **TypeScript**: Strict type checking across the entire codebase
- **Database Migrations**: Drizzle Kit for schema management
- **Environment Variables**: DATABASE_URL for database connection

### Production Build
- **Frontend**: Static assets built with Vite, served from Express
- **Backend**: Bundled with esbuild for optimized production deployment
- **Database**: PostgreSQL with connection pooling support
- **Static Serving**: Express serves built frontend assets in production

### Configuration
- **Database**: Configured through Drizzle config with PostgreSQL dialect
- **Build Scripts**: Separate development and production build processes
- **Type Safety**: Shared TypeScript types between frontend and backend

The application is designed to be deployed on platforms that support Node.js and PostgreSQL, with environment-based configuration for different deployment stages.

## Recent Changes

### January 29, 2025
- ✓ Implemented complete temporary email service with real-time inbox functionality
- ✓ Added SSLCommerz payment integration for premium upgrades
- ✓ Integrated Google AdSense banner component with publisher ID "pub-9453027387148804"
- ✓ Fixed timer display to show proper 10-minute countdown for free users
- ✓ Added demo mode with sample messages when RapidAPI is not subscribed
- ✓ Implemented responsive design with professional UI components
- ✓ Added real-time message polling every 5 seconds
- ✓ Created premium upgrade modal with 24-hour extension feature
- ✓ Configured AdSense monetization with live publisher ID
- ✓ Fixed email preview functionality with detailed message viewer
- ✓ Added multiple AdSense banner placements (header, sidebar, content, footer)
- ✓ Implemented clickable message details with text/HTML view modes
- ✓ Enhanced responsive design with strategic ad positioning
- ✓ Updated branding from TempMail to AlterMail