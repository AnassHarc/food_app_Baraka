# Baraka Development Status

## Project Overview
**Baraka** is a Moroccan food-surplus marketplace inspired by Too Good To Go, adapted for the local market.

## Current Progress

### Phase 1: Architecture & Branding (Completed)
- [x] Monorepo structure (Turbo, npm workspaces)
- [x] Brand identity: Baraka
- [x] Visual identity (Green, Cream, White)

### Phase 2: Database & Backend (In Progress)
- [x] PostgreSQL schema with Prisma
- [x] Docker setup for DB & Redis
- [x] Auth Module (JWT, Roles)
- [x] Offers Module
- [x] Reservations Module
- [ ] Payment Integration (CMI Sandbox)

### Phase 3: Web Platforms (In Progress)
- [x] Customer Web Shell & Product Discovery
- [x] Business Dashboard & Analytics Overview
- [x] Admin Dashboard Overview
- [x] E2E Flow: Discovery -> Reservation -> QR Code
- [x] Business QR Scanner implementation

### Phase 4: Mobile Application (Initializing)
- [ ] Expo React Native scaffold
- [ ] Mobile navigation (Discover, Map, Favorites, Orders, Profile)

### Phase 5: Localization (Pending)
- [ ] Arabic (RTL) support
- [ ] French translation
- [ ] Moroccan phone number validation

## Next Priorities
1. Complete Mobile App scaffold.
2. Connect all frontends to the live NestJS API.
3. Implement real database seeding for Casablanca and Rabat.
4. Add Arabic translation files.

## External API Requirements
- CMI Merchant Credentials (for online payments)
- Google Maps API (for interactive maps)
- AWS S3 / Cloudinary (for food images)
