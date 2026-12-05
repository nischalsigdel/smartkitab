import React, { useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppRoute, DbUser } from '../types.ts';
import { SmartKitabMark } from './ui/Primitives.tsx';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onSearchSubmit: (q: string) => void;
  onOpenCategories: () => void;
  cartCount: number;
  onOpenCart: () => void;
  dbUser: DbUser | null;
  authLoading: boolean;
  onSignIn: () => void;
  onLogout: () => void;
}

export function Navbar({
  currentRoute,
  onNavigate,
  onSearchSubmit,
  onOpenCategories,
  cartCount,
  onOpenCart,
  dbUser,
  authLoading,
  onSignIn,
  onLogout,
}: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b cursor-pointer ${
      active
        ? 'text-[#191815] border-[#1C4532]'
        : 'text-[#524E48] border-transparent hover:text-[#191815] hover:border-[#DFD8CC]'
    }`;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchTerm);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#DFD8CC]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand Mark & Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-[#191815] hover:bg-[#F2EDE4] rounded-sm cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('home');
            }}
            className="inline-flex items-center gap-2.5 text-[#191815] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SmartKitabMark className="w-5 h-5 text-[#1C4532]" />
            <span className="font-display text-lg sm:text-xl tracking-wide">
              SMART KITAB
            </span>
          </button>
        </div>

        {/* Zone 2: 5 Single-Line Editorial Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={navLinkClass(currentRoute === 'home')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('buy')}
            className={navLinkClass(
              currentRoute === 'buy' || currentRoute === 'book_detail'
            )}
          >
            Buy Books
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className={navLinkClass(currentRoute === 'sell')}
          >
            Sell Books
          </button>
          <button
            type="button"
            onClick={onOpenCategories}
            className={navLinkClass(false)}
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className={navLinkClass(currentRoute === 'about')}
          >
            About
          </button>
        </nav>

        {/* Zone 3: Search, Account/Orders, Cart */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-2 text-[#524E48] hover:text-[#191815] hover:bg-[#F2EDE4] rounded-sm transition-colors cursor-pointer"
            aria-label="Search books"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#191815] hover:bg-[#F2EDE4] px-2.5 py-1.5 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open cart"
          >
            <ShoppingBag className="w-4 h-4 text-[#1C4532]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="font-mono text-xs tabular-nums font-semibold text-[#1C4532]">
              ({cartCount})
            </span>
          </button>

          {authLoading ? (
            <span className="text-xs text-[#7A746B] px-2 whitespace-nowrap">
              ...
            </span>
          ) : dbUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#191815] border border-[#DFD8CC] bg-white hover:bg-[#F2EDE4] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#1C4532]" />
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {dbUser.fullName || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#7A746B]" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#DFD8CC] rounded-sm shadow-sm z-50 py-1 text-xs">
                    <div className="px-3.5 py-2 border-b border-[#DFD8CC]">
                      <p className="font-semibold text-[#191815] truncate">
                        {dbUser.fullName || 'Reader Account'}
                      </p>
                      <p className="text-[11px] text-[#7A746B] truncate">
                        {dbUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onNavigate('orders');
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#191815] hover:bg-[#F2EDE4] cursor-pointer"
                    >
                      My Orders
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onNavigate('sell');
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#191815] hover:bg-[#F2EDE4] cursor-pointer"
                    >
                      My Book Submissions
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onNavigate('partner');
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#191815] hover:bg-[#F2EDE4] cursor-pointer"
                    >
                      Partner Bookstore Portal
                    </button>
                    {dbUser.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onNavigate('admin');
                        }}
                        className="w-full text-left px-3.5 py-2 font-semibold text-[#1C4532] hover:bg-[#F2EDE4] border-t border-[#DFD8CC] cursor-pointer"
                      >
                        Admin Console
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#7C2D28] hover:bg-[#F2EDE4] border-t border-[#DFD8CC] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#DFD8CC] bg-[#F2EDE4]">
          <form
            onSubmit={handleSearch}
            className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#7A746B] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by book title, author, subject, or ISBN..."
              className="flex-1 bg-white px-3 py-2 text-sm border border-[#DFD8CC] rounded-sm text-[#191815] focus:outline-none focus:border-[#1C4532]"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm whitespace-nowrap cursor-pointer"
            >
              Search Catalogue
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#DFD8CC] bg-[#FBF9F5] px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, author, or ISBN..."
              className="flex-1 bg-white px-3 py-2 text-sm border border-[#DFD8CC] rounded-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm"
            >
              Find
            </button>
          </form>

          <nav className="grid grid-cols-2 gap-2 text-sm">
            {(
              [
                ['home', 'Home'],
                ['buy', 'Buy Books'],
                ['sell', 'Sell Books'],
                ['about', 'About Smart Kitab'],
                ['orders', 'My Orders'],
                ['partner', 'Partner Bookstores'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(key);
                }}
                className={`text-left px-3 py-2.5 border rounded-sm font-medium ${
                  currentRoute === key
                    ? 'border-[#1C4532] bg-[#F2EDE4] text-[#191815]'
                    : 'border-[#DFD8CC] bg-white text-[#524E48]'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCategories();
              }}
              className="text-left px-3 py-2.5 border border-[#DFD8CC] bg-white rounded-sm font-medium text-[#524E48]"
            >
              Categories
            </button>

            {dbUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('admin');
                }}
                className="text-left px-3 py-2.5 border border-[#1C4532] bg-[#1C4532] text-white rounded-sm font-medium"
              >
                Admin Console
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
