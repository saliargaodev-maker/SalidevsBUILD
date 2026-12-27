import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, User, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function Navbar() {
  const { pathname } = useLocation();
  const { user, isAdmin } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === '/';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 36);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setExploreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const solidHeader = !isHome || scrolled || mobileOpen;

  const linkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-0.5 ${
      active
        ? solidHeader
          ? 'text-[#0E5A7A] border-b border-[#0E5A7A]'
          : 'text-white border-b border-white'
        : solidHeader
        ? 'text-[#39424B] hover:text-[#0A0D10]'
        : 'text-white/85 hover:text-white'
    }`;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
        solidHeader
          ? 'bg-white/95 backdrop-blur-md border-b border-[#DDD5C7]'
          : 'bg-gradient-to-b from-black/65 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <Link
          to="/"
          className={`font-display text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 ${
            solidHeader ? 'text-[#0A0D10]' : 'text-white'
          }`}
        >
          SABAI
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          <Link to="/sports" className={linkClass(pathname.startsWith('/sports'))}>
            Sports
          </Link>
          <Link to="/adventures" className={linkClass(pathname === '/adventures')}>
            Adventures
          </Link>
          <Link to="/shop" className={linkClass(pathname.startsWith('/shop'))}>
            Shop
          </Link>
          <Link to="/events" className={linkClass(pathname === '/events')}>
            Events
          </Link>
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setExploreOpen((v) => !v)}
              aria-expanded={exploreOpen}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
                solidHeader
                  ? 'text-[#39424B] hover:text-[#0A0D10]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <span>Explore</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {exploreOpen && (
              <div className="absolute right-0 mt-3 w-52 bg-white border border-[#DDD5C7] shadow-lg py-2 text-sm text-[#14191F]">
                <Link to="/about" className="block px-4 py-2.5 hover:bg-[#F5F2EC] transition-colors">
                  About Us
                </Link>
                <Link to="/gallery" className="block px-4 py-2.5 hover:bg-[#F5F2EC] transition-colors">
                  Gallery
                </Link>
                <Link to="/locations" className="block px-4 py-2.5 hover:bg-[#F5F2EC] transition-colors">
                  Locations & Maps
                </Link>
                <Link to="/contact" className="block px-4 py-2.5 hover:bg-[#F5F2EC] transition-colors">
                  Contact Us
                </Link>
                <div className="my-1 border-t border-[#E9E3D7]" />
                <Link to="/account" className="block px-4 py-2.5 hover:bg-[#F5F2EC] transition-colors">
                  {user ? 'My Account' : 'Sign In / Account'}
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="block px-4 py-2.5 text-[#0E5A7A] font-semibold hover:bg-[#F5F2EC] transition-colors"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Actions + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/account"
            aria-label="My Account"
            className={`hidden sm:inline-flex p-2 transition-colors ${
              solidHeader
                ? 'text-[#14191F] hover:text-[#0E5A7A]'
                : 'text-white hover:text-white/80'
            }`}
          >
            <User className="w-5 h-5" aria-hidden="true" />
          </Link>

          <Link
            to="/contact"
            className={`hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors ${
              solidHeader
                ? 'bg-[#0A0D10] text-white hover:bg-[#0E5A7A]'
                : 'bg-white text-[#0A0D10] hover:bg-[#F5F2EC]'
            }`}
          >
            Contact Us
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className={`lg:hidden p-2 ${solidHeader ? 'text-[#0A0D10]' : 'text-white'}`}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Full Mobile Menu listing every page */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#DDD5C7] max-h-[calc(100vh-4rem)] overflow-y-auto px-5 py-6">
          <div className="grid grid-cols-1 gap-1 text-base font-medium text-[#14191F]">
            {[
              { to: '/', label: 'Home' },
              { to: '/about', label: 'About Us' },
              { to: '/adventures', label: 'Adventures' },
              { to: '/sports', label: 'Boardriding Sports' },
              { to: '/book', label: 'Book an Adventure' },
              { to: '/shop', label: 'Shop' },
              { to: '/events', label: 'Events' },
              { to: '/gallery', label: 'Gallery' },
              { to: '/locations', label: 'Locations & Maps' },
              { to: '/contact', label: 'Contact Us' },
              { to: '/account', label: 'My Account' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`py-3 px-2 border-b border-[#F0EBE1] flex items-center justify-between ${
                  pathname === item.to ? 'text-[#0E5A7A] font-semibold' : ''
                }`}
              >
                <span>{item.label}</span>
              </Link>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                className="py-3 px-2 text-[#0E5A7A] font-semibold border-b border-[#F0EBE1]"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
          <Link
            to="/contact"
            className="mt-6 w-full inline-flex items-center justify-center py-3 bg-[#0A0D10] text-white text-sm font-semibold"
          >
            Contact Us
          </Link>
        </div>
      )}
    </header>
  );
}
