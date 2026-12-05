import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  AuthRequest,
  optionalAuth,
  requireAdmin,
  requireApprovedSeller,
  requireAuth,
} from './src/middleware/auth.ts';
import {
  DomainError,
  advanceSubOrderStatus,
  applyAsSeller,
  createCategory,
  createCodOrder,
  createSellSubmission,
  createSellerListing,
  getAdminDashboardData,
  getBookDetail,
  getBuyerOrders,
  getPlatformSettingsMap,
  getSellerDashboardData,
  getUserSellSubmissions,
  listCatalogBooks,
  listCategories,
  listVerifiedReviews,
  moderateListing,
  reconcileSubOrderCod,
  reviewSellSubmission,
  submitVerifiedReview,
  updatePlatformSettings,
  updateSellerListing,
  updateSellerVerification,
} from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '5mb' }));

function handleRouteError(res: express.Response, error: unknown) {
  if (error instanceof DomainError) {
    return res.status(error.status).json({ error: error.message });
  }
  const message =
    error instanceof Error ? error.message : 'Unexpected server error.';
  return res.status(500).json({ error: message });
}

// Public Catalog & Storefront Config Routes
app.get('/api/settings/public', async (_req, res) => {
  try {
    const settings = await getPlatformSettingsMap();
    res.json({
      codFeeCents: Number(settings.cod_fee_cents) || 8000,
      freeShippingThresholdCents:
        Number(settings.free_shipping_threshold_cents) || 200000,
      supportPhone: settings.support_phone || '+977-1-5550192',
      supportEmail: settings.support_email || 'support@smartkitab.com.np',
    });
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    const data = await listCategories();
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/reviews/recent', async (_req, res) => {
  try {
    const data = await listVerifiedReviews(6);
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/books', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const categorySlug =
      typeof req.query.category === 'string' ? req.query.category : '';
    const academicLevel =
      typeof req.query.level === 'string' ? req.query.level : '';
    const condition =
      typeof req.query.condition === 'string' ? req.query.condition : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : '';
    const minPriceCents =
      req.query.minPrice && !Number.isNaN(Number(req.query.minPrice))
        ? Math.round(Number(req.query.minPrice) * 100)
        : undefined;
    const maxPriceCents =
      req.query.maxPrice && !Number.isNaN(Number(req.query.maxPrice))
        ? Math.round(Number(req.query.maxPrice) * 100)
        : undefined;
    const inStockOnly = req.query.inStock === 'true';

    const data = await listCatalogBooks({
      q,
      categorySlug,
      academicLevel,
      condition,
      minPriceCents,
      maxPriceCents,
      inStockOnly,
      sort,
    });
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/books/:id', async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }
    const data = await getBookDetail(bookId);
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Sell Books Acquisition Submissions
app.post('/api/sell-submissions', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const {
      fullName,
      phone,
      location,
      preferredMethod,
      additionalNotes,
      items,
    } = req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      !fullName.trim() ||
      typeof phone !== 'string' ||
      !phone.trim() ||
      typeof location !== 'string' ||
      !location.trim()
    ) {
      return res.status(400).json({
        error: 'Full name, phone number, and location are required.',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ error: 'Add at least one book to submit.' });
    }

    const created = await createSellSubmission({
      userId: req.dbUser?.id ?? null,
      fullName,
      phone,
      location,
      preferredMethod: String(preferredMethod || ''),
      additionalNotes:
        typeof additionalNotes === 'string' ? additionalNotes : '',
      items: items.map((item) => {
        const entry =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>)
            : {};
        return {
          bookTitle: String(entry.bookTitle || ''),
          author: String(entry.author || ''),
          edition: typeof entry.edition === 'string' ? entry.edition : '',
          publicationYear: entry.publicationYear
            ? Number(entry.publicationYear)
            : undefined,
          condition: String(entry.condition || 'good'),
          originalPriceNpr: entry.originalPriceNpr
            ? Number(entry.originalPriceNpr)
            : undefined,
          photoUrls: Array.isArray(entry.photoUrls) ? entry.photoUrls : [],
        };
      }),
    });

    res.status(201).json(created);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/sell-submissions/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const data = await getUserSellSubmissions(req.dbUser!.id);
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Authenticated Session Sync
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser,
    sellerProfile: req.sellerProfile,
  });
});

