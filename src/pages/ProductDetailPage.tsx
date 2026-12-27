import { Link } from 'react-router-dom';
import { Facebook, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';

export function ProductDetailPage() {
  usePageMeta(
    'Shop Unavailable',
    'The SABAI online shop is currently unavailable. Please contact us for updates.'
  );

  const { settings } = useApp();

  return (
    <div className="pt-16 min-h-[75vh] bg-[#F5F2EC] flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-[#DDD5C7] p-8 sm:p-10 text-center">
        <ShoppingBag className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" aria-hidden="true" />
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
          The Shop Is Currently Unavailable
        </h1>
        <p className="mt-3 text-sm text-[#55616D] leading-relaxed">
          Product listings and online ordering are paused for now. Please contact our team or visit
          our Facebook page for updates.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/contact"
            className="px-6 py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors"
          >
            Contact Us
          </Link>
          <a
            href={settings.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 border border-[#DDD5C7] bg-white hover:border-[#0A0D10] text-sm font-semibold text-[#14191F] transition-colors"
          >
            <Facebook className="w-4 h-4" aria-hidden="true" />
            <span>Facebook</span>
          </a>
        </div>
      </div>
    </div>
  );
}
