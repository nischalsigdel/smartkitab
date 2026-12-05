import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  books,
  categories,
  ledgerEntries,
  listings,
  orderItems,
  orders,
  platformSettings,
  reviews,
  sellSubmissionItems,
  sellSubmissions,
  sellerProfiles,
  subOrders,
  users,
} from './schema.ts';

export class DomainError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const DEFAULT_SHIPPING_FEE_CENTS = 8000; // NPR 80
export const DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS = 200000; // NPR 2,000

export async function getPlatformSettingsMap(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(platformSettings);
    const map: Record<string, string> = {
      commission_bps: '1000',
      cod_fee_cents: String(DEFAULT_SHIPPING_FEE_CENTS),
      free_shipping_threshold_cents: String(DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS),
      support_phone: '+977-1-5550192',
      support_email: 'support@smartkitab.com.np',
    };
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch (error) {
    console.error('Database query failed in getPlatformSettingsMap:', error);
    return {
      commission_bps: '1000',
      cod_fee_cents: String(DEFAULT_SHIPPING_FEE_CENTS),
      free_shipping_threshold_cents: String(DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS),
      support_phone: '+977-1-5550192',
      support_email: 'support@smartkitab.com.np',
    };
  }
}

export async function listCategories() {
  try {
    const [allCats, allBooks] = await Promise.all([
      db.select().from(categories).orderBy(categories.name),
      db.select({ id: books.id, categoryId: books.categoryId }).from(books),
    ]);

    return allCats.map((cat) => ({
      ...cat,
      bookCount: allBooks.filter((b) => b.categoryId === cat.id).length,
    }));
  } catch (error) {
    console.error('Database query failed in listCategories:', error);
    throw new Error('Failed to load book categories.', { cause: error });
  }
}

export async function listVerifiedReviews(limit = 6) {
  try {
    return await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        reviewerName: users.fullName,
        bookTitle: books.title,
        bookId: books.id,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.buyerId, users.id))
      .innerJoin(books, eq(reviews.bookId, books.id))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
  } catch (error) {
    console.error('Database query failed in listVerifiedReviews:', error);
    return [];
  }
}

export async function listCatalogBooks(params: {
  q?: string;
  categorySlug?: string;
  academicLevel?: string;
  condition?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  inStockOnly?: boolean;
  sort?: string;
}) {
  try {
    const [allCategories, allBooks, activeListings, allReviews] =
      await Promise.all([
        db.select().from(categories),
        db.select().from(books).orderBy(desc(books.createdAt), books.title),
        db
          .select({
            id: listings.id,
            bookId: listings.bookId,
            sellerId: listings.sellerId,
            condition: listings.condition,
            conditionNotes: listings.conditionNotes,
            priceCents: listings.priceCents,
            stockQty: listings.stockQty,
            status: listings.status,
            storeName: sellerProfiles.storeName,
            sellerCity: sellerProfiles.city,
            verificationStatus: sellerProfiles.verificationStatus,
          })
          .from(listings)
          .innerJoin(
            sellerProfiles,
            eq(listings.sellerId, sellerProfiles.id)
          )
          .where(
            and(
              eq(listings.status, 'active'),
              eq(sellerProfiles.verificationStatus, 'approved'),
              gte(listings.stockQty, 1)
            )
          ),
        db.select().from(reviews),
      ]);

    const categoryById = new Map(allCategories.map((c) => [c.id, c]));
    const qLower = (params.q || '').trim().toLowerCase();
    const condFilter = (params.condition || '').trim().toLowerCase();
    const catFilter = (params.categorySlug || '').trim().toLowerCase();
    const levelFilter = (params.academicLevel || '').trim().toLowerCase();

    const enriched = allBooks
      .map((book) => {
        const category = categoryById.get(book.categoryId);
        const bookListings = activeListings.filter((l) => l.bookId === book.id);

        const matchingListings = bookListings.filter((l) => {
          if (condFilter === 'used') return l.condition !== 'new';
          if (condFilter && condFilter !== 'all') {
            return l.condition === condFilter;
          }
          return true;
        });

        if (catFilter && category?.slug !== catFilter) {
          return null;
        }

        if (levelFilter && levelFilter !== 'all' && book.academicLevel !== levelFilter) {
          return null;
        }

        if (qLower) {
          const hay =
            `${book.title} ${book.author} ${book.isbn} ${book.publisher} ${book.edition} ${book.subject} ${category?.name || ''}`.toLowerCase();
          if (!hay.includes(qLower)) {
            return null;
          }
        }

        if (condFilter && condFilter !== 'all' && matchingListings.length === 0) {
          return null;
        }

        if (params.inStockOnly && matchingListings.length === 0) {
          return null;
        }

        const sortedOffers = [...matchingListings].sort(
          (a, b) => a.priceCents - b.priceCents
        );
        const lowestPriceCents =
          sortedOffers.length > 0 ? sortedOffers[0].priceCents : null;

        if (
          params.minPriceCents !== undefined &&
          (lowestPriceCents === null || lowestPriceCents < params.minPriceCents)
        ) {
          return null;
        }
        if (
          params.maxPriceCents !== undefined &&
          (lowestPriceCents === null || lowestPriceCents > params.maxPriceCents)
        ) {
          return null;
        }

        const bookReviews = allReviews.filter((r) => r.bookId === book.id);
        const avgRating =
          bookReviews.length > 0
            ? Number(
                (
                  bookReviews.reduce((acc, r) => acc + r.rating, 0) /
                  bookReviews.length
                ).toFixed(1)
              )
            : null;

        const hasNew = bookListings.some((l) => l.condition === 'new');
        const hasUsed = bookListings.some((l) => l.condition !== 'new');
        const totalStock = matchingListings.reduce(
          (acc, l) => acc + l.stockQty,
          0
        );

        const primaryOffer = sortedOffers[0] ?? null;

        return {
          ...book,
          categoryName: category?.name || 'General',
          categorySlug: category?.slug || 'general',
          lowestPriceCents,
          primaryCondition: primaryOffer?.condition ?? null,
          primarySellerId: primaryOffer?.sellerId ?? null,
          primaryStoreName: primaryOffer?.storeName ?? null,
          primaryStockQty: primaryOffer?.stockQty ?? 0,
          offerCount: matchingListings.length,
          totalOfferCount: bookListings.length,
          totalStock,
          hasNew,
          hasUsed,
          avgRating,
          reviewCount: bookReviews.length,
          cheapestListingId: primaryOffer?.id ?? null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (params.sort === 'price_asc') {
      enriched.sort(
        (a, b) =>
          (a.lowestPriceCents ?? Number.MAX_SAFE_INTEGER) -
          (b.lowestPriceCents ?? Number.MAX_SAFE_INTEGER)
      );
    } else if (params.sort === 'price_desc') {
      enriched.sort(
        (a, b) => (b.lowestPriceCents ?? 0) - (a.lowestPriceCents ?? 0)
      );
    } else if (params.sort === 'title_asc') {
      enriched.sort((a, b) => a.title.localeCompare(b.title));
    }

    return enriched;
  } catch (error) {
    console.error('Database query failed in listCatalogBooks:', error);
    throw new Error('Failed to load catalog books.', { cause: error });
  }
}

export async function getBookDetail(bookId: number) {
  try {
    const [book] = await db
      .select()
      .from(books)
      .where(eq(books.id, bookId))
      .limit(1);

    if (!book) {
      throw new DomainError('Book not found.', 404);
    }

    const [category] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, book.categoryId))
      .limit(1);

    const offers = await db
      .select({
        id: listings.id,
        sellerId: listings.sellerId,
        bookId: listings.bookId,
        condition: listings.condition,
        conditionNotes: listings.conditionNotes,
        priceCents: listings.priceCents,
        stockQty: listings.stockQty,
        status: listings.status,
        storeName: sellerProfiles.storeName,
        sellerCity: sellerProfiles.city,
        sellerBio: sellerProfiles.bio,
      })
      .from(listings)
      .innerJoin(sellerProfiles, eq(listings.sellerId, sellerProfiles.id))
      .where(
        and(
          eq(listings.bookId, bookId),
          eq(listings.status, 'active'),
          eq(sellerProfiles.verificationStatus, 'approved'),
          gte(listings.stockQty, 1)
        )
      )
      .orderBy(listings.priceCents);

    const bookReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        reviewerName: users.fullName,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.buyerId, users.id))
      .where(eq(reviews.bookId, bookId))
      .orderBy(desc(reviews.createdAt));

    const related = await listCatalogBooks({
      categorySlug: category?.slug,
      inStockOnly: true,
    });

    return {
      ...book,
      categoryName: category?.name || 'General',
      categorySlug: category?.slug || 'general',
      offers,
      reviews: bookReviews,
      relatedBooks: related.filter((b) => b.id !== book.id).slice(0, 4),
    };
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database query failed in getBookDetail:', error);
    throw new Error('Failed to load book details.', { cause: error });
  }
}

