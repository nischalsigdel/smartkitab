import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default(''),
  role: text('role').notNull().default('buyer'), // 'buyer' | 'seller' | 'admin'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sellerProfiles = pgTable('seller_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  storeName: text('store_name').notNull(),
  phone: text('phone').notNull(),
  city: text('city').notNull(),
  address: text('address').notNull(),
  bio: text('bio').notNull().default(''),
  verificationStatus: text('verification_status').notNull().default('pending'), // 'pending' | 'approved' | 'suspended'
  commissionBps: integer('commission_bps').notNull().default(1000), // 1000 bps = 10%
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
});

export const books = pgTable('books', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .references(() => categories.id)
    .notNull(),
  isbn: text('isbn').notNull().unique(),
  title: text('title').notNull(),
  author: text('author').notNull(),
  publisher: text('publisher').notNull().default(''),
  publicationYear: integer('publication_year'),
  edition: text('edition').notNull().default('Standard Edition'),
  academicLevel: text('academic_level').notNull().default('general'), // 'general' | 'plus_two' | 'bachelors' | 'masters' | 'entrance'
  subject: text('subject').notNull().default('General'),
  language: text('language').notNull().default('English'),
  pages: integer('pages'),
  coverUrl: text('cover_url').notNull().default(''),
  description: text('description').notNull().default(''),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const listings = pgTable('listings', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .references(() => sellerProfiles.id)
    .notNull(),
  bookId: integer('book_id')
    .references(() => books.id)
    .notNull(),
  condition: text('condition').notNull(), // 'new' | 'like_new' | 'good' | 'acceptable'
  conditionNotes: text('condition_notes').notNull().default(''),
  priceCents: integer('price_cents').notNull(), // Stored in paisa (100 = NPR 1)
  stockQty: integer('stock_qty').notNull().default(1),
  status: text('status').notNull().default('active'), // 'active' | 'paused' | 'suspended'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  buyerId: integer('buyer_id')
    .references(() => users.id)
    .notNull(),
  shippingName: text('shipping_name').notNull(),
  shippingPhone: text('shipping_phone').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  shippingCity: text('shipping_city').notNull(),
  shippingPostalCode: text('shipping_postal_code').notNull(),
  paymentMethod: text('payment_method').notNull().default('cod'),
  totalCents: integer('total_cents').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const subOrders = pgTable('sub_orders', {
  id: serial('id').primaryKey(),
  subOrderNumber: text('sub_order_number').notNull().unique(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  sellerId: integer('seller_id')
    .references(() => sellerProfiles.id)
    .notNull(),
  fulfillmentStatus: text('fulfillment_status').notNull().default('pending'), // 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
  codStatus: text('cod_status').notNull().default('unpaid'), // 'unpaid' | 'collected_by_seller' | 'settled'
  subtotalCents: integer('subtotal_cents').notNull(),
  shippingCents: integer('shipping_cents').notNull().default(0),
  commissionCents: integer('commission_cents').notNull(),
  sellerNetCents: integer('seller_net_cents').notNull(),
  trackingNote: text('tracking_note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  subOrderId: integer('sub_order_id')
    .references(() => subOrders.id)
    .notNull(),
  listingId: integer('listing_id')
    .references(() => listings.id)
    .notNull(),
  bookId: integer('book_id')
    .references(() => books.id)
    .notNull(),
  titleSnapshot: text('title_snapshot').notNull(),
  authorSnapshot: text('author_snapshot').notNull(),
  conditionSnapshot: text('condition_snapshot').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer('quantity').notNull(),
});

export const ledgerEntries = pgTable('ledger_entries', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id')
    .references(() => sellerProfiles.id)
    .notNull(),
  subOrderId: integer('sub_order_id')
    .references(() => subOrders.id)
    .notNull(),
  entryType: text('entry_type').notNull(), // 'cod_sale' | 'platform_commission' | 'payout_settlement'
  amountCents: integer('amount_cents').notNull(),
  description: text('description').notNull(),
  settlementStatus: text('settlement_status').notNull().default('open'), // 'open' | 'settled'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  buyerId: integer('buyer_id')
    .references(() => users.id)
    .notNull(),
  bookId: integer('book_id')
    .references(() => books.id)
    .notNull(),
  subOrderId: integer('sub_order_id')
    .references(() => subOrders.id)
    .notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sellSubmissions = pgTable('sell_submissions', {
  id: serial('id').primaryKey(),
  submissionCode: text('submission_code').notNull().unique(),
  userId: integer('user_id').references(() => users.id),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  location: text('location').notNull(),
  preferredMethod: text('preferred_method').notNull(), // 'instant_purchase' | 'consignment' | 'exchange'
  additionalNotes: text('additional_notes').notNull().default(''),
  status: text('status').notNull().default('pending_review'), // 'pending_review' | 'offer_sent' | 'accepted' | 'acquired' | 'declined'
  quotedTotalCents: integer('quoted_total_cents'),
  adminNotes: text('admin_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sellSubmissionItems = pgTable('sell_submission_items', {
  id: serial('id').primaryKey(),
  submissionId: integer('submission_id')
    .references(() => sellSubmissions.id)
    .notNull(),
  bookTitle: text('book_title').notNull(),
  author: text('author').notNull(),
  edition: text('edition').notNull().default(''),
  publicationYear: integer('publication_year'),
  condition: text('condition').notNull(), // 'like_new' | 'good' | 'acceptable'
  originalPriceCents: integer('original_price_cents'),
  photoUrlsJson: text('photo_urls_json').notNull().default('[]'),
});

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorId: integer('actor_id')
    .references(() => users.id)
    .notNull(),
  actionType: text('action_type').notNull(),
  targetEntity: text('target_entity').notNull(),
  targetId: integer('target_id').notNull(),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  sellerProfile: one(sellerProfiles, {
    fields: [users.id],
    references: [sellerProfiles.userId],
  }),
  orders: many(orders),
  reviews: many(reviews),
  sellSubmissions: many(sellSubmissions),
  auditLogs: many(auditLogs),
}));

export const sellerProfilesRelations = relations(sellerProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [sellerProfiles.userId],
    references: [users.id],
  }),
  listings: many(listings),
  subOrders: many(subOrders),
  ledgerEntries: many(ledgerEntries),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  books: many(books),
}));

