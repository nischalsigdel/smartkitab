import { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import {
  formatAcademicLevel,
  formatCondition,
  formatPrice,
  formatShortDate,
} from '../lib/format.ts';
import { BookReview, CatalogBook, Category } from '../types.ts';
import { BookCover } from '../components/BookCover.tsx';

interface HomeViewProps {
  onNavigateBuy: (filters?: {
    categorySlug?: string;
    academicLevel?: string;
    q?: string;
  }) => void;
  onNavigateSell: () => void;
  onNavigateAbout: () => void;
  onSelectBook: (bookId: number) => void;
}

const ACADEMIC_LEVELS = [
  {
    key: 'plus_two',
    title: '+2 & High School',
    desc: 'NEB science, management, and foundational mathematics references.',
  },
  {
    key: 'bachelors',
    title: "Bachelor's & Engineering",
    desc: 'Computer science, civil, mechanical, architecture, and design texts.',
  },
  {
    key: 'masters',
    title: "Master's & Research",
    desc: 'Graduate monographs, economic history, and architectural surveys.',
  },
  {
    key: 'entrance',
    title: 'Entrance & Loksewa',
    desc: 'Competitive examination readers, statecraft, and public service prep.',
  },
  {
    key: 'general',
    title: 'Literary & General Reading',
    desc: 'Contemporary fiction, regional writing, and non-fiction editions.',
  },
];

const FAQS = [
  {
    q: 'How does Smart Kitab grade the physical condition of used books?',
    a: 'Every second-hand copy is categorized as Like New (minimal handling, unmarked), Good (clean binding with light study notes or minor shelf wear), or Acceptable (fully readable with visible wear). Specific notes appear on each listing.',
  },
  {
    q: 'How do Cash on Delivery and shipping fees work across Nepal?',
    a: 'You pay in NPR when your parcel arrives. Delivery inside Kathmandu Valley typically takes 1–2 business days, and outside the Valley takes 3–5 business days. Orders above NPR 2,000 from a single bookstore qualify for free delivery.',
  },
  {
    q: 'What happens after I submit my used books to sell?',
    a: 'Our acquisition team reviews the submitted titles, edition details, and photographs before confirming a quotation for Instant Purchase, Consignment, or Smart Kitab Exchange.',
  },
];

export function HomeView({
  onNavigateBuy,
  onNavigateSell,
  onNavigateAbout,
  onSelectBook,
}: HomeViewProps) {
  const [recentBooks, setRecentBooks] = useState<CatalogBook[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [supportInfo, setSupportInfo] = useState({
    phone: '+977-1-5550192',
    email: 'support@smartkitab.com.np',
  });
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<CatalogBook[]>('/api/books?inStock=true'),
      apiFetch<Category[]>('/api/categories'),
      apiFetch<BookReview[]>('/api/reviews/recent'),
      apiFetch<{ supportPhone: string; supportEmail: string }>(
        '/api/settings/public'
      ),
    ])
      .then(([booksData, catsData, reviewsData, settingsData]) => {
        if (!active) return;
        setRecentBooks(booksData.slice(0, 6));
        setCategories(catsData);
        setReviews(reviewsData);
        setSupportInfo({
          phone: settingsData.supportPhone,
          email: settingsData.supportEmail,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-0">
      {/* 1. Editorial Hero + Two Differentiated Customer Pathways */}
      <section className="border-b border-[#DFD8CC] bg-[#FBF9F5]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#1C4532]">
                READ MORE, PAY LESS.
              </p>
              <h1 className="font-display text-3xl sm:text-5xl text-[#191815] leading-[1.08] text-balance max-w-2xl">
                Second-hand and academic books across Nepal, vetted for
                condition.
              </h1>
              <p className="text-base text-[#524E48] leading-relaxed max-w-xl">
                Find the books you need without paying full price, or give your
                books another reader through direct purchase, consignment, or
                exchange.
              </p>
            </div>

            {/* Differentiated Primary Pathways: BUY vs SELL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigateBuy()}
                className="group text-left p-5 bg-[#1C4532] text-white rounded-sm hover:bg-[#143325] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="text-[11px] tracking-[0.14em] uppercase text-white/75">
                    For Readers &amp; Students
                  </span>
                  <h2 className="font-display text-2xl text-white">
                    Buy Books
                  </h2>
                  <p className="text-xs text-white/85 leading-relaxed">
                    Browse affordable used textbooks, literature, and new
                    editions with Cash on Delivery.
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-white group-hover:underline">
                  <span>Explore Catalogue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={onNavigateSell}
                className="group text-left p-5 bg-[#F2EDE4] border border-[#DFD8CC] text-[#191815] rounded-sm hover:border-[#1C4532] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="text-[11px] tracking-[0.14em] uppercase text-[#7C2D28]">
                    Turn Old Books Into Value
                  </span>
                  <h2 className="font-display text-2xl text-[#191815]">
                    Sell Books
                  </h2>
                  <p className="text-xs text-[#524E48] leading-relaxed">
                    Submit your used books for Instant Purchase, Consignment, or
                    Smart Kitab Exchange.
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C4532] group-hover:underline">
                  <span>Submit Books</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] lg:min-h-[400px] border border-[#DFD8CC] rounded-sm overflow-hidden bg-[#EDE7DC]">
              <img
                src="/src/assets/images/hero_editorial_bookstore_1796469097435.jpg"
                alt="Curated shelves and reading table of physical books at Smart Kitab"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Recently Added Books — Horizontal / Shelf Layout */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8CC] pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[#191815]">
              Recently Added Books
            </h2>
            <p className="text-sm text-[#524E48] mt-1">
              Available editions currently verified in our catalogue
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateBuy()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C4532] hover:underline cursor-pointer"
          >
            <span>View Full Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#F2EDE4] rounded-sm" />
                <div className="h-3.5 bg-[#F2EDE4] w-4/5" />
                <div className="h-3 bg-[#F2EDE4] w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex lg:grid lg:grid-cols-6 gap-5 overflow-x-auto pb-2 lg:pb-0">
            {recentBooks.map((book) => (
              <article
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                className="group min-w-[175px] sm:min-w-[200px] lg:min-w-0 flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="border border-[#DFD8CC] rounded-sm overflow-hidden bg-white">
                  <BookCover
                    title={book.title}
                    author={book.author}
                    coverUrl={book.coverUrl}
                    edition={book.edition}
                    categoryName={book.categoryName}
                  />
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] text-[#7A746B] truncate">
                    {book.primaryCondition
                      ? formatCondition(book.primaryCondition)
                      : formatAcademicLevel(book.academicLevel)}
                  </p>
                  <h3 className="font-display text-base text-[#191815] leading-snug line-clamp-2 group-hover:text-[#1C4532] transition-colors">
                    {book.title}
                  </h3>
                  <p className="text-xs text-[#524E48] truncate">
                    {book.author}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#191815] pt-0.5">
                    {formatPrice(book.lowestPriceCents)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Academic Levels & Popular Categories — Editorial Asymmetric Index */}
      <section
        id="categories-section"
        className="border-y border-[#DFD8CC] bg-[#F2EDE4]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Academic Books Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#7C2D28]">
                Academic Focus
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[#191815]">
                Browse by Study Level
              </h2>
              <p className="text-sm text-[#524E48]">
                Course texts and reference editions organized for Nepali schools
                and universities.
              </p>
            </div>

            <div className="border-t border-[#DFD8CC] divide-y divide-[#DFD8CC]">
              {ACADEMIC_LEVELS.map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => onNavigateBuy({ academicLevel: lvl.key })}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-4 group cursor-pointer"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[#191815] group-hover:text-[#1C4532]">
                      {lvl.title}
                    </h3>
                    <p className="text-xs text-[#524E48] mt-0.5">{lvl.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#7A746B] group-hover:text-[#1C4532] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Categories Directory Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1C4532]">
                Subjects
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[#191815]">
                Popular Categories
              </h2>
              <p className="text-sm text-[#524E48]">
                Live subject shelves across verified independent bookstores.
              </p>
            </div>

            <div className="bg-white border border-[#DFD8CC] rounded-sm divide-y divide-[#DFD8CC]">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigateBuy({ categorySlug: cat.slug })}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FBF9F5] transition-colors group cursor-pointer"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#191815] group-hover:text-[#1C4532]">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#524E48] truncate mt-0.5">
                      {cat.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#7A746B] shrink-0">
                    {cat.bookCount ?? 0}{' '}
                    {(cat.bookCount ?? 0) === 1 ? 'title' : 'titles'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. How Buying & Selling Works — Two-Column Operational Guide */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl text-[#191815]">
            Affordable books, simpler buying and selling
          </h2>
          <p className="text-sm text-[#524E48]">
            Transparent pricing in NPR, honest condition descriptions, and
            structured review before every payout or dispatch.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="border border-[#DFD8CC] bg-white rounded-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-baseline justify-between border-b border-[#DFD8CC] pb-3">
              <h3 className="font-display text-xl text-[#191815]">
                How Buying Works
              </h3>
              <span className="text-xs font-mono text-[#1C4532]">01 — 03</span>
            </div>
            <ol className="space-y-4 text-sm">
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  01
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Compare editions by ISBN and condition
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Every book page displays new and second-hand copies side by
                    side with condition notes.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  02
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Confirm delivery details
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Enter your phone and street address in Kathmandu Valley or
                    any district across Nepal.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  03
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Pay Cash on Delivery
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Settle in NPR when your books arrive at your doorstep.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="border border-[#DFD8CC] bg-white rounded-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-baseline justify-between border-b border-[#DFD8CC] pb-3">
              <h3 className="font-display text-xl text-[#191815]">
                How Selling Works
              </h3>
              <span className="text-xs font-mono text-[#7C2D28]">01 — 03</span>
            </div>
            <ol className="space-y-4 text-sm">
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  01
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Choose Instant Purchase, Consignment, or Exchange
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Submit one or multiple books with condition details and
                    photographs.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  02
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Receive a reviewed valuation quote
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Our acquisition desk verifies edition demand and physical
                    state before confirming an offer.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-[#7A746B] pt-0.5">
                  03
                </span>
                <div>
                  <p className="font-medium text-[#191815]">
                    Hand over books and get paid
                  </p>
                  <p className="text-xs text-[#524E48] mt-0.5">
                    Your books circulate to the next student or reader instead of
                    sitting unused on a shelf.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 5. Sustainability, Genuine Reviews (if any exist) & FAQ/Support */}
      <section className="border-t border-[#DFD8CC] bg-[#F2EDE4]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1C4532]">
              Reuse &amp; Practical Reading
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[#191815]">
              Give your books another reader.
            </h2>
            <p className="text-sm text-[#524E48] leading-relaxed">
              Academic textbooks and classic literature outlast a single
              semester. Smart Kitab keeps usable physical books circulating
              across Nepal so students spend less and paper waste stays low.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={onNavigateAbout}
                className="font-semibold text-[#1C4532] hover:underline cursor-pointer"
              >
                Read About Smart Kitab
              </button>
              <span aria-hidden="true" className="text-[#DFD8CC]">
                |
              </span>
              <span className="text-[#524E48] font-mono">
                {supportInfo.phone}
              </span>
              <span className="text-[#524E48]">{supportInfo.email}</span>
            </div>

            {reviews.length > 0 && (
              <div className="pt-6 space-y-3 border-t border-[#DFD8CC]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#524E48]">
                  Verified Reader Reviews
                </h3>
                {reviews.slice(0, 2).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 bg-white border border-[#DFD8CC] rounded-sm space-y-1 text-xs"
                  >
                    <div className="flex justify-between text-[#7A746B]">
                      <span className="font-medium text-[#191815]">
                        {rev.reviewerName || 'Verified Buyer'}
                      </span>
                      <span>{formatShortDate(rev.createdAt)}</span>
                    </div>
                    <p className="text-[#524E48]">{rev.comment}</p>
                    {rev.bookTitle && (
                      <p className="text-[11px] text-[#1C4532]">
                        {rev.bookTitle}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-xl text-[#191815]">
              Frequently Needed Information
            </h3>
            <div className="bg-white border border-[#DFD8CC] rounded-sm divide-y divide-[#DFD8CC]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-sm font-medium text-[#191815]">
                        {item.q}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#7A746B] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#7A746B] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="px-5 pb-4 text-xs text-[#524E48] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
