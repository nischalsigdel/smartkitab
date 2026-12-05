import { useEffect, useState } from 'react';
import { ArrowLeft, Check, MapPin, ShoppingBag, Star, Truck } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useCart } from '../context/CartContext.tsx';
import {
  formatAcademicLevel,
  formatCondition,
  formatPrice,
  formatShortDate,
} from '../lib/format.ts';
import { BookDetail } from '../types.ts';
import { BookCover } from '../components/BookCover.tsx';

interface BookDetailViewProps {
  bookId: number;
  onBack: () => void;
  onSelectBook: (bookId: number) => void;
}

export function BookDetailView({
  bookId,
  onBack,
  onSelectBook,
}: BookDetailViewProps) {
  const { addItem } = useCart();
  const [book, setBook] = useState<BookDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedListingId, setAddedListingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch<BookDetail>(`/api/books/${bookId}`)
      .then((data) => {
        if (active) setBook(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : 'Book not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-4 w-48 bg-[#F2EDE4]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 aspect-[3/4] bg-[#F2EDE4] rounded-sm" />
          <div className="lg:col-span-8 space-y-4">
            <div className="h-8 bg-[#F2EDE4] w-2/3" />
            <div className="h-4 bg-[#F2EDE4] w-1/3" />
            <div className="h-32 bg-[#F2EDE4]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-base font-semibold text-[#7C2D28]">
          {error || 'Book could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
        >
          Back to Buy Books
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 pb-16 space-y-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#524E48] hover:text-[#191815] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Buy Books</span>
        <span aria-hidden="true">/</span>
        <span>{book.categoryName}</span>
        <span aria-hidden="true">/</span>
        <span className="text-[#191815] truncate max-w-xs">{book.title}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          <div className="border border-[#DFD8CC] rounded-sm overflow-hidden bg-white">
            <BookCover
              title={book.title}
              author={book.author}
              coverUrl={book.coverUrl}
              edition={book.edition}
              categoryName={book.categoryName}
            />
          </div>

          <div className="border border-[#DFD8CC] bg-white rounded-sm p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-[#191815]">
              Edition &amp; Cataloguing Details
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 text-[#524E48]">
              <dt>ISBN-13</dt>
              <dd className="font-mono text-right text-[#191815]">
                {book.isbn}
              </dd>
              <dt>Academic Level</dt>
              <dd className="text-right text-[#191815]">
                {formatAcademicLevel(book.academicLevel)}
              </dd>
              <dt>Subject</dt>
              <dd className="text-right text-[#191815]">{book.subject}</dd>
              <dt>Publisher</dt>
              <dd className="text-right text-[#191815]">
                {book.publisher || 'Independent'}
              </dd>
              <dt>Edition</dt>
              <dd className="text-right text-[#191815]">{book.edition}</dd>
              <dt>Year</dt>
              <dd className="font-mono tabular-nums text-right text-[#191815]">
                {book.publicationYear || '—'}
              </dd>
              <dt>Pages</dt>
              <dd className="font-mono tabular-nums text-right text-[#191815]">
                {book.pages || '—'}
              </dd>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-3 border-b border-[#DFD8CC] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A746B]">
              <span>{book.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{formatAcademicLevel(book.academicLevel)}</span>
              <span aria-hidden="true">·</span>
              <span>{book.language}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl text-[#191815] leading-tight text-balance">
              {book.title}
            </h1>
            <p className="text-base text-[#524E48]">by {book.author}</p>

            {book.description && (
              <p className="text-sm text-[#524E48] leading-relaxed pt-2 max-w-2xl">
                {book.description}
              </p>
            )}
          </div>

          {/* Available Copies & Seller Offers */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl text-[#191815]">
                Available Copies ({book.offers.length})
              </h2>
              <span className="text-xs text-[#7A746B]">
                Prices in NPR · Ordered lowest first
              </span>
            </div>

            {book.offers.length === 0 ? (
              <div className="p-6 border border-[#DFD8CC] bg-white rounded-sm text-sm text-[#524E48]">
                Currently out of stock. Check back soon or submit a request
                through Smart Kitab support.
              </div>
            ) : (
              <div className="border border-[#DFD8CC] bg-white rounded-sm divide-y divide-[#DFD8CC]">
                {book.offers.map((offer) => {
                  const isAdded = addedListingId === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#191815]">
                            {formatCondition(offer.condition)}
                          </span>
                          <span aria-hidden="true" className="text-[#DFD8CC]">
                            ·
                          </span>
                          <span className="font-medium text-[#1C4532]">
                            {offer.storeName}
                          </span>
                          <span aria-hidden="true" className="text-[#DFD8CC]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#7A746B]">
                            <MapPin className="w-3 h-3" />
                            {offer.sellerCity}
                          </span>
                        </div>

                        <p className="text-sm text-[#524E48]">
                          {offer.conditionNotes ||
                            'Verified copy inspected prior to listing.'}
                        </p>

                        <p className="text-xs font-mono tabular-nums text-[#7A746B]">
                          {offer.stockQty}{' '}
                          {offer.stockQty === 1 ? 'copy' : 'copies'} available
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="font-mono text-xl font-semibold tabular-nums text-[#191815]">
                          {formatPrice(offer.priceCents)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            addItem({
                              listingId: offer.id,
                              bookId: book.id,
                              title: book.title,
                              author: book.author,
                              coverUrl: book.coverUrl,
                              condition: offer.condition,
                              priceCents: offer.priceCents,
                              stockQty: offer.stockQty,
                              sellerId: offer.sellerId,
                              storeName: offer.storeName,
                            });
                            setAddedListingId(offer.id);
                            setTimeout(() => setAddedListingId(null), 1600);
                          }}
                          className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added to Cart</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Information */}
          <div className="border border-[#DFD8CC] bg-[#F2EDE4] rounded-sm p-5 flex items-start gap-3 text-xs">
            <Truck className="w-4 h-4 text-[#1C4532] shrink-0 mt-0.5" />
            <div className="space-y-1 text-[#524E48]">
              <p className="font-semibold text-[#191815]">
                Nepal Delivery &amp; Cash on Delivery
              </p>
              <p>
                Kathmandu Valley delivery takes 1–2 business days; outside
                Kathmandu Valley takes 3–5 business days via partner couriers.
                Free delivery applies automatically on store sub-orders above
                NPR 2,000.
              </p>
            </div>
          </div>

          {/* Verified Reviews */}
          <div className="space-y-4 pt-2 border-t border-[#DFD8CC]">
            <h2 className="font-display text-2xl text-[#191815]">
              Reader Reviews ({book.reviews.length})
            </h2>

            {book.reviews.length === 0 ? (
              <p className="text-sm text-[#7A746B]">
                No verified reviews yet for this title. Readers can rate edition
                and condition accuracy after delivery.
              </p>
            ) : (
              <div className="space-y-3">
                {book.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 border border-[#DFD8CC] bg-white rounded-sm space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#191815]">
                        {rev.reviewerName || 'Verified Buyer'}
                      </span>
                      <span className="text-[#7A746B]">
                        {formatShortDate(rev.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[#9A5B13]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-[#524E48]">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Books */}
      {book.relatedBooks && book.relatedBooks.length > 0 && (
        <section className="pt-8 border-t border-[#DFD8CC] space-y-5">
          <h2 className="font-display text-2xl text-[#191815]">
            Related in {book.categoryName}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {book.relatedBooks.map((rel) => (
              <article
                key={rel.id}
                onClick={() => onSelectBook(rel.id)}
                className="group cursor-pointer space-y-2.5"
              >
                <div className="border border-[#DFD8CC] rounded-sm overflow-hidden bg-white">
                  <BookCover
                    title={rel.title}
                    author={rel.author}
                    coverUrl={rel.coverUrl}
                    edition={rel.edition}
                    categoryName={rel.categoryName}
                  />
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-display text-base text-[#191815] line-clamp-1 group-hover:text-[#1C4532]">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-[#524E48] truncate">
                    {rel.author}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#191815]">
                    {formatPrice(rel.lowestPriceCents)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
