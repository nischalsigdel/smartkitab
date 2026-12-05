export type AppRoute =
  | 'home'
  | 'buy'
  | 'sell'
  | 'about'
  | 'book_detail'
  | 'checkout'
  | 'orders'
  | 'partner'
  | 'admin';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'buyer' | 'seller' | 'admin' | string;
}

export interface SellerProfile {
  id: number;
  userId: number;
  storeName: string;
  phone: string;
  city: string;
  address: string;
  bio: string;
  verificationStatus: 'pending' | 'approved' | 'suspended' | string;
  commissionBps: number;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  bookCount?: number;
}

export interface CatalogBook {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publicationYear: number | null;
  edition: string;
  academicLevel: string;
  subject: string;
  language: string;
  pages: number | null;
  coverUrl: string;
  description: string;
  featured: boolean;
  createdAt?: string;
  lowestPriceCents: number | null;
  primaryCondition?: string | null;
  primarySellerId?: number | null;
  primaryStoreName?: string | null;
  primaryStockQty?: number;
  offerCount: number;
  totalOfferCount: number;
  totalStock: number;
  hasNew: boolean;
  hasUsed: boolean;
  avgRating: number | null;
  reviewCount: number;
  cheapestListingId: number | null;
}

export interface BookOffer {
  id: number;
  sellerId: number;
  bookId: number;
  condition: 'new' | 'like_new' | 'good' | 'acceptable' | string;
  conditionNotes: string;
  priceCents: number;
  stockQty: number;
  status: string;
  storeName: string;
  sellerCity: string;
  sellerBio: string;
}

export interface BookReview {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  reviewerName: string;
  bookTitle?: string;
  bookId?: number;
}

export interface BookDetail extends CatalogBook {
  offers: BookOffer[];
  reviews: BookReview[];
  relatedBooks: CatalogBook[];
}

export interface CartItem {
  listingId: number;
  bookId: number;
  title: string;
  author: string;
  coverUrl: string;
  condition: string;
  priceCents: number;
  stockQty: number;
  sellerId: number;
  storeName: string;
  quantity: number;
}

export interface OrderItemRecord {
  id: number;
  subOrderId: number;
  listingId: number;
  bookId: number;
  titleSnapshot: string;
  authorSnapshot: string;
  conditionSnapshot: string;
  unitPriceCents: number;
  quantity: number;
  reviewed?: boolean;
}

export interface BuyerSubOrder {
  id: number;
  subOrderNumber: string;
  orderId: number;
  sellerId: number;
  fulfillmentStatus: string;
  codStatus: string;
  subtotalCents: number;
  shippingCents: number;
  commissionCents: number;
  sellerNetCents: number;
  trackingNote: string;
  createdAt: string;
  storeName: string;
  sellerCity: string;
  items: OrderItemRecord[];
}

export interface BuyerOrder {
  id: number;
  orderNumber: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  paymentMethod: string;
  totalCents: number;
  createdAt: string;
  subOrders: BuyerSubOrder[];
}

export interface SellSubmissionItemRecord {
  id: number;
  submissionId: number;
  bookTitle: string;
  author: string;
  edition: string;
  publicationYear: number | null;
  condition: string;
  originalPriceCents: number | null;
  photoUrls: string[];
}

export interface SellSubmissionRecord {
  id: number;
  submissionCode: string;
  userId: number | null;
  fullName: string;
  phone: string;
  location: string;
  preferredMethod: string;
  additionalNotes: string;
  status: string;
  quotedTotalCents: number | null;
  adminNotes: string;
  createdAt: string;
  items: SellSubmissionItemRecord[];
}

export interface SellerDashboardData {
  profile: SellerProfile;
  listings: {
    id: number;
    bookId: number;
    condition: string;
    conditionNotes: string;
    priceCents: number;
    stockQty: number;
    status: string;
    createdAt: string;
    bookTitle: string;
    bookAuthor: string;
    bookIsbn: string;
    bookCoverUrl: string;
    categoryName: string;
  }[];
  subOrders: {
    id: number;
    subOrderNumber: string;
    orderId: number;
    fulfillmentStatus: string;
    codStatus: string;
    subtotalCents: number;
    shippingCents: number;
    commissionCents: number;
    sellerNetCents: number;
    trackingNote: string;
    createdAt: string;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostalCode: string;
    items: OrderItemRecord[];
  }[];
  ledger: {
    id: number;
    sellerId: number;
    subOrderId: number;
    entryType: string;
    amountCents: number;
    description: string;
    settlementStatus: string;
    createdAt: string;
  }[];
}

export interface AdminDashboardData {
  kpis: {
    totalGmvCents: number;
    totalCommissionCents: number;
    openCodCommissionCents: number;
    approvedSellersCount: number;
    pendingSellersCount: number;
    activeListingsCount: number;
    activeStockUnits: number;
    catalogBooksCount: number;
    totalSubOrdersCount: number;
    pendingSubmissionsCount: number;
    totalBuyersCount: number;
  };
  buyers: {
    id: number;
    email: string;
    fullName: string;
    role: string;
    createdAt: string;
    orderCount: number;
    totalSpentCents: number;
  }[];
  sellers: (SellerProfile & { ownerEmail: string; ownerName: string })[];
  categories: Category[];
  listings: {
    id: number;
    bookId: number;
    sellerId: number;
    condition: string;
    conditionNotes: string;
    priceCents: number;
    stockQty: number;
    status: string;
    createdAt: string;
    bookTitle: string;
    bookIsbn: string;
    bookAuthor: string;
    academicLevel: string;
    storeName: string;
    categoryName: string;
  }[];
  subOrders: {
    id: number;
    subOrderNumber: string;
    orderId: number;
    sellerId: number;
    fulfillmentStatus: string;
    codStatus: string;
    subtotalCents: number;
    shippingCents: number;
    commissionCents: number;
    sellerNetCents: number;
    trackingNote: string;
    createdAt: string;
    storeName: string;
    orderNumber: string;
    shippingName: string;
    shippingPhone: string;
    shippingCity: string;
    shippingAddress: string;
  }[];
  ledger: {
    id: number;
    sellerId: number;
    subOrderId: number;
    entryType: string;
    amountCents: number;
    description: string;
    settlementStatus: string;
    createdAt: string;
    storeName: string;
  }[];
  submissions: SellSubmissionRecord[];
  settings: Record<string, string>;
  analytics: {
    conditionBreakdown: {
      condition: string;
      listingCount: number;
      stockUnits: number;
    }[];
    methodBreakdown: {
      method: string;
      count: number;
    }[];
  };
  auditLogs: {
    id: number;
    actionType: string;
    targetEntity: string;
    targetId: number;
    details: string;
    createdAt: string;
    actorEmail: string;
  }[];
}