export const booksRelations = relations(books, ({ one, many }) => ({
  category: one(categories, {
    fields: [books.categoryId],
    references: [categories.id],
  }),
  listings: many(listings),
  reviews: many(reviews),
}));

export const listingsRelations = relations(listings, ({ one }) => ({
  seller: one(sellerProfiles, {
    fields: [listings.sellerId],
    references: [sellerProfiles.id],
  }),
  book: one(books, {
    fields: [listings.bookId],
    references: [books.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, {
    fields: [orders.buyerId],
    references: [users.id],
  }),
  subOrders: many(subOrders),
}));

export const subOrdersRelations = relations(subOrders, ({ one, many }) => ({
  order: one(orders, {
    fields: [subOrders.orderId],
    references: [orders.id],
  }),
  seller: one(sellerProfiles, {
    fields: [subOrders.sellerId],
    references: [sellerProfiles.id],
  }),
  items: many(orderItems),
  ledgerEntries: many(ledgerEntries),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  subOrder: one(subOrders, {
    fields: [orderItems.subOrderId],
    references: [subOrders.id],
  }),
  listing: one(listings, {
    fields: [orderItems.listingId],
    references: [listings.id],
  }),
  book: one(books, {
    fields: [orderItems.bookId],
    references: [books.id],
  }),
}));

export const ledgerEntriesRelations = relations(ledgerEntries, ({ one }) => ({
  seller: one(sellerProfiles, {
    fields: [ledgerEntries.sellerId],
    references: [sellerProfiles.id],
  }),
  subOrder: one(subOrders, {
    fields: [ledgerEntries.subOrderId],
    references: [subOrders.id],
  }),
}));

export const sellSubmissionsRelations = relations(sellSubmissions, ({ one, many }) => ({
  user: one(users, {
    fields: [sellSubmissions.userId],
    references: [users.id],
  }),
  items: many(sellSubmissionItems),
}));

export const sellSubmissionItemsRelations = relations(sellSubmissionItems, ({ one }) => ({
  submission: one(sellSubmissions, {
    fields: [sellSubmissionItems.submissionId],
    references: [sellSubmissions.id],
  }),
}));