export async function createCodOrder(input: {
  buyerId: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  items: { listingId: number; quantity: number }[];
}) {
  try {
    if (!input.items || input.items.length === 0) {
      throw new DomainError('Your cart is empty.', 400);
    }

    const settings = await getPlatformSettingsMap();
    const shippingFeeCents =
      Number(settings.cod_fee_cents) || DEFAULT_SHIPPING_FEE_CENTS;
    const freeThresholdCents =
      Number(settings.free_shipping_threshold_cents) ||
      DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS;

    const result = await db.transaction(async (tx) => {
      const resolvedItems: {
        listingId: number;
        quantity: number;
        sellerId: number;
        commissionBps: number;
        bookId: number;
        title: string;
        author: string;
        condition: string;
        priceCents: number;
      }[] = [];

      for (const reqItem of input.items) {
        const qty = Number(reqItem.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw new DomainError('Invalid item quantity.', 400);
        }

        const [listingRow] = await tx
          .select({
            id: listings.id,
            sellerId: listings.sellerId,
            bookId: listings.bookId,
            condition: listings.condition,
            priceCents: listings.priceCents,
            stockQty: listings.stockQty,
            status: listings.status,
            verificationStatus: sellerProfiles.verificationStatus,
            commissionBps: sellerProfiles.commissionBps,
            title: books.title,
            author: books.author,
          })
          .from(listings)
          .innerJoin(
            sellerProfiles,
            eq(listings.sellerId, sellerProfiles.id)
          )
          .innerJoin(books, eq(listings.bookId, books.id))
          .where(eq(listings.id, reqItem.listingId))
          .limit(1);

        if (!listingRow) {
          throw new DomainError('Selected book offer no longer exists.', 404);
        }
        if (
          listingRow.status !== 'active' ||
          listingRow.verificationStatus !== 'approved'
        ) {
          throw new DomainError(
            `"${listingRow.title}" is currently unavailable from this seller.`,
            409
          );
        }

        const [decremented] = await tx
          .update(listings)
          .set({
            stockQty: sql`${listings.stockQty} - ${qty}`,
          })
          .where(
            and(
              eq(listings.id, reqItem.listingId),
              eq(listings.status, 'active'),
              gte(listings.stockQty, qty)
            )
          )
          .returning();

        if (!decremented) {
          throw new DomainError(
            `Insufficient stock for "${listingRow.title}". Only ${listingRow.stockQty} left.`,
            409
          );
        }

        resolvedItems.push({
          listingId: listingRow.id,
          quantity: qty,
          sellerId: listingRow.sellerId,
          commissionBps: listingRow.commissionBps,
          bookId: listingRow.bookId,
          title: listingRow.title,
          author: listingRow.author,
          condition: listingRow.condition,
          priceCents: listingRow.priceCents,
        });
      }

      const itemsBySeller = new Map<number, typeof resolvedItems>();
      for (const item of resolvedItems) {
        const list = itemsBySeller.get(item.sellerId) ?? [];
        list.push(item);
        itemsBySeller.set(item.sellerId, list);
      }

      let grandTotalCents = 0;
      const sellerSummaries = Array.from(itemsBySeller.entries()).map(
        ([sellerId, sellerItems]) => {
          const subtotalCents = sellerItems.reduce(
            (sum, i) => sum + i.priceCents * i.quantity,
            0
          );
          const shippingCents =
            subtotalCents >= freeThresholdCents ? 0 : shippingFeeCents;
          const commissionBps = sellerItems[0].commissionBps;
          const commissionCents = Math.round(
            (subtotalCents * commissionBps) / 10000
          );
          const sellerNetCents = subtotalCents - commissionCents;
          grandTotalCents += subtotalCents + shippingCents;
          return {
            sellerId,
            sellerItems,
            subtotalCents,
            shippingCents,
            commissionCents,
            sellerNetCents,
          };
        }
      );

      const stamp = Date.now().toString().slice(-6);
      const rand = Math.floor(100 + Math.random() * 900);
      const orderNumber = `SK-${stamp}-${rand}`;

      const [parentOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          buyerId: input.buyerId,
          shippingName: input.shippingName.trim(),
          shippingPhone: input.shippingPhone.trim(),
          shippingAddress: input.shippingAddress.trim(),
          shippingCity: input.shippingCity.trim(),
          shippingPostalCode: input.shippingPostalCode.trim(),
          paymentMethod: 'cod',
          totalCents: grandTotalCents,
        })
        .returning();

      const createdSubOrders = [];
      let index = 1;
      for (const summary of sellerSummaries) {
        const subOrderNumber = `${orderNumber}-S${index++}`;
        const [subOrder] = await tx
          .insert(subOrders)
          .values({
            subOrderNumber,
            orderId: parentOrder.id,
            sellerId: summary.sellerId,
            fulfillmentStatus: 'pending',
            codStatus: 'unpaid',
            subtotalCents: summary.subtotalCents,
            shippingCents: summary.shippingCents,
            commissionCents: summary.commissionCents,
            sellerNetCents: summary.sellerNetCents,
            trackingNote: 'Awaiting seller confirmation for Cash on Delivery.',
          })
          .returning();

        for (const item of summary.sellerItems) {
          await tx.insert(orderItems).values({
            subOrderId: subOrder.id,
            listingId: item.listingId,
            bookId: item.bookId,
            titleSnapshot: item.title,
            authorSnapshot: item.author,
            conditionSnapshot: item.condition,
            unitPriceCents: item.priceCents,
            quantity: item.quantity,
          });
        }
        createdSubOrders.push(subOrder);
      }

      return {
        order: parentOrder,
        subOrders: createdSubOrders,
      };
    });

    return result;
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in createCodOrder:', error);
    throw new Error('Failed to place COD order. Please try again.', {
      cause: error,
    });
  }
}

