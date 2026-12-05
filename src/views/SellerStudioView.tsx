import React, { useCallback, useEffect, useState } from 'react';
import { BookPlus, CheckCircle2, Clock, Pause, Play, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import {
  formatCodStatus,
  formatCondition,
  formatFulfillmentStatus,
  formatPrice,
  formatShortDate,
} from '../lib/format.ts';
import { inputClassName } from '../components/ui/Primitives.tsx';
import { CatalogBook, Category, SellerDashboardData } from '../types.ts';

interface SellerStudioViewProps {
  onOpenAdmin?: () => void;
}

export function SellerStudioView({ onOpenAdmin }: SellerStudioViewProps) {
  const {
    dbUser,
    sellerProfile,
    signInWithGoogle,
    refreshProfile,
    getFreshToken,
  } = useAuth();

  const [tab, setTab] = useState<'inventory' | 'orders' | 'ledger'>('inventory');
  const [dashboard, setDashboard] = useState<SellerDashboardData | null>(null);
  const [catalogBooks, setCatalogBooks] = useState<CatalogBook[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [applying, setApplying] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [listingMode, setListingMode] = useState<'existing' | 'new'>('existing');
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [newCategoryId, setNewCategoryId] = useState<string>('');
  const [newIsbn, setNewIsbn] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPublisher, setNewPublisher] = useState('');
  const [newEdition, setNewEdition] = useState('Standard Edition');
  const [newAcademicLevel, setNewAcademicLevel] = useState('bachelors');
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [condition, setCondition] = useState('good');
  const [conditionNotes, setConditionNotes] = useState('');
  const [priceNpr, setPriceNpr] = useState('450');
  const [stockQty, setStockQty] = useState('1');
  const [savingListing, setSavingListing] = useState(false);

  const [trackingDrafts, setTrackingDrafts] = useState<Record<number, string>>(
    {}
  );

  const loadStudio = useCallback(async () => {
    if (!dbUser || sellerProfile?.verificationStatus !== 'approved') return;
    setLoading(true);
    setError(null);
    try {
      const token = await getFreshToken();
      const [studioData, booksData, catsData] = await Promise.all([
        apiFetch<SellerDashboardData>('/api/seller/dashboard', { token }),
        apiFetch<CatalogBook[]>('/api/books'),
        apiFetch<Category[]>('/api/categories'),
      ]);
      setDashboard(studioData);
      setCatalogBooks(booksData);
      setCategories(catsData);
      if (booksData.length > 0 && !selectedBookId) {
        setSelectedBookId(String(booksData[0].id));
      }
      if (catsData.length > 0 && !newCategoryId) {
        setNewCategoryId(String(catsData[0].id));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load Partner Portal.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    dbUser,
    sellerProfile?.verificationStatus,
    getFreshToken,
    selectedBookId,
    newCategoryId,
  ]);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    setError(null);
    try {
      const token = await getFreshToken();
      await apiFetch('/api/seller/apply', {
        method: 'POST',
        token,
        body: { storeName, phone, city, address, bio },
      });
      await refreshProfile();
      setNotice('Store application submitted for administrator verification.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit application.'
      );
    } finally {
      setApplying(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingListing(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      const priceCents = Math.round(parseFloat(priceNpr) * 100);
      await apiFetch('/api/seller/listings', {
        method: 'POST',
        token,
        body: {
          bookId:
            listingMode === 'existing' ? Number(selectedBookId) : undefined,
          newBook:
            listingMode === 'new'
              ? {
                  categoryId: Number(newCategoryId),
                  isbn: newIsbn,
                  title: newTitle,
                  author: newAuthor,
                  publisher: newPublisher,
                  edition: newEdition,
                  academicLevel: newAcademicLevel,
                  subject: newSubject || 'General',
                  description: newDescription,
                }
              : undefined,
          condition,
          conditionNotes,
          priceCents,
          stockQty: Number(stockQty),
        },
      });
      setShowAddForm(false);
      setConditionNotes('');
      setNewIsbn('');
      setNewTitle('');
      setNewAuthor('');
      setNewDescription('');
      setNotice('Listing published to the live Smart Kitab catalogue.');
      await loadStudio();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not publish listing.'
      );
    } finally {
      setSavingListing(false);
    }
  };

  const handleQuickStockOrStatus = async (
    listingId: number,
    patch: { stockQty?: number; status?: string }
  ) => {
    setError(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/seller/listings/${listingId}`, {
        method: 'PATCH',
        token,
        body: patch,
      });
      await loadStudio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update listing.');
    }
  };

  const handleSubOrderAdvance = async (
    subOrderId: number,
    nextStatus: string
  ) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/seller/sub-orders/${subOrderId}/status`, {
        method: 'PATCH',
        token,
        body: {
          nextStatus,
          trackingNote: trackingDrafts[subOrderId],
        },
      });
      setNotice(
        `Shipment updated to "${formatFulfillmentStatus(nextStatus)}".`
      );
      await loadStudio();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to advance shipment.'
      );
    }
  };

  if (!dbUser) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <Store className="w-8 h-8 text-[#1C4532] mx-auto" />
        <h1 className="font-display text-3xl text-[#191815]">
          Partner Bookstore Portal
        </h1>
        <p className="text-sm text-[#524E48] max-w-md mx-auto">
          Sign in with Google to apply as a partner bookstore in Nepal, manage
          your ISBN inventory, and track Cash on Delivery payouts.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  if (!sellerProfile) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-10 pb-16 space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl text-[#191815]">
            Partner Bookstore Application
          </h1>
          <p className="text-sm text-[#524E48]">
            For established bookshops and academic resellers managing live
            inventory in NPR.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
            {error}
          </div>
        )}

        <form
          onSubmit={handleApply}
          className="border border-[#DFD8CC] bg-white rounded-sm p-6 space-y-4"
        >
          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Bookstore Name</span>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Patan Academic Books"
              className={inputClassName}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Dispatch Phone</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+977 98410 55221"
                className={inputClassName}
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>City</span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Kathmandu"
                className={inputClassName}
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Store Address</span>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Bagbazar Road, Kathmandu"
              className={inputClassName}
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Catalogue Focus</span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Second-hand IOE, MBBS, and Loksewa preparation editions."
              className={inputClassName}
            />
          </label>

          <button
            type="submit"
            disabled={applying}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
          >
            {applying ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </div>
    );
  }

  if (sellerProfile.verificationStatus !== 'approved') {
    return (
      <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-16 space-y-5">
        <div className="border border-[#DFD8CC] bg-white rounded-sm p-8 space-y-4">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-[#9A5B13]" />
            <div>
              <h1 className="font-display text-2xl text-[#191815]">
                {sellerProfile.storeName}
              </h1>
              <p className="text-xs text-[#7A746B]">
                Verification Status:{' '}
                <span className="font-semibold text-[#9A5B13] capitalize">
                  {sellerProfile.verificationStatus}
                </span>
              </p>
            </div>
          </div>

          <p className="text-sm text-[#524E48] leading-relaxed">
            {sellerProfile.verificationStatus === 'pending'
              ? 'Your bookstore profile is pending administrator review. Once approved, you can publish stock and fulfill COD orders.'
              : 'Your store profile is currently suspended.'}
          </p>

          {dbUser.role === 'admin' && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
            >
              Open Admin Console to Review
            </button>
          )}
        </div>
      </div>
    );
  }

  const deliveredGrossCents =
    dashboard?.subOrders
      .filter((s) => s.fulfillmentStatus === 'delivered')
      .reduce((sum, s) => sum + s.subtotalCents, 0) ?? 0;

  const totalCommissionCents =
    dashboard?.subOrders
      .filter((s) => s.fulfillmentStatus === 'delivered')
      .reduce((sum, s) => sum + s.commissionCents, 0) ?? 0;

  const netEarningsCents = deliveredGrossCents - totalCommissionCents;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 pb-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD8CC] pb-5">
        <div>
          <p className="text-xs text-[#1C4532] font-semibold">
            Partner Bookstore Portal · {sellerProfile.city}
          </p>
          <h1 className="font-display text-3xl text-[#191815]">
            {sellerProfile.storeName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[#F2EDE4] border border-[#DFD8CC] rounded-sm">
            {(
              [
                ['inventory', 'Inventory'],
                ['orders', 'Shipments'],
                ['ledger', 'Ledger'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#191815]'
                    : 'text-[#524E48] hover:text-[#191815]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setTab('inventory');
              setShowAddForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
          >
            <BookPlus className="w-4 h-4" />
            <span>{showAddForm ? 'Close Form' : 'Add Book Offer'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 bg-[#F2EDE4] border border-[#1C4532]/30 text-xs text-[#1C4532] rounded-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 border border-[#DFD8CC] bg-white rounded-sm">
          <p className="text-xs text-[#7A746B]">Active Listings</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#191815] mt-1">
            {dashboard?.listings.filter((l) => l.status === 'active').length ??
              0}
          </p>
        </div>
        <div className="p-4 border border-[#DFD8CC] bg-white rounded-sm">
          <p className="text-xs text-[#7A746B]">Open Shipments</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#191815] mt-1">
            {dashboard?.subOrders.filter(
              (s) => !['delivered', 'cancelled'].includes(s.fulfillmentStatus)
            ).length ?? 0}
          </p>
        </div>
        <div className="p-4 border border-[#DFD8CC] bg-white rounded-sm">
          <p className="text-xs text-[#7A746B]">Delivered COD Gross</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#191815] mt-1">
            {formatPrice(deliveredGrossCents)}
          </p>
        </div>
        <div className="p-4 border border-[#DFD8CC] bg-white rounded-sm">
          <p className="text-xs text-[#7A746B]">Net Earnings (NPR)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1C4532] mt-1">
            {formatPrice(netEarningsCents)}
          </p>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateListing}
          className="border border-[#1C4532]/40 bg-white rounded-sm p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD8CC] pb-4">
            <h2 className="font-display text-xl text-[#191815]">
              Publish New or Second-Hand Copy
            </h2>
            <div className="inline-flex p-1 bg-[#F2EDE4] border border-[#DFD8CC] rounded-sm">
              <button
                type="button"
                onClick={() => setListingMode('existing')}
                className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  listingMode === 'existing'
                    ? 'bg-white text-[#191815]'
                    : 'text-[#524E48]'
                }`}
              >
                Existing ISBN
              </button>
              <button
                type="button"
                onClick={() => setListingMode('new')}
                className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  listingMode === 'new'
                    ? 'bg-white text-[#191815]'
                    : 'text-[#524E48]'
                }`}
              >
                New Catalogue Title
              </button>
            </div>
          </div>

          {listingMode === 'existing' ? (
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Select Canonical Book</span>
              <select
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className={inputClassName}
              >
                {catalogBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} — {b.author} (ISBN {b.isbn})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>ISBN-13</span>
                <input
                  type="text"
                  required
                  value={newIsbn}
                  onChange={(e) => setNewIsbn(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Category</span>
                <select
                  value={newCategoryId}
                  onChange={(e) => setNewCategoryId(e.target.value)}
                  className={inputClassName}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Book Title</span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={inputClassName}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Author(s)</span>
                <input
                  type="text"
                  required
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  className={inputClassName}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Academic Level</span>
                <select
                  value={newAcademicLevel}
                  onChange={(e) => setNewAcademicLevel(e.target.value)}
                  className={inputClassName}
                >
                  <option value="plus_two">+2 / High School</option>
                  <option value="bachelors">Bachelor&apos;s</option>
                  <option value="masters">Master&apos;s &amp; Research</option>
                  <option value="entrance">Entrance &amp; Loksewa</option>
                  <option value="general">General Reading</option>
                </select>
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Subject</span>
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Civil Engineering"
                  className={inputClassName}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Publisher</span>
                <input
                  type="text"
                  value={newPublisher}
                  onChange={(e) => setNewPublisher(e.target.value)}
                  className={inputClassName}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Edition</span>
                <input
                  type="text"
                  value={newEdition}
                  onChange={(e) => setNewEdition(e.target.value)}
                  className={inputClassName}
                />
              </label>
              <label className="sm:col-span-2 block space-y-1.5 text-xs font-medium text-[#191815]">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className={inputClassName}
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Physical Condition</span>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={inputClassName}
              >
                <option value="new">New Edition</option>
                <option value="like_new">Used · Like New</option>
                <option value="good">Used · Good</option>
                <option value="acceptable">Used · Acceptable</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Selling Price (NPR)</span>
              <input
                type="number"
                min="10"
                required
                value={priceNpr}
                onChange={(e) => setPriceNpr(e.target.value)}
                className={`${inputClassName} font-mono`}
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Available Copies</span>
              <input
                type="number"
                min="1"
                required
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className={`${inputClassName} font-mono`}
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Condition Notes</span>
            <input
              type="text"
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder="Clean unmarked pages, crisp spine."
              className={inputClassName}
            />
          </label>

          <button
            type="submit"
            disabled={savingListing}
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
          >
            {savingListing ? 'Publishing...' : 'Publish Offer'}
          </button>
        </form>
      )}

      {loading && !dashboard ? (
        <div className="h-64 bg-white border border-[#DFD8CC] rounded-sm animate-pulse" />
      ) : tab === 'inventory' ? (
        <div className="border border-[#DFD8CC] bg-white rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFD8CC] bg-[#F2EDE4] text-xs font-semibold text-[#524E48]">
                <th className="py-3 px-4">Book &amp; ISBN</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4 text-right">Price (NPR)</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFD8CC] text-sm">
              {dashboard?.listings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#7A746B]">
                    No inventory listings yet.
                  </td>
                </tr>
              ) : (
                dashboard?.listings.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FBF9F5]">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#191815]">
                        {item.bookTitle}
                      </p>
                      <p className="text-xs text-[#7A746B] font-mono">
                        {item.bookIsbn}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#524E48]">
                      {formatCondition(item.condition)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#191815]">
                      {formatPrice(item.priceCents)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStockOrStatus(item.id, {
                              stockQty: Math.max(0, item.stockQty - 1),
                            })
                          }
                          className="px-1.5 py-0.5 text-xs border border-[#DFD8CC] rounded-sm cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center">{item.stockQty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStockOrStatus(item.id, {
                              stockQty: item.stockQty + 1,
                            })
                          }
                          className="px-1.5 py-0.5 text-xs border border-[#DFD8CC] rounded-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold capitalize">
                      <span
                        className={
                          item.status === 'active'
                            ? 'text-[#1C4532]'
                            : item.status === 'suspended'
                              ? 'text-[#7C2D28]'
                              : 'text-[#9A5B13]'
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {item.status !== 'suspended' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStockOrStatus(item.id, {
                              status:
                                item.status === 'active' ? 'paused' : 'active',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#DFD8CC] rounded-sm hover:bg-[#F2EDE4] cursor-pointer"
                        >
                          {item.status === 'active' ? (
                            <>
                              <Pause className="w-3 h-3" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          {dashboard?.subOrders.length === 0 ? (
            <div className="p-10 border border-[#DFD8CC] bg-white rounded-sm text-center text-sm text-[#7A746B]">
              No incoming COD orders yet.
            </div>
          ) : (
            dashboard?.subOrders.map((sub) => (
              <div
                key={sub.id}
                className="border border-[#DFD8CC] bg-white rounded-sm p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFD8CC] pb-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#191815]">
                        {sub.subOrderNumber}
                      </span>
                      <span className="text-[#7A746B]">·</span>
                      <span className="text-[#524E48]">
                        {formatShortDate(sub.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#191815] mt-1">
                      {sub.shippingName} ({sub.shippingPhone}) —{' '}
                      {sub.shippingAddress}, {sub.shippingCity}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-[#1C4532]">
                      {formatFulfillmentStatus(sub.fulfillmentStatus)}
                    </p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#191815]">
                      {formatPrice(sub.subtotalCents)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-[#524E48]">
                  {sub.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.titleSnapshot} (
                        {formatCondition(item.conditionSnapshot)})
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatPrice(item.unitPriceCents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {!['delivered', 'cancelled'].includes(sub.fulfillmentStatus) && (
                  <div className="pt-3 border-t border-[#DFD8CC] flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={trackingDrafts[sub.id] ?? sub.trackingNote}
                      onChange={(e) =>
                        setTrackingDrafts({
                          ...trackingDrafts,
                          [sub.id]: e.target.value,
                        })
                      }
                      placeholder="Dispatch / courier note..."
                      className="flex-1 min-w-[220px] px-3 py-1.5 text-xs border border-[#DFD8CC] rounded-sm"
                    />
                    <div className="flex items-center gap-2">
                      {sub.fulfillmentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSubOrderAdvance(sub.id, 'confirmed')
                          }
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
                        >
                          Confirm COD
                        </button>
                      )}
                      {sub.fulfillmentStatus === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSubOrderAdvance(sub.id, 'shipped')
                          }
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
                        >
                          Mark Out for Delivery
                        </button>
                      )}
                      {sub.fulfillmentStatus === 'shipped' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSubOrderAdvance(sub.id, 'delivered')
                          }
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
                        >
                          Mark Delivered
                        </button>
                      )}
                      {['pending', 'confirmed'].includes(
                        sub.fulfillmentStatus
                      ) && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSubOrderAdvance(sub.id, 'cancelled')
                          }
                          className="px-3 py-1.5 text-xs font-medium text-[#7C2D28] border border-[#7C2D28]/30 rounded-sm cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="border border-[#DFD8CC] bg-white rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFD8CC] bg-[#F2EDE4] text-xs font-semibold text-[#524E48]">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Settlement</th>
                <th className="py-3 px-4 text-right">Amount (NPR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFD8CC] text-sm">
              {dashboard?.ledger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#7A746B]">
                    Ledger entries appear automatically upon COD delivery.
                  </td>
                </tr>
              ) : (
                dashboard?.ledger.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 text-xs text-[#524E48] font-mono tabular-nums">
                      {formatShortDate(entry.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#191815]">
                      {entry.entryType.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#524E48]">
                      {entry.description}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {formatCodStatus(entry.settlementStatus)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        entry.amountCents < 0
                          ? 'text-[#7C2D28]'
                          : 'text-[#1C4532]'
                      }`}
                    >
                      {formatPrice(entry.amountCents)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
