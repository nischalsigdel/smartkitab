import { useEffect, useState } from 'react';
import { Check, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useCart } from '../context/CartContext.tsx';
import {
  formatAcademicLevel,
  formatCondition,
  formatPrice,
} from '../lib/format.ts';
import { CatalogBook, Category } from '../types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { inputClassName } from '../components/ui/Primitives.tsx';

interface BuyBooksViewProps {
  initialQuery?: string;
  initialCategory?: string;
  initialLevel?: string;
  onSelectBook: (bookId: number) => void;
}

export function BuyBooksView({
  initialQuery = '',
  initialCategory = '',
  initialLevel = 'all',
  onSelectBook,
}: BuyBooksViewProps) {
  const { addItem } = useCart();

  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [academicLevel, setAcademicLevel] = useState(initialLevel);
  const [condition, setCondition] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [sort, setSort] = useState('recent');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickAddedId, setQuickAddedId] = useState<number | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setAcademicLevel(initialLevel || 'all');
  }, [initialLevel]);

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
    if (academicLevel !== 'all') params.set('level', academicLevel);
    if (condition !== 'all') params.set('condition', condition);
    if (minPrice.trim()) params.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
    if (inStockOnly) params.set('inStock', 'true');
    if (sort !== 'recent') params.set('sort', sort);

    apiFetch<CatalogBook[]>(`/api/books?${params.toString()}`)
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : 'Unable to load catalogue.'
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    query,
    selectedCategory,
    academicLevel,
    condition,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
  ]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('');
    setAcademicLevel('all');
    setCondition('all');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(true);
    setSort('recent');
  };

  const filterPanel = (
    <div className="space-y-6 text-xs">
      <div className="space-y-2">
        <p className="font-semibold text-[#191815] uppercase tracking-wider text-[11px]">
          Subject Category
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`w-full text-left px-2.5 py-1.5 rounded-sm transition-colors cursor-pointer ${
              selectedCategory === ''
                ? 'bg-[#1C4532] text-white font-medium'
                : 'text-[#524E48] hover:bg-[#F2EDE4]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`w-full text-left px-2.5 py-1.5 rounded-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#1C4532] text-white font-medium'
                  : 'text-[#524E48] hover:bg-[#F2EDE4]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="font-mono tabular-nums opacity-75">
                {cat.bookCount ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#DFD8CC] pt-4">
        <p className="font-semibold text-[#191815] uppercase tracking-wider text-[11px]">
          Academic Level
        </p>
        <select
          value={academicLevel}
          onChange={(e) => setAcademicLevel(e.target.value)}
          className={inputClassName}
        >
          <option value="all">All Academic Levels</option>
          <option value="plus_two">+2 / High School</option>
          <option value="bachelors">Bachelor&apos;s Degree</option>
          <option value="masters">Master&apos;s &amp; Research</option>
          <option value="entrance">Entrance &amp; Loksewa</option>
          <option value="general">General Reading</option>
        </select>
      </div>

      <div className="space-y-2 border-t border-[#DFD8CC] pt-4">
        <p className="font-semibold text-[#191815] uppercase tracking-wider text-[11px]">
          Physical Condition
        </p>
        <div className="space-y-1">
          {[
            ['all', 'All Editions'],
            ['used', 'All Second-Hand Copies'],
            ['like_new', 'Used · Like New'],
            ['good', 'Used · Good'],
            ['acceptable', 'Used · Acceptable'],
            ['new', 'New Publisher Editions'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCondition(key)}
              className={`w-full text-left px-2.5 py-1.5 rounded-sm transition-colors cursor-pointer ${
                condition === key
                  ? 'bg-[#F2EDE4] text-[#191815] font-semibold border border-[#DFD8CC]'
                  : 'text-[#524E48] hover:bg-[#F2EDE4]/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#DFD8CC] pt-4">
        <p className="font-semibold text-[#191815] uppercase tracking-wider text-[11px]">
          Price Range (NPR)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min NPR"
            className={`${inputClassName} font-mono text-xs`}
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max NPR"
            className={`${inputClassName} font-mono text-xs`}
          />
        </div>
      </div>

      <div className="border-t border-[#DFD8CC] pt-4 space-y-3">
        <label className="flex items-center gap-2 cursor-pointer text-[#191815]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[#1C4532]"
          />
          <span>Available in stock only</span>
        </label>

        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-medium text-[#7C2D28] hover:underline cursor-pointer"
        >
          Clear All Filters
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
      {/* Header & Top Search / Sort Bar */}
      <div className="border-b border-[#DFD8CC] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#1C4532]">
            Buy Books
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#191815] mt-1">
            Book Catalogue
          </h1>
          <p className="text-sm text-[#524E48] mt-1">
            {books.length} {books.length === 1 ? 'book' : 'books'} matching your
            criteria · Prices in NPR
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-[#7A746B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Title, author, ISBN, edition..."
              className="pl-9 pr-3 py-2 w-full sm:w-72 text-sm bg-white border border-[#DFD8CC] rounded-sm text-[#191815] focus:outline-none focus:border-[#1C4532]"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort books"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#DFD8CC] rounded-sm text-[#191815]"
          >
            <option value="recent">Recently Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Title: A to Z</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#DFD8CC] rounded-sm"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="lg:hidden border border-[#DFD8CC] bg-white rounded-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DFD8CC] pb-3">
            <span className="text-xs font-semibold text-[#191815]">
              Filter Catalogue
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="text-[#7A746B]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {filterPanel}
        </div>
      )}

      {/* Main Split: Desktop Sidebar Filters + Editorial Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 border border-[#DFD8CC] bg-white rounded-sm p-5">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {error ? (
            <div className="p-8 border border-[#DFD8CC] bg-white rounded-sm text-center space-y-2">
              <p className="text-sm font-semibold text-[#7C2D28]">{error}</p>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#1C4532] underline cursor-pointer"
              >
                Reset Catalogue Filters
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="border border-[#DFD8CC] bg-white rounded-sm p-4 space-y-3 animate-pulse"
                >
                  <div className="aspect-[3/4] bg-[#F2EDE4]" />
                  <div className="h-4 bg-[#F2EDE4] w-3/4" />
                  <div className="h-3 bg-[#F2EDE4] w-1/2" />
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="p-12 border border-[#DFD8CC] bg-white rounded-sm text-center space-y-3">
              <h2 className="font-display text-2xl text-[#191815]">
                No books match those filters
              </h2>
              <p className="text-sm text-[#524E48] max-w-md mx-auto">
                Try clearing a price ceiling, switching condition grades, or
                searching by author or ISBN.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {books.map((book) => {
                const canQuickAdd =
                  book.cheapestListingId !== null &&
                  book.lowestPriceCents !== null &&
                  book.primarySellerId &&
                  book.primaryStoreName &&
                  (book.primaryStockQty ?? 0) > 0;

                const isQuickAdded = quickAddedId === book.id;

                return (
                  <article
                    key={book.id}
                    className="group bg-white border border-[#DFD8CC] rounded-sm overflow-hidden flex flex-col justify-between transition-colors hover:border-[#1C4532]/60"
                  >
                    <div
                      onClick={() => onSelectBook(book.id)}
                      className="cursor-pointer"
                    >
                      <BookCover
                        title={book.title}
                        author={book.author}
                        coverUrl={book.coverUrl}
                        edition={book.edition}
                        categoryName={book.categoryName}
                      />
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div
                        onClick={() => onSelectBook(book.id)}
                        className="space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-[#7A746B]">
                          <span className="truncate">{book.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">
                            {formatAcademicLevel(book.academicLevel)}
                          </span>
                        </div>

                        <h2 className="font-display text-lg text-[#191815] leading-snug line-clamp-2 group-hover:text-[#1C4532]">
                          {book.title}
                        </h2>
                        <p className="text-xs text-[#524E48] truncate">
                          {book.author}
                        </p>
                        <p className="text-[11px] text-[#7A746B] truncate">
                          {book.edition}
                          {book.publicationYear
                            ? ` · ${book.publicationYear}`
                            : ''}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#DFD8CC] space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <p className="text-[11px] text-[#524E48]">
                              {book.primaryCondition
                                ? formatCondition(book.primaryCondition)
                                : 'Out of stock'}
                            </p>
                            <p className="font-mono text-base font-semibold tabular-nums text-[#191815]">
                              {formatPrice(book.lowestPriceCents)}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[#7A746B]">
                            {book.totalStock > 0
                              ? `${book.totalStock} available`
                              : 'Unavailable'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {canQuickAdd ? (
                            <button
                              type="button"
                              onClick={() => {
                                addItem({
                                  listingId: book.cheapestListingId!,
                                  bookId: book.id,
                                  title: book.title,
                                  author: book.author,
                                  coverUrl: book.coverUrl,
                                  condition: book.primaryCondition || 'good',
                                  priceCents: book.lowestPriceCents!,
                                  stockQty: book.primaryStockQty || 1,
                                  sellerId: book.primarySellerId!,
                                  storeName: book.primaryStoreName!,
                                });
                                setQuickAddedId(book.id);
                                setTimeout(() => setQuickAddedId(null), 1500);
                              }}
                              className="flex-1 py-2 px-3 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {isQuickAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  <span>Add to Cart</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectBook(book.id)}
                              className="flex-1 py-2 px-3 text-xs font-medium text-[#524E48] border border-[#DFD8CC] rounded-sm cursor-pointer"
                            >
                              View Details
                            </button>
                          )}

                          {book.offerCount > 1 && (
                            <button
                              type="button"
                              onClick={() => onSelectBook(book.id)}
                              className="px-2.5 py-2 text-xs font-medium text-[#191815] border border-[#DFD8CC] hover:bg-[#F2EDE4] rounded-sm whitespace-nowrap cursor-pointer"
                            >
                              {book.offerCount} Offers
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
