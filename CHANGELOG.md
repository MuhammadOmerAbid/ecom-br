# Changelog

All notable changes to **Decor Backend API** will be documented in this file.

This project adheres to [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- Initial Next.js 14 project scaffold with TypeScript
- Prisma ORM setup with PostgreSQL schema (User, Product, ProductVariant, InventoryRecord, InventoryAudit, Order, OrderItem, Cart, CartItem, Discount, Address, WishlistItem, Category)
- NextAuth.js v5 with email/password and Google OAuth; JWT sessions; RBAC middleware
- REST API route handlers: products, categories, variants, inventory, cart, orders, checkout, discounts, users, reports, search
- Inventory service with atomic stock decrement using PostgreSQL row-level locking (`SELECT FOR UPDATE`)
- Order service with full fulfillment state machine and Stripe refund integration
- Stripe PaymentIntent creation, webhook handler with signature verification, idempotency keys
- Cloudinary media service for product image upload and management
- Resend transactional email service with React Email templates (order confirmation, shipping update, low-stock alert)
- Inventory audit log — immutable record of all stock changes (order, manual, CSV import)
- Bulk CSV stock import with preview before apply
- Admin reports: revenue dashboard, inventory report, sales CSV export
- Development seed script for admin user and sample categories

---

## [0.1.0] - 2026-06-29

### Added
- Repository initialised
- README, CONTRIBUTING, CHANGELOG, LICENSE, CODE_OF_CONDUCT, SECURITY documents added
- GitHub issue templates (bug report, feature request) and PR template added
- CI workflow (lint, typecheck, test, build, migrate) configured

[Unreleased]: https://github.com/your-org/ecom-br/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/your-org/ecom-br/releases/tag/v0.1.0