export async function getBuyerOrders(buyerId: number) {
  try {
    const buyerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.buyerId, buyerId))
      .orderBy(desc(orders.createdAt));

    if (buyerOrders.length === 0) return [];

    const orderIds = buyerOrders.map((o) => o.id);
    const allSubOrders = await db
      .select({
        id: subOrders.id,
        subOrderNumber: subOrders.subOrderNumber,
        orderId: subOrders.orderId,
        sellerId: subOrders.sellerId,
        fulfillmentStatus: subOrders.fulfillmentStatus,
        codStatus: subOrders.codStatus,
        subtotalCents: subOrders.subtotalCents,
        shippingCents: subOrders.shippingCents,
        commissionCents: subOrders.commissionCents,
        sellerNetCents: subOrders.sellerNetCents,
        trackingNote: subOrders.trackingNote,
        createdAt: subOrders.createdAt,
        updatedAt: subOrders.updatedAt,
        storeName: sellerProfiles.storeName,
        sellerCity: sellerProfiles.city,
      })
      .from(subOrders)
      .innerJoin(sellerProfiles, eq(subOrders.sellerId, sellerProfiles.id))
      .where(inArray(subOrders.orderId, orderIds));

    const subOrderIds = allSubOrders.map((s) => s.id);
    const items =
      subOrderIds.length > 0
        ? await db
            .select()
            .from(orderItems)
            .where(inArray(orderItems.subOrderId, subOrderIds))
        : [];

    const existingReviews = await db
      .select()
      .from(reviews)
      .where(eq(reviews.buyerId, buyerId));

    return buyerOrders.map((order) => ({
      ...order,
      subOrders: allSubOrders
        .filter((s) => s.orderId === order.id)
        .map((sub) => ({
          ...sub,
          items: items
            .filter((i) => i.subOrderId === sub.id)
            .map((item) => ({
              ...item,
              reviewed: existingReviews.some(
                (r) => r.subOrderId === sub.id && r.bookId === item.bookId
              ),
            })),
        })),
    }));
  } catch (error) {
    console.error('Database query failed in getBuyerOrders:', error);
    throw new Error('Failed to load your orders.', { cause: error });
  }
}

export async function submitVerifiedReview(input: {
  buyerId: number;
  subOrderId: number;
  bookId: number;
  rating: number;
  comment: string;
}) {
  try {
    if (input.rating < 1 || input.rating > 5) {
      throw new DomainError('Rating must be between 1 and 5.', 400);
    }

    const [sub] = await db
      .select({
        id: subOrders.id,
        fulfillmentStatus: subOrders.fulfillmentStatus,
        buyerId: orders.buyerId,
      })
      .from(subOrders)
      .innerJoin(orders, eq(subOrders.orderId, orders.id))
      .where(eq(subOrders.id, input.subOrderId))
      .limit(1);

    if (!sub || sub.buyerId !== input.buyerId) {
      throw new DomainError('Order not found for your account.', 404);
    }
    if (sub.fulfillmentStatus !== 'delivered') {
      throw new DomainError(
        'Reviews can only be submitted after delivery.',
        400
      );
    }

    const [item] = await db
      .select()
      .from(orderItems)
      .where(
        and(
          eq(orderItems.subOrderId, input.subOrderId),
          eq(orderItems.bookId, input.bookId)
        )
      )
      .limit(1);

    if (!item) {
      throw new DomainError('Book was not part of this order.', 400);
    }

    const [existing] = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.buyerId, input.buyerId),
          eq(reviews.subOrderId, input.subOrderId),
          eq(reviews.bookId, input.bookId)
        )
      )
      .limit(1);

    if (existing) {
      throw new DomainError('You already reviewed this delivered book.', 409);
    }

    const [created] = await db
      .insert(reviews)
      .values({
        buyerId: input.buyerId,
        subOrderId: input.subOrderId,
        bookId: input.bookId,
        rating: input.rating,
        comment: input.comment.trim(),
      })
      .returning();

    return created;
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database query failed in submitVerifiedReview:', error);
    throw new Error('Failed to save review.', { cause: error });
  }
}

