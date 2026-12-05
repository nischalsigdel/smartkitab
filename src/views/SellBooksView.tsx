import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import {
  formatCondition,
  formatPrice,
  formatSellingMethod,
  formatShortDate,
  formatSubmissionStatus,
} from '../lib/format.ts';
import { inputClassName } from '../components/ui/Primitives.tsx';
import { SellSubmissionRecord } from '../types.ts';

interface SellBooksViewProps {
  onNavigatePartner: () => void;
}

interface BookDraft {
  bookTitle: string;
  author: string;
  edition: string;
  publicationYear: string;
  condition: 'like_new' | 'good' | 'acceptable';
  originalPriceNpr: string;
  photoUrls: string[];
}

const emptyBookDraft = (): BookDraft => ({
  bookTitle: '',
  author: '',
  edition: '',
  publicationYear: '',
  condition: 'good',
  originalPriceNpr: '',
  photoUrls: [],
});

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing failed.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export function SellBooksView({ onNavigatePartner }: SellBooksViewProps) {
  const { dbUser, getFreshToken } = useAuth();

  const [fullName, setFullName] = useState(dbUser?.fullName || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [preferredMethod, setPreferredMethod] = useState<
    'instant_purchase' | 'consignment' | 'exchange'
  >('instant_purchase');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [bookItems, setBookItems] = useState<BookDraft[]>([emptyBookDraft()]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<SellSubmissionRecord | null>(null);
  const [mySubmissions, setMySubmissions] = useState<SellSubmissionRecord[]>(
    []
  );

  useEffect(() => {
    if (dbUser?.fullName && !fullName) {
      setFullName(dbUser.fullName);
    }
  }, [dbUser?.fullName, fullName]);

  const loadMySubmissions = useCallback(async () => {
    if (!dbUser) return;
    try {
      const token = await getFreshToken();
      const data = await apiFetch<SellSubmissionRecord[]>(
        '/api/sell-submissions/mine',
        { token }
      );
      setMySubmissions(data);
    } catch {
      // Ignore if unauthenticated
    }
  }, [dbUser, getFreshToken]);

  useEffect(() => {
    loadMySubmissions();
  }, [loadMySubmissions]);

  const updateBookItem = (index: number, patch: Partial<BookDraft>) => {
    setBookItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handlePhotoUpload = async (
    index: number,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setError(null);
    try {
      const existing = bookItems[index].photoUrls;
      const availableSlots = Math.max(0, 3 - existing.length);
      const selected = Array.from(files).slice(0, availableSlots);
      const compressed = await Promise.all(selected.map(compressImageFile));
      updateBookItem(index, { photoUrls: [...existing, ...compressed] });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to attach book photos.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedReceipt(null);
    setSubmitting(true);

    try {
      const token = dbUser ? await getFreshToken() : null;
      const created = await apiFetch<SellSubmissionRecord>(
        '/api/sell-submissions',
        {
          method: 'POST',
          token,
          body: {
            fullName,
            phone,
            location,
            preferredMethod,
            additionalNotes,
            items: bookItems.map((b) => ({
              bookTitle: b.bookTitle,
              author: b.author,
              edition: b.edition,
              publicationYear: b.publicationYear
                ? Number(b.publicationYear)
                : undefined,
              condition: b.condition,
              originalPriceNpr: b.originalPriceNpr
                ? Number(b.originalPriceNpr)
                : undefined,
              photoUrls: b.photoUrls,
            })),
          },
        }
      );

      setSubmittedReceipt(created);
      setBookItems([emptyBookDraft()]);
      setAdditionalNotes('');
      await loadMySubmissions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit your books.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 pb-16 space-y-12">
      {/* Editorial Intro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#DFD8CC] pb-8">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#7C2D28]">
            Book Acquisition Service
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#191815] leading-tight text-balance">
            Your old books still have value. Turn them into cash or store
            credit.
          </h1>
          <p className="text-sm sm:text-base text-[#524E48] leading-relaxed max-w-2xl">
            Submit one or multiple second-hand books below. All submitted titles
            and photographs are reviewed by our acquisition team before a final
            quotation is confirmed.
          </p>
        </div>

        <div className="lg:col-span-4 lg:text-right">
          <button
            type="button"
            onClick={onNavigatePartner}
            className="text-xs font-semibold text-[#1C4532] hover:underline cursor-pointer"
          >
            Are you a bookstore owner? Open Partner Portal →
          </button>
        </div>
      </div>

      {/* Three Selling Options — Editorial Specification Index (not 3 identical SaaS cards) */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-[#191815]">
          Choose How You Want to Sell
        </h2>

        <div className="border border-[#DFD8CC] bg-white rounded-sm divide-y divide-[#DFD8CC]">
          {[
            {
              key: 'instant_purchase' as const,
              num: '01',
              title: 'Instant Purchase',
              summary: 'Sell your books directly to Smart Kitab.',
              detail:
                'Best for high-demand textbooks, entrance guides, and popular literature. Receive a direct purchase offer after our team reviews your submission.',
            },
            {
              key: 'consignment' as const,
              num: '02',
              title: 'Consignment',
              summary:
                'Let Smart Kitab market and sell your books for an agreed commission.',
              detail:
                'We inspect, catalogue, store, and handle Cash on Delivery dispatch to buyers across Nepal, settling your net NPR payout once sold.',
            },
            {
              key: 'exchange' as const,
              num: '03',
              title: 'Smart Kitab Exchange',
              summary: 'List eligible books for potential buyers.',
              detail:
                'Ideal for niche academic editions or full semester sets you wish to pass directly to fellow students through the Smart Kitab catalogue.',
            },
          ].map((opt) => {
            const active = preferredMethod === opt.key;
            return (
              <div
                key={opt.key}
                className={`p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center transition-colors ${
                  active ? 'bg-[#F2EDE4]/70' : 'bg-white'
                }`}
              >
                <div className="md:col-span-4 flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[#7A746B]">
                    {opt.num}
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-[#191815]">
                      {opt.title}
                    </h3>
                    <p className="text-xs font-medium text-[#1C4532] mt-0.5">
                      {opt.summary}
                    </p>
                  </div>
                </div>

                <p className="md:col-span-6 text-xs sm:text-sm text-[#524E48] leading-relaxed">
                  {opt.detail}
                </p>

                <div className="md:col-span-2 md:text-right">
                  <button
                    type="button"
                    onClick={() => setPreferredMethod(opt.key)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1C4532] text-white border-[#1C4532]'
                        : 'bg-white text-[#191815] border-[#DFD8CC] hover:bg-[#F2EDE4]'
                    }`}
                  >
                    {active ? 'Selected' : 'Select Method'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Book Acquisition Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 border border-[#DFD8CC] bg-white rounded-sm p-6 sm:p-8 space-y-6"
        >
          <div className="border-b border-[#DFD8CC] pb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl text-[#191815]">
                Book Submission Form
              </h2>
              <p className="text-xs text-[#524E48] mt-1">
                Method selected:{' '}
                <strong className="text-[#1C4532]">
                  {formatSellingMethod(preferredMethod)}
                </strong>
              </p>
            </div>
            <span className="text-xs text-[#7A746B]">
              Reviewed prior to valuation confirmation
            </span>
          </div>

          {error && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
              {error}
            </div>
          )}

          {submittedReceipt && (
            <div className="p-4 bg-[#F2EDE4] border border-[#1C4532] rounded-sm space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#1C4532]">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Submission Recorded ({submittedReceipt.submissionCode})
                </span>
              </div>
              <p className="text-[#524E48]">
                We received {submittedReceipt.items.length}{' '}
                {submittedReceipt.items.length === 1 ? 'book' : 'books'} under{' '}
                {formatSellingMethod(submittedReceipt.preferredMethod)}. Our
                team will review condition and edition details before confirming
                your quotation via phone ({submittedReceipt.phone}).
              </p>
            </div>
          )}

          {/* Seller Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Full Name *</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ramesh Adhikari"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Phone Number *</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+977 98410 00000"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Location (City &amp; Area) *</span>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="New Baneshwor, Kathmandu"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Preferred Selling Method *</span>
              <select
                value={preferredMethod}
                onChange={(e) =>
                  setPreferredMethod(
                    e.target.value as
                      | 'instant_purchase'
                      | 'consignment'
                      | 'exchange'
                  )
                }
                className={inputClassName}
              >
                <option value="instant_purchase">
                  Instant Purchase (Direct Sale to Smart Kitab)
                </option>
                <option value="consignment">
                  Consignment (Commission Sale)
                </option>
                <option value="exchange">Smart Kitab Exchange</option>
              </select>
            </label>
          </div>

          {/* Multi-Book Entries */}
          <div className="space-y-4 pt-2 border-t border-[#DFD8CC]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191815]">
                Books to Submit ({bookItems.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setBookItems((prev) => [...prev, emptyBookDraft()])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C4532] border border-[#1C4532] hover:bg-[#F2EDE4] rounded-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Book</span>
              </button>
            </div>

            {bookItems.map((book, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 bg-[#FBF9F5] border border-[#DFD8CC] rounded-sm space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#DFD8CC] pb-2">
                  <span className="font-mono text-xs font-semibold text-[#524E48]">
                    Book #{idx + 1}
                  </span>
                  {bookItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setBookItems((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#7C2D28] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1 text-xs font-medium text-[#191815]">
                    <span>Book Title *</span>
                    <input
                      type="text"
                      required
                      value={book.bookTitle}
                      onChange={(e) =>
                        updateBookItem(idx, { bookTitle: e.target.value })
                      }
                      placeholder="Engineering Mathematics III"
                      className={inputClassName}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-medium text-[#191815]">
                    <span>Author *</span>
                    <input
                      type="text"
                      required
                      value={book.author}
                      onChange={(e) =>
                        updateBookItem(idx, { author: e.target.value })
                      }
                      placeholder="B.S. Grewal"
                      className={inputClassName}
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-medium text-[#191815]">
                    <span>Edition</span>
                    <input
                      type="text"
                      value={book.edition}
                      onChange={(e) =>
                        updateBookItem(idx, { edition: e.target.value })
                      }
                      placeholder="44th Edition"
                      className={inputClassName}
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1 text-xs font-medium text-[#191815]">
                      <span>Pub. Year</span>
                      <input
                        type="number"
                        value={book.publicationYear}
                        onChange={(e) =>
                          updateBookItem(idx, {
                            publicationYear: e.target.value,
                          })
                        }
                        placeholder="2021"
                        className={`${inputClassName} font-mono`}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-[#191815]">
                      <span>Orig. Price (NPR)</span>
                      <input
                        type="number"
                        min="0"
                        value={book.originalPriceNpr}
                        onChange={(e) =>
                          updateBookItem(idx, {
                            originalPriceNpr: e.target.value,
                          })
                        }
                        placeholder="950"
                        className={`${inputClassName} font-mono`}
                      />
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs font-medium text-[#191815]">
                    <span>Physical Condition *</span>
                    <select
                      value={book.condition}
                      onChange={(e) =>
                        updateBookItem(idx, {
                          condition: e.target.value as
                            | 'like_new'
                            | 'good'
                            | 'acceptable',
                        })
                      }
                      className={inputClassName}
                    >
                      <option value="like_new">
                        Like New (Unmarked, crisp corners)
                      </option>
                      <option value="good">
                        Good (Light notes, intact binding)
                      </option>
                      <option value="acceptable">
                        Acceptable (Readable, visible wear)
                      </option>
                    </select>
                  </label>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[#191815]">
                      Book Photographs (up to 3)
                    </span>
                    <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-white border border-[#DFD8CC] hover:bg-[#F2EDE4] rounded-sm cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-[#1C4532]" />
                      <span>Upload Cover / Spine Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={(e) =>
                          handlePhotoUpload(idx, e.target.files)
                        }
                      />
                    </label>

                    {book.photoUrls.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        {book.photoUrls.map((url, pIdx) => (
                          <div
                            key={pIdx}
                            className="relative w-12 h-14 border border-[#DFD8CC] rounded-sm overflow-hidden bg-white"
                          >
                            <img
                              src={url}
                              alt={`Submitted book ${idx + 1} photo ${pIdx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateBookItem(idx, {
                                  photoUrls: book.photoUrls.filter(
                                    (_, i) => i !== pIdx
                                  ),
                                })
                              }
                              className="absolute top-0 right-0 bg-[#191815]/75 text-white p-0.5 cursor-pointer"
                              aria-label="Remove photo"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Additional Notes (Missing supplements, pickup window, etc.)</span>
            <textarea
              rows={3}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Available for pickup in Baneshwor after 3 PM. Includes solved question bank."
              className={inputClassName}
            />
          </label>

          <div className="pt-2 space-y-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 text-sm font-medium text-white bg-[#1C4532] hover:bg-[#143325] disabled:opacity-60 rounded-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting Books...' : 'Submit Books for Review'}
            </button>
            <p className="text-[11px] text-[#7A746B]">
              No automatic binding quote is issued here — our team confirms the
              exact NPR offer after reviewing your submission.
            </p>
          </div>
        </form>

        {/* Right Column: Review Guidelines + Signed-In Seller Submission History */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="border border-[#DFD8CC] bg-[#F2EDE4] rounded-sm p-6 space-y-3 text-xs">
            <h3 className="font-display text-lg text-[#191815]">
              Before You Submit
            </h3>
            <ul className="space-y-2 text-[#524E48] leading-relaxed">
              <li>
                • Clear front cover and spine photos help us verify edition and
                condition faster.
              </li>
              <li>
                • Photocopies, pirated prints, or books with missing chapters
                cannot be accepted.
              </li>
              <li>
                • For Instant Purchase, final NPR payment is settled upon
                physical verification in Kathmandu Valley or courier receipt.
              </li>
            </ul>
          </div>

          {dbUser && (
            <div className="border border-[#DFD8CC] bg-white rounded-sm p-6 space-y-4">
              <h3 className="font-display text-lg text-[#191815] border-b border-[#DFD8CC] pb-2">
                Your Recent Submissions
              </h3>
              {mySubmissions.length === 0 ? (
                <p className="text-xs text-[#7A746B]">
                  Submitted book requests linked to your account will appear
                  here with live review status.
                </p>
              ) : (
                <div className="divide-y divide-[#DFD8CC]">
                  {mySubmissions.map((sub) => (
                    <div key={sub.id} className="py-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-[#191815]">
                          {sub.submissionCode}
                        </span>
                        <span className="text-[#1C4532] font-semibold">
                          {formatSubmissionStatus(sub.status)}
                        </span>
                      </div>
                      <p className="text-[#524E48]">
                        {formatSellingMethod(sub.preferredMethod)} ·{' '}
                        {sub.items.length}{' '}
                        {sub.items.length === 1 ? 'book' : 'books'} ·{' '}
                        {formatShortDate(sub.createdAt)}
                      </p>
                      <p className="text-[#7A746B] truncate">
                        {sub.items
                          .map(
                            (i) =>
                              `${i.bookTitle} (${formatCondition(i.condition)})`
                          )
                          .join(', ')}
                      </p>
                      {sub.quotedTotalCents !== null && (
                        <p className="font-mono font-semibold text-[#191815]">
                          Confirmed Offer: {formatPrice(sub.quotedTotalCents)}
                        </p>
                      )}
                      {sub.adminNotes && (
                        <p className="text-[11px] text-[#524E48]">
                          Note: {sub.adminNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