// Buyer COD Checkout & Orders
app.post('/api/orders/cod', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      shippingName,
      shippingPhone,
      shippingAddress,
      shippingCity,
      shippingPostalCode,
      items,
    } = req.body ?? {};

    if (
      typeof shippingName !== 'string' ||
      !shippingName.trim() ||
      typeof shippingPhone !== 'string' ||
      !shippingPhone.trim() ||
      typeof shippingAddress !== 'string' ||
      !shippingAddress.trim() ||
      typeof shippingCity !== 'string' ||
      !shippingCity.trim() ||
      typeof shippingPostalCode !== 'string' ||
      !shippingPostalCode.trim()
    ) {
      return res.status(400).json({
        error:
          'Complete shipping name, phone, street address, city, and postal code.',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required.' });
    }

    const result = await createCodOrder({
      buyerId: req.dbUser!.id,
      shippingName,
      shippingPhone,
      shippingAddress,
      shippingCity,
      shippingPostalCode,
      items: items.map((item) => {
        const entry =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>)
            : {};
        return {
          listingId: Number(entry.listingId),
          quantity: Number(entry.quantity),
        };
      }),
    });

    res.status(201).json(result);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get('/api/orders/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const data = await getBuyerOrders(req.dbUser!.id);
    res.json(data);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { subOrderId, bookId, rating, comment } = req.body ?? {};
    const created = await submitVerifiedReview({
      buyerId: req.dbUser!.id,
      subOrderId: Number(subOrderId),
      bookId: Number(bookId),
      rating: Number(rating),
      comment: typeof comment === 'string' ? comment : '',
    });
    res.status(201).json(created);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Partner Bookstore / Seller Studio Routes
app.post('/api/seller/apply', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { storeName, phone, city, address, bio } = req.body ?? {};
    if (
      typeof storeName !== 'string' ||
      !storeName.trim() ||
      typeof phone !== 'string' ||
      !phone.trim() ||
      typeof city !== 'string' ||
      !city.trim() ||
      typeof address !== 'string' ||
      !address.trim()
    ) {
      return res.status(400).json({
        error: 'Store name, phone, city, and street address are required.',
      });
    }

    const profile = await applyAsSeller({
      userId: req.dbUser!.id,
      storeName,
      phone,
      city,
      address,
      bio: typeof bio === 'string' ? bio : '',
    });
    res.status(201).json(profile);
  } catch (error) {
    handleRouteError(res, error);
  }
});