export async function createSellSubmission(input: {
  userId: number | null;
  fullName: string;
  phone: string;
  location: string;
  preferredMethod: string;
  additionalNotes: string;
  items: {
    bookTitle: string;
    author: string;
    edition: string;
    publicationYear?: number;
    condition: string;
    originalPriceNpr?: number;
    photoUrls: string[];
  }[];
}) {
  try {
    const validMethods = ['instant_purchase', 'consignment', 'exchange'];
    if (!validMethods.includes(input.preferredMethod)) {
      throw new DomainError('Select a valid selling method.', 400);
    }
    if (!input.items || input.items.length === 0) {
      throw new DomainError('Add at least one book to submit.', 400);
    }

    const validConditions = ['like_new', 'good', 'acceptable'];
    for (const item of input.items) {
      if (!item.bookTitle.trim() || !item.author.trim()) {
        throw new DomainError('Book title and author are required for every entry.', 400);
      }
      if (!validConditions.includes(item.condition)) {
        throw new DomainError('Invalid condition grade on submitted book.', 400);
      }
    }

    const stamp = Date.now().toString().slice(-6);
    const rand = Math.floor(100 + Math.random() * 900);
    const submissionCode = `SK-SELL-${stamp}-${rand}`;

    return await db.transaction(async (tx) => {
      const [submission] = await tx
        .insert(sellSubmissions)
        .values({
          submissionCode,
          userId: input.userId,
          fullName: input.fullName.trim(),
          phone: input.phone.trim(),
          location: input.location.trim(),
          preferredMethod: input.preferredMethod,
          additionalNotes: input.additionalNotes.trim(),
          status: 'pending_review',
        })
        .returning();

      const insertedItems = [];
      for (const item of input.items) {
        const sanitizedPhotos = (item.photoUrls || [])
          .filter(
            (u) =>
              typeof u === 'string' &&
              (u.startsWith('data:image/') ||
                u.startsWith('https://') ||
                u.startsWith('http://'))
          )
          .slice(0, 4);

        const [createdItem] = await tx
          .insert(sellSubmissionItems)
          .values({
            submissionId: submission.id,
            bookTitle: item.bookTitle.trim(),
            author: item.author.trim(),
            edition: item.edition.trim(),
            publicationYear: item.publicationYear ?? null,
            condition: item.condition,
            originalPriceCents:
              item.originalPriceNpr && item.originalPriceNpr > 0
                ? Math.round(item.originalPriceNpr * 100)
                : null,
            photoUrlsJson: JSON.stringify(sanitizedPhotos),
          })
          .returning();

        insertedItems.push(createdItem);
      }

      return {
        ...submission,
        items: insertedItems,
      };
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in createSellSubmission:', error);
    throw new Error('Failed to submit your book request.', { cause: error });
  }
}

export async function getUserSellSubmissions(userId: number) {
  try {
    const subs = await db
      .select()
      .from(sellSubmissions)
      .where(eq(sellSubmissions.userId, userId))
      .orderBy(desc(sellSubmissions.createdAt));

    if (subs.length === 0) return [];

    const subIds = subs.map((s) => s.id);
    const items = await db
      .select()
      .from(sellSubmissionItems)
      .where(inArray(sellSubmissionItems.submissionId, subIds));

    return subs.map((sub) => ({
      ...sub,
      items: items
        .filter((i) => i.submissionId === sub.id)
        .map((i) => ({
          ...i,
          photoUrls: JSON.parse(i.photoUrlsJson || '[]') as string[],
        })),
    }));
  } catch (error) {
    console.error('Database query failed in getUserSellSubmissions:', error);
    throw new Error('Failed to load your book submissions.', { cause: error });
  }
}

export async function applyAsSeller(input: {
  userId: number;
  storeName: string;
  phone: string;
  city: string;
  address: string;
  bio: string;
}) {
  try {
    const [existing] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, input.userId))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(sellerProfiles)
        .set({
          storeName: input.storeName.trim(),
          phone: input.phone.trim(),
          city: input.city.trim(),
          address: input.address.trim(),
          bio: input.bio.trim(),
        })
        .where(eq(sellerProfiles.id, existing.id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(sellerProfiles)
      .values({
        userId: input.userId,
        storeName: input.storeName.trim(),
        phone: input.phone.trim(),
        city: input.city.trim(),
        address: input.address.trim(),
        bio: input.bio.trim(),
        verificationStatus: 'pending',
        commissionBps: 1000,
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database query failed in applyAsSeller:', error);
    throw new Error('Failed to submit seller application.', { cause: error });
  }
}

export async function getSellerDashboardData(sellerId: number) {
  try {
    const [profile] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.id, sellerId))
      .limit(1);

    if (!profile) {
      throw new DomainError('Seller profile not found.', 404);
    }

    const sellerListings = await db
      .select({
        id: listings.id,
        bookId: listings.bookId,
        condition: listings.condition,
        conditionNotes: listings.conditionNotes,
        priceCents: listings.priceCents,
        stockQty: listings.stockQty,
        status: listings.status,
        createdAt: listings.createdAt,
        bookTitle: books.title,
        bookAuthor: books.author,
        bookIsbn: books.isbn,
        bookCoverUrl: books.coverUrl,
        categoryName: categories.name,
      })
      .from(listings)
      .innerJoin(books, eq(listings.bookId, books.id))
      .innerJoin(categories, eq(books.categoryId, categories.id))
      .where(eq(listings.sellerId, sellerId))
      .orderBy(desc(listings.createdAt));

    const sellerSubOrders = await db
      .select({
        id: subOrders.id,
        subOrderNumber: subOrders.subOrderNumber,
        orderId: subOrders.orderId,
        fulfillmentStatus: subOrders.fulfillmentStatus,
        codStatus: subOrders.codStatus,
        subtotalCents: subOrders.subtotalCents,
        shippingCents: subOrders.shippingCents,
        commissionCents: subOrders.commissionCents,
        sellerNetCents: subOrders.sellerNetCents,
        trackingNote: subOrders.trackingNote,
        createdAt: subOrders.createdAt,
        updatedAt: subOrders.updatedAt,
        shippingName: orders.shippingName,
        shippingPhone: orders.shippingPhone,
        shippingAddress: orders.shippingAddress,
        shippingCity: orders.shippingCity,
        shippingPostalCode: orders.shippingPostalCode,
      })
      .from(subOrders)
      .innerJoin(orders, eq(subOrders.orderId, orders.id))
      .where(eq(subOrders.sellerId, sellerId))
      .orderBy(desc(subOrders.createdAt));

    const subIds = sellerSubOrders.map((s) => s.id);
    const items =
      subIds.length > 0
        ? await db
            .select()
            .from(orderItems)
            .where(inArray(orderItems.subOrderId, subIds))
        : [];

    const ledger = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.sellerId, sellerId))
      .orderBy(desc(ledgerEntries.createdAt));

    return {
      profile,
      listings: sellerListings,
      subOrders: sellerSubOrders.map((s) => ({
        ...s,
        items: items.filter((i) => i.subOrderId === s.id),
      })),
      ledger,
    };
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database query failed in getSellerDashboardData:', error);
    throw new Error('Failed to load seller studio data.', { cause: error });
  }
}

