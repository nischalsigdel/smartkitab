import { useEffect, useState } from 'react';
import { Search, ArrowRight, Star } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { formatPrice } from '../lib/format.ts';
import { CatalogBook, Category } from '../types.ts';
import { BookCover } from '../components/BookCover.tsx';

interface StorefrontViewProps {
  initialCondition?: 'all' | 'new' | 'used';
  onSelectBook: (bookId: number) => void;
  onNavigateSeller: () => void;
}

export function StorefrontView({
  initialCondition = 'all',
  onSelectBook,
  onNavigateSeller,
}: StorefrontViewProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [condition, setCondition] = useState<'all' | 'new' | 'used'>(
    initialCondition
  );
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    setCondition(initialCondition);
  }, [initialCondition]);

  useEffect(() => {
    apiFetch<Category[]>('/api/categories')
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    if (condition !== 'all') params.set('condition', condition);
    if (sort !== 'featured') params.set('sort', sort);

    apiFetch<CatalogBook[]>(`/api/books?${params.toString()}`)
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : 'Unable to load catalog.'
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, selectedCategory, condition, sort]);

  return (
    <div className="space-y-12 pb-16">
      {/* Editorial Storefront Hero (Shown on primary storefront view) */}
      {initialCondition === 'all' && (
        <section className="border-b border-[#E4DDD3] bg-[#F3EFE8]">
          <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#1E4D3B]">
                  Independent Bookstores · Academic &amp; Literary Press
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#1C1917] leading-[1.1] text-balance">
                  New editions and honest used volumes, delivered to your door.
                </h1>
                <p className="text-base text-[#57534E] leading-relaxed max-w-xl">
                  Compare crisp publisher editions alongside verified pre-owned
                  textbooks and monographs from curated regional bookstores. Pay
                  with Cash on Delivery after inspecting your shipment.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#catalog-explorer"
                  className="px-5 py-3 text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Browse the Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onNavigateSeller}
                  className="px-5 py-3 text-sm font-medium text-[#1C1917] bg-white border border-[#D6CEC2] hover:bg-[#FAF8F5] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open a Seller Store
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-lg overflow-hidden border border-[#E4DDD3] bg-[#E8E1D5]">
                <img
                  src="/src/assets/images/hero_editorial_bookstore_1796469097435.jpg"
                  alt="Curated oak bookshelves and hardcover table at an independent editorial bookstore"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 3-Column Trust Row directly below hero */}
          <div className="border-t border-[#E4DDD3] bg-[#FAF8F5]">
            <div className="max-w-[1280px] mx-auto px-6 py-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div>
                <p className="font-semibold text-[#1C1917]">
                  Canonical ISBN Deduplication
                </p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Compare every seller’s new and used copy on one unified title
                  page.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#1C1917]">
                  Standardized Condition Grading
                </p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Every pre-owned copy lists honest condition notes: Like New,
                  Good, or Acceptable.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#1C1917]">
                  Managed Cash on Delivery
                </p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Free per-store shipping on orders over $45.00 with live
                  sub-order tracking.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Catalog Explorer */}
      <section
        id="catalog-explorer"
        className="max-w-[1280px] mx-auto px-6 pt-4 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4DDD3] pb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              {initialCondition === 'used'
                ? 'Pre-Owned & Used Books'
                : 'Curated Marketplace Catalog'}
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              {books.length} {books.length === 1 ? 'edition' : 'editions'}{' '}
              available across verified sellers
            </p>
          </div>

          {/* Live Search & Condition Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, author, or ISBN..."
                className="pl-9 pr-3 py-2 w-64 text-sm bg-white border border-[#D6CEC2] rounded-md text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E4D3B]"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by book condition"
              className="inline-flex items-center p-1 bg-[#F3EFE8] border border-[#E4DDD3] rounded-md"
            >
              {(['all', 'new', 'used'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCondition(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    condition === tab
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab === 'all'
                    ? 'All Copies'
                    : tab === 'new'
                      ? 'New Only'
                      : 'Used Only'}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort books"
              className="px-3 py-2 text-xs font-medium bg-white border border-[#D6CEC2] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E4D3B]"
            >
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === ''
                ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                : 'bg-white text-[#57534E] border-[#E4DDD3] hover:text-[#1C1917]'
            }`}
          >
            All Subjects
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                  : 'bg-white text-[#57534E] border-[#E4DDD3] hover:text-[#1C1917]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Book Grid */}
        {error ? (
          <div className="p-8 border border-[#E4DDD3] bg-white rounded-lg text-center space-y-2">
            <p className="text-sm font-semibold text-[#DC2626]">{error}</p>
            <p className="text-xs text-[#78716C]">
              Try refreshing the catalog or clearing your search filters.
            </p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="border border-[#E4DDD3] bg-white rounded-lg p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[3/4] bg-[#F3EFE8] rounded" />
                <div className="h-4 bg-[#F3EFE8] rounded w-3/4" />
                <div className="h-3 bg-[#F3EFE8] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="p-12 border border-[#E4DDD3] bg-white rounded-lg text-center space-y-3">
            <h3 className="font-display text-xl text-[#1C1917]">
              No matching books found
            </h3>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Adjust your search terms, condition filter, or subject category to
              explore available editions.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('');
                setCondition('all');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E4D3B] rounded-md cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {books.map((book) => {
              const availabilityLabel = [
                book.hasNew ? 'New' : null,
                book.hasUsed ? 'Used' : null,
              ]
                .filter(Boolean)
                .join(' & ');

              return (
                <article
                  key={book.id}
                  onClick={() => onSelectBook(book.id)}
                  className="group bg-white border border-[#E4DDD3] rounded-lg overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
                >
                  <BookCover
                    title={book.title}
                    author={book.author}
                    coverUrl={book.coverUrl}
                    edition={book.edition}
                    categoryName={book.categoryName}
                  />

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#78716C]">
                        <span className="truncate">{book.categoryName}</span>
                        {availabilityLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="shrink-0">{availabilityLabel}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#1C1917] leading-snug line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-sm text-[#57534E] truncate">
                        {book.author}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#F0EAE1] flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-[#78716C]">
                          {book.offerCount > 0
                            ? `${book.offerCount} ${book.offerCount === 1 ? 'seller offer' : 'seller offers'}`
                            : 'Currently out of stock'}
                        </p>
                        <p className="font-mono text-base font-semibold tabular-nums text-[#1C1917]">
                          {book.lowestPriceCents !== null
                            ? `From ${formatPrice(book.lowestPriceCents)}`
                            : 'Unavailable'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {book.avgRating !== null && (
                          <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#B45309]">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {book.avgRating}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-[#1E4D3B] group-hover:underline whitespace-nowrap">
                          Compare Offers
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