app.get(
  '/api/seller/dashboard',
  requireAuth,
  requireApprovedSeller,
  async (req: AuthRequest, res) => {
    try {
      const data = await getSellerDashboardData(req.sellerProfile!.id);
      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.post(
  '/api/seller/listings',
  requireAuth,
  requireApprovedSeller,
  async (req: AuthRequest, res) => {
    try {
      const {
        bookId,
        newBook,
        condition,
        conditionNotes,
        priceCents,
        stockQty,
      } = req.body ?? {};

      const created = await createSellerListing({
        sellerId: req.sellerProfile!.id,
        bookId: bookId ? Number(bookId) : undefined,
        newBook: newBook
          ? {
              categoryId: Number(newBook.categoryId),
              isbn: String(newBook.isbn || ''),
              title: String(newBook.title || ''),
              author: String(newBook.author || ''),
              publisher: String(newBook.publisher || ''),
              publicationYear: newBook.publicationYear
                ? Number(newBook.publicationYear)
                : undefined,
              edition: String(newBook.edition || 'Standard Edition'),
              academicLevel: String(newBook.academicLevel || 'general'),
              subject: String(newBook.subject || 'General'),
              description: String(newBook.description || ''),
            }
          : undefined,
        condition: String(condition || ''),
        conditionNotes:
          typeof conditionNotes === 'string' ? conditionNotes : '',
        priceCents: Number(priceCents),
        stockQty: Number(stockQty),
      });

      res.status(201).json(created);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/seller/listings/:id',
  requireAuth,
  requireApprovedSeller,
  async (req: AuthRequest, res) => {
    try {
      const listingId = Number(req.params.id);
      const { priceCents, stockQty, status, conditionNotes } = req.body ?? {};
      const updated = await updateSellerListing({
        sellerId: req.sellerProfile!.id,
        listingId,
        priceCents: priceCents !== undefined ? Number(priceCents) : undefined,
        stockQty: stockQty !== undefined ? Number(stockQty) : undefined,
        status: typeof status === 'string' ? status : undefined,
        conditionNotes:
          typeof conditionNotes === 'string' ? conditionNotes : undefined,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/seller/sub-orders/:id/status',
  requireAuth,
  requireApprovedSeller,
  async (req: AuthRequest, res) => {
    try {
      const subOrderId = Number(req.params.id);
      const { nextStatus, trackingNote } = req.body ?? {};
      const updated = await advanceSubOrderStatus({
        sellerId: req.sellerProfile!.id,
        subOrderId,
        nextStatus: String(nextStatus || ''),
        trackingNote:
          typeof trackingNote === 'string' ? trackingNote : undefined,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

// Admin Operations Console Routes
app.get(
  '/api/admin/dashboard',
  requireAuth,
  requireAdmin,
  async (_req: AuthRequest, res) => {
    try {
      const data = await getAdminDashboardData();
      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/admin/sellers/:id/verification',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const sellerProfileId = Number(req.params.id);
      const { verificationStatus } = req.body ?? {};
      const updated = await updateSellerVerification({
        adminUserId: req.dbUser!.id,
        sellerProfileId,
        verificationStatus: String(verificationStatus || ''),
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/admin/listings/:id/moderation',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const listingId = Number(req.params.id);
      const { status } = req.body ?? {};
      const updated = await moderateListing({
        adminUserId: req.dbUser!.id,
        listingId,
        status: String(status || ''),
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.post(
  '/api/admin/categories',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const { name, description } = req.body ?? {};
      const created = await createCategory({
        adminUserId: req.dbUser!.id,
        name: String(name || ''),
        description: typeof description === 'string' ? description : '',
      });
      res.status(201).json(created);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/admin/sub-orders/:id/status',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const subOrderId = Number(req.params.id);
      const { nextStatus, trackingNote } = req.body ?? {};
      const updated = await advanceSubOrderStatus({
        adminUserId: req.dbUser!.id,
        subOrderId,
        nextStatus: String(nextStatus || ''),
        trackingNote:
          typeof trackingNote === 'string' ? trackingNote : undefined,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.post(
  '/api/admin/sub-orders/:id/reconcile',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const subOrderId = Number(req.params.id);
      const updated = await reconcileSubOrderCod({
        adminUserId: req.dbUser!.id,
        subOrderId,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.patch(
  '/api/admin/submissions/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const submissionId = Number(req.params.id);
      const { status, quotedTotalNpr, adminNotes } = req.body ?? {};
      const updated = await reviewSellSubmission({
        adminUserId: req.dbUser!.id,
        submissionId,
        status: String(status || ''),
        quotedTotalNpr:
          quotedTotalNpr !== undefined && quotedTotalNpr !== ''
            ? Number(quotedTotalNpr)
            : undefined,
        adminNotes: typeof adminNotes === 'string' ? adminNotes : undefined,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

app.put(
  '/api/admin/settings',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const settings = req.body ?? {};
      const updated = await updatePlatformSettings({
        adminUserId: req.dbUser!.id,
        settings,
      });
      res.json(updated);
    } catch (error) {
      handleRouteError(res, error);
    }
  }
);

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Kitab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