export async function createSellerListing(input: {
  sellerId: number;
  bookId?: number;
  newBook?: {
    categoryId: number;
    isbn: string;
    title: string;
    author: string;
    publisher: string;
    publicationYear?: number;
    edition: string;
    academicLevel?: string;
    subject?: string;
    description: string;
  };
  condition: string;
  conditionNotes: string;
  priceCents: number;
  stockQty: number;
}) {
  try {
    const validConditions = ['new', 'like_new', 'good', 'acceptable'];
    if (!validConditions.includes(input.condition)) {
      throw new DomainError('Invalid condition grade.', 400);
    }
    if (!Number.isInteger(input.priceCents) || input.priceCents <= 0) {
      throw new DomainError('Price must be greater than zero.', 400);
    }
    if (!Number.isInteger(input.stockQty) || input.stockQty < 0) {
      throw new DomainError('Stock quantity cannot be negative.', 400);
    }

    return await db.transaction(async (tx) => {
      let targetBookId = input.bookId;

      if (!targetBookId) {
        if (!input.newBook) {
          throw new DomainError(
            'Select an existing book or provide new book details.',
            400
          );
        }
        const cleanIsbn = input.newBook.isbn.trim();
        const [existingIsbn] = await tx
          .select()
          .from(books)
          .where(eq(books.isbn, cleanIsbn))
          .limit(1);

        if (existingIsbn) {
          throw new DomainError(
            'A canonical book with this ISBN already exists. Select it from the catalog list instead.',
            409
          );
        }

        const [createdBook] = await tx
          .insert(books)
          .values({
            categoryId: input.newBook.categoryId,
            isbn: cleanIsbn,
            title: input.newBook.title.trim(),
            author: input.newBook.author.trim(),
            publisher: input.newBook.publisher.trim(),
            publicationYear: input.newBook.publicationYear ?? null,
            edition: input.newBook.edition.trim() || 'Standard Edition',
            academicLevel: input.newBook.academicLevel || 'general',
            subject: input.newBook.subject?.trim() || 'General',
            description: input.newBook.description.trim(),
            coverUrl: '',
            featured: false,
          })
          .returning();

        targetBookId = createdBook.id;
      } else {
        const [foundBook] = await tx
          .select()
          .from(books)
          .where(eq(books.id, targetBookId))
          .limit(1);
        if (!foundBook) {
          throw new DomainError('Selected canonical book not found.', 404);
        }
      }

      const [createdListing] = await tx
        .insert(listings)
        .values({
          sellerId: input.sellerId,
          bookId: targetBookId,
          condition: input.condition,
          conditionNotes: input.conditionNotes.trim(),
          priceCents: input.priceCents,
          stockQty: input.stockQty,
          status: 'active',
        })
        .returning();

      return createdListing;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database query failed in createSellerListing:', error);
    throw new Error('Failed to publish book listing.', { cause: error });
  }
}

export async function updateSellerListing(input: {
  sellerId: number;
  listingId: number;
  priceCents?: number;
  stockQty?: number;
  status?: string;
  conditionNotes?: string;
}) {
  try {
    const [existing] = await db
      .select()
      .from(listings)
      .where(
        and(eq(listings.id, input.listingId), eq(listings.sellerId, input.sellerId))
      )
      .limit(1);

    if (!existing) {
      throw new DomainError('Listing not found for your store.', 404);
    }
    if (existing.status === 'suspended') {
      throw new DomainError(
        'Suspended listings cannot be modified by sellers. Contact an administrator.',
        403
      );
    }

    const nextPrice =
      input.priceCents !== undefined ? input.priceCents : existing.priceCents;
    const nextStock =
      input.stockQty !== undefined ? input.stockQty : existing.stockQty;
    const nextStatus =
      input.status && ['active', 'paused'].includes(input.status)
        ? input.status
        : existing.status;

    if (!Number.isInteger(nextPrice) || nextPrice <= 0) {
      throw new DomainError('Price must be greater than zero.', 400);
    }
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      throw new DomainError('Stock cannot be negative.', 400);
    }

    const [updated] = await db
      .update(listings)
      .set({
        priceCents: nextPrice,
        stockQty: nextStock,
        status: nextStatus,
        conditionNotes:
          input.conditionNotes !== undefined
            ? input.conditionNotes.trim()
            : existing.conditionNotes,
      })
      .where(eq(listings.id, existing.id))
      .returning();

    return updated;
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database query failed in updateSellerListing:', error);
    throw new Error('Failed to update listing.', { cause: error });
  }
}

export async function advanceSubOrderStatus(input: {
  sellerId?: number;
  adminUserId?: number;
  subOrderId: number;
  nextStatus: string;
  trackingNote?: string;
}) {
  try {
    const allowedTransitions: Record<string, string[]> = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
    };

    return await db.transaction(async (tx) => {
      const conditionClause = input.sellerId
        ? and(
            eq(subOrders.id, input.subOrderId),
            eq(subOrders.sellerId, input.sellerId)
          )
        : eq(subOrders.id, input.subOrderId);

      const [sub] = await tx
        .select()
        .from(subOrders)
        .where(conditionClause)
        .limit(1);

      if (!sub) {
        throw new DomainError('Sub-order not found.', 404);
      }

      const validNext = allowedTransitions[sub.fulfillmentStatus] || [];
      if (!validNext.includes(input.nextStatus)) {
        throw new DomainError(
          `Cannot transition sub-order from "${sub.fulfillmentStatus}" to "${input.nextStatus}".`,
          400
        );
      }

      if (input.nextStatus === 'cancelled') {
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.subOrderId, sub.id));

        for (const item of items) {
          await tx
            .update(listings)
            .set({
              stockQty: sql`${listings.stockQty} + ${item.quantity}`,
            })
            .where(eq(listings.id, item.listingId));
        }
      }

      let nextCodStatus = sub.codStatus;
      if (input.nextStatus === 'delivered') {
        nextCodStatus = 'collected_by_seller';
        await tx.insert(ledgerEntries).values([
          {
            sellerId: sub.sellerId,
            subOrderId: sub.id,
            entryType: 'cod_sale',
            amountCents: sub.subtotalCents,
            description: `COD gross collected on ${sub.subOrderNumber}`,
            settlementStatus: 'settled',
          },
          {
            sellerId: sub.sellerId,
            subOrderId: sub.id,
            entryType: 'platform_commission',
            amountCents: -sub.commissionCents,
            description: `Platform commission fee for ${sub.subOrderNumber}`,
            settlementStatus: 'open',
          },
        ]);
      }

      const [updated] = await tx
        .update(subOrders)
        .set({
          fulfillmentStatus: input.nextStatus,
          codStatus: nextCodStatus,
          trackingNote:
            input.trackingNote !== undefined && input.trackingNote.trim()
              ? input.trackingNote.trim()
              : sub.trackingNote,
          updatedAt: new Date(),
        })
        .where(eq(subOrders.id, sub.id))
        .returning();

      if (input.adminUserId) {
        await tx.insert(auditLogs).values({
          actorId: input.adminUserId,
          actionType: `suborder_${input.nextStatus}`,
          targetEntity: 'sub_order',
          targetId: sub.id,
          details: `Admin updated ${sub.subOrderNumber} to ${input.nextStatus}.`,
        });
      }

      return updated;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in advanceSubOrderStatus:', error);
    throw new Error('Failed to update sub-order status.', { cause: error });
  }
}

export async function getAdminDashboardData() {
  try {
    const [
      allUsers,
      allSellers,
      allCategories,
      allBooks,
      allListings,
      allOrders,
      allSubOrders,
      allLedger,
      allSubmissions,
      allSubmissionItems,
      settingsMap,
      recentAudit,
    ] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db
        .select({
          id: sellerProfiles.id,
          userId: sellerProfiles.userId,
          storeName: sellerProfiles.storeName,
          phone: sellerProfiles.phone,
          city: sellerProfiles.city,
          address: sellerProfiles.address,
          bio: sellerProfiles.bio,
          verificationStatus: sellerProfiles.verificationStatus,
          commissionBps: sellerProfiles.commissionBps,
          createdAt: sellerProfiles.createdAt,
          ownerEmail: users.email,
          ownerName: users.fullName,
        })
        .from(sellerProfiles)
        .innerJoin(users, eq(sellerProfiles.userId, users.id))
        .orderBy(desc(sellerProfiles.createdAt)),
      db.select().from(categories).orderBy(categories.name),
      db.select().from(books).orderBy(desc(books.createdAt)),
      db
        .select({
          id: listings.id,
          bookId: listings.bookId,
          sellerId: listings.sellerId,
          condition: listings.condition,
          conditionNotes: listings.conditionNotes,
          priceCents: listings.priceCents,
          stockQty: listings.stockQty,
          status: listings.status,
          createdAt: listings.createdAt,
          bookTitle: books.title,
          bookIsbn: books.isbn,
          bookAuthor: books.author,
          academicLevel: books.academicLevel,
          storeName: sellerProfiles.storeName,
          categoryName: categories.name,
        })
        .from(listings)
        .innerJoin(books, eq(listings.bookId, books.id))
        .innerJoin(categories, eq(books.categoryId, categories.id))
        .innerJoin(sellerProfiles, eq(listings.sellerId, sellerProfiles.id))
        .orderBy(desc(listings.createdAt)),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db
        .select({
          id: subOrders.id,
          subOrderNumber: subOrders.subOrderNumber,
          orderId: subOrders.orderId,
          sellerId: subOrders.sellerId,
          fulfillmentStatus: subOrders.fulfillmentStatus,
          codStatus: subOrders.codStatus,
          subtotalCents: subOrders.subtotalCents,
          shippingCents: subOrders.shippingCents,
          commissionCents: subOrders.commissionCents,
          sellerNetCents: subOrders.sellerNetCents,
          trackingNote: subOrders.trackingNote,
          createdAt: subOrders.createdAt,
          storeName: sellerProfiles.storeName,
          orderNumber: orders.orderNumber,
          shippingName: orders.shippingName,
          shippingPhone: orders.shippingPhone,
          shippingCity: orders.shippingCity,
          shippingAddress: orders.shippingAddress,
        })
        .from(subOrders)
        .innerJoin(sellerProfiles, eq(subOrders.sellerId, sellerProfiles.id))
        .innerJoin(orders, eq(subOrders.orderId, orders.id))
        .orderBy(desc(subOrders.createdAt)),
      db
        .select({
          id: ledgerEntries.id,
          sellerId: ledgerEntries.sellerId,
          subOrderId: ledgerEntries.subOrderId,
          entryType: ledgerEntries.entryType,
          amountCents: ledgerEntries.amountCents,
          description: ledgerEntries.description,
          settlementStatus: ledgerEntries.settlementStatus,
          createdAt: ledgerEntries.createdAt,
          storeName: sellerProfiles.storeName,
        })
        .from(ledgerEntries)
        .innerJoin(sellerProfiles, eq(ledgerEntries.sellerId, sellerProfiles.id))
        .orderBy(desc(ledgerEntries.createdAt)),
      db.select().from(sellSubmissions).orderBy(desc(sellSubmissions.createdAt)),
      db.select().from(sellSubmissionItems),
      getPlatformSettingsMap(),
      db
        .select({
          id: auditLogs.id,
          actionType: auditLogs.actionType,
          targetEntity: auditLogs.targetEntity,
          targetId: auditLogs.targetId,
          details: auditLogs.details,
          createdAt: auditLogs.createdAt,
          actorEmail: users.email,
        })
        .from(auditLogs)
        .innerJoin(users, eq(auditLogs.actorId, users.id))
        .orderBy(desc(auditLogs.createdAt))
        .limit(40),
    ]);

    const buyers = allUsers.map((u) => {
      const userOrders = allOrders.filter((o) => o.buyerId === u.id);
      const totalSpentCents = userOrders.reduce((s, o) => s + o.totalCents, 0);
      return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        createdAt: u.createdAt,
        orderCount: userOrders.length,
        totalSpentCents,
      };
    });

    const submissions = allSubmissions.map((sub) => ({
      ...sub,
      items: allSubmissionItems
        .filter((i) => i.submissionId === sub.id)
        .map((i) => ({
          ...i,
          photoUrls: JSON.parse(i.photoUrlsJson || '[]') as string[],
        })),
    }));

    const nonCancelledSubs = allSubOrders.filter(
      (s) => s.fulfillmentStatus !== 'cancelled'
    );
    const totalGmvCents = nonCancelledSubs.reduce(
      (sum, s) => sum + s.subtotalCents,
      0
    );
    const totalCommissionCents = allSubOrders
      .filter((s) => s.fulfillmentStatus === 'delivered')
      .reduce((sum, s) => sum + s.commissionCents, 0);
    const openCodCommissionCents = allSubOrders
      .filter(
        (s) =>
          s.fulfillmentStatus === 'delivered' &&
          s.codStatus === 'collected_by_seller'
      )
      .reduce((sum, s) => sum + s.commissionCents, 0);
    const activeStockUnits = allListings
      .filter((l) => l.status === 'active')
      .reduce((sum, l) => sum + l.stockQty, 0);

    // Real analytics derived strictly from stored DB rows
    const conditionBreakdown = ['new', 'like_new', 'good', 'acceptable'].map(
      (cond) => {
        const matching = allListings.filter(
          (l) => l.condition === cond && l.status === 'active'
        );
        return {
          condition: cond,
          listingCount: matching.length,
          stockUnits: matching.reduce((s, l) => s + l.stockQty, 0),
        };
      }
    );

    const methodBreakdown = ['instant_purchase', 'consignment', 'exchange'].map(
      (method) => ({
        method,
        count: allSubmissions.filter((s) => s.preferredMethod === method)
          .length,
      })
    );

    return {
      kpis: {
        totalGmvCents,
        totalCommissionCents,
        openCodCommissionCents,
        approvedSellersCount: allSellers.filter(
          (s) => s.verificationStatus === 'approved'
        ).length,
        pendingSellersCount: allSellers.filter(
          (s) => s.verificationStatus === 'pending'
        ).length,
        activeListingsCount: allListings.filter((l) => l.status === 'active')
          .length,
        activeStockUnits,
        catalogBooksCount: allBooks.length,
        totalSubOrdersCount: allSubOrders.length,
        pendingSubmissionsCount: allSubmissions.filter(
          (s) => s.status === 'pending_review'
        ).length,
        totalBuyersCount: buyers.length,
      },
      buyers,
      sellers: allSellers,
      categories: allCategories,
      listings: allListings,
      subOrders: allSubOrders,
      ledger: allLedger,
      submissions,
      settings: settingsMap,
      analytics: {
        conditionBreakdown,
        methodBreakdown,
      },
      auditLogs: recentAudit,
    };
  } catch (error) {
    console.error('Database query failed in getAdminDashboardData:', error);
    throw new Error('Failed to load admin console data.', { cause: error });
  }
}

export async function reviewSellSubmission(input: {
  adminUserId: number;
  submissionId: number;
  status: string;
  quotedTotalNpr?: number;
  adminNotes?: string;
}) {
  try {
    const valid = [
      'pending_review',
      'offer_sent',
      'accepted',
      'acquired',
      'declined',
    ];
    if (!valid.includes(input.status)) {
      throw new DomainError('Invalid submission review status.', 400);
    }

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(sellSubmissions)
        .where(eq(sellSubmissions.id, input.submissionId))
        .limit(1);

      if (!existing) {
        throw new DomainError('Sell submission not found.', 404);
      }

      const [updated] = await tx
        .update(sellSubmissions)
        .set({
          status: input.status,
          quotedTotalCents:
            input.quotedTotalNpr !== undefined && input.quotedTotalNpr >= 0
              ? Math.round(input.quotedTotalNpr * 100)
              : existing.quotedTotalCents,
          adminNotes:
            input.adminNotes !== undefined
              ? input.adminNotes.trim()
              : existing.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(sellSubmissions.id, input.submissionId))
        .returning();

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: `submission_${input.status}`,
        targetEntity: 'sell_submission',
        targetId: updated.id,
        details: `Reviewed ${updated.submissionCode} (${updated.fullName}) -> ${input.status}.`,
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in reviewSellSubmission:', error);
    throw new Error('Failed to update submission review.', { cause: error });
  }
}

export async function updatePlatformSettings(input: {
  adminUserId: number;
  settings: Record<string, string>;
}) {
  try {
    const allowedKeys = [
      'commission_bps',
      'cod_fee_cents',
      'free_shipping_threshold_cents',
      'support_phone',
      'support_email',
    ];

    for (const numericKey of [
      'commission_bps',
      'cod_fee_cents',
      'free_shipping_threshold_cents',
    ]) {
      if (input.settings[numericKey] !== undefined) {
        const num = Number(input.settings[numericKey]);
        if (!Number.isFinite(num) || num < 0) {
          throw new DomainError(`Invalid numeric value for ${numericKey}.`, 400);
        }
        if (numericKey === 'commission_bps' && num > 5000) {
          throw new DomainError('Commission rate cannot exceed 50%.', 400);
        }
      }
    }

    return await db.transaction(async (tx) => {
      for (const key of allowedKeys) {
        if (input.settings[key] !== undefined) {
          const val = String(input.settings[key]).trim();
          await tx
            .insert(platformSettings)
            .values({ key, value: val })
            .onConflictDoUpdate({
              target: platformSettings.key,
              set: { value: val, updatedAt: new Date() },
            });
        }
      }

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: 'settings_updated',
        targetEntity: 'platform_settings',
        targetId: 1,
        details: 'Updated marketplace commission & COD delivery settings.',
      });

      return getPlatformSettingsMap();
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in updatePlatformSettings:', error);
    throw new Error('Failed to save platform settings.', { cause: error });
  }
}

export async function updateSellerVerification(input: {
  adminUserId: number;
  sellerProfileId: number;
  verificationStatus: string;
}) {
  try {
    if (!['approved', 'pending', 'suspended'].includes(input.verificationStatus)) {
      throw new DomainError('Invalid verification status.', 400);
    }

    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(sellerProfiles)
        .set({ verificationStatus: input.verificationStatus })
        .where(eq(sellerProfiles.id, input.sellerProfileId))
        .returning();

      if (!updated) {
        throw new DomainError('Seller profile not found.', 404);
      }

      if (input.verificationStatus === 'approved') {
        const [owner] = await tx
          .select()
          .from(users)
          .where(eq(users.id, updated.userId))
          .limit(1);
        if (owner && owner.role === 'buyer') {
          await tx
            .update(users)
            .set({ role: 'seller' })
            .where(eq(users.id, owner.id));
        }
      }

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: `seller_${input.verificationStatus}`,
        targetEntity: 'seller_profile',
        targetId: updated.id,
        details: `Store "${updated.storeName}" marked ${input.verificationStatus}.`,
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in updateSellerVerification:', error);
    throw new Error('Failed to update seller verification status.', {
      cause: error,
    });
  }
}

export async function moderateListing(input: {
  adminUserId: number;
  listingId: number;
  status: string;
}) {
  try {
    if (!['active', 'suspended'].includes(input.status)) {
      throw new DomainError('Invalid moderation status.', 400);
    }

    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(listings)
        .set({ status: input.status })
        .where(eq(listings.id, input.listingId))
        .returning();

      if (!updated) {
        throw new DomainError('Listing not found.', 404);
      }

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: `listing_${input.status}`,
        targetEntity: 'listing',
        targetId: updated.id,
        details: `Listing #${updated.id} set to ${input.status}.`,
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in moderateListing:', error);
    throw new Error('Failed to moderate listing.', { cause: error });
  }
}

export async function createCategory(input: {
  adminUserId: number;
  name: string;
  description: string;
}) {
  try {
    const cleanName = input.name.trim();
    if (!cleanName) {
      throw new DomainError('Category name is required.', 400);
    }
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(categories)
        .where(eq(categories.slug, slug))
        .limit(1);

      if (existing) {
        throw new DomainError('Category already exists.', 409);
      }

      const [created] = await tx
        .insert(categories)
        .values({
          name: cleanName,
          slug,
          description: input.description.trim(),
        })
        .returning();

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: 'category_created',
        targetEntity: 'category',
        targetId: created.id,
        details: `Created category "${created.name}".`,
      });

      return created;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in createCategory:', error);
    throw new Error('Failed to create category.', { cause: error });
  }
}

export async function reconcileSubOrderCod(input: {
  adminUserId: number;
  subOrderId: number;
}) {
  try {
    return await db.transaction(async (tx) => {
      const [sub] = await tx
        .select()
        .from(subOrders)
        .where(eq(subOrders.id, input.subOrderId))
        .limit(1);

      if (!sub) {
        throw new DomainError('Sub-order not found.', 404);
      }
      if (sub.fulfillmentStatus !== 'delivered') {
        throw new DomainError(
          'Only delivered COD sub-orders can be reconciled.',
          400
        );
      }
      if (sub.codStatus === 'settled') {
        throw new DomainError('Sub-order COD ledger is already settled.', 409);
      }

      const [updated] = await tx
        .update(subOrders)
        .set({
          codStatus: 'settled',
          updatedAt: new Date(),
        })
        .where(eq(subOrders.id, sub.id))
        .returning();

      await tx
        .update(ledgerEntries)
        .set({ settlementStatus: 'settled' })
        .where(eq(ledgerEntries.subOrderId, sub.id));

      await tx.insert(ledgerEntries).values({
        sellerId: sub.sellerId,
        subOrderId: sub.id,
        entryType: 'payout_settlement',
        amountCents: sub.commissionCents,
        description: `COD commission reconciled & settled for ${sub.subOrderNumber}`,
        settlementStatus: 'settled',
      });

      await tx.insert(auditLogs).values({
        actorId: input.adminUserId,
        actionType: 'cod_reconciled',
        targetEntity: 'sub_order',
        targetId: sub.id,
        details: `Reconciled COD commission (NPR ${(sub.commissionCents / 100).toFixed(0)}) for ${sub.subOrderNumber}.`,
      });

      return updated;
    });
  } catch (error) {
    if (error instanceof DomainError) throw error;
    console.error('Database transaction failed in reconcileSubOrderCod:', error);
    throw new Error('Failed to reconcile COD sub-order.', { cause: error });
  }
}
