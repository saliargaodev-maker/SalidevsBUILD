import { Link } from 'react-router-dom';
import { Facebook, ImagePlus, Mail, MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function ShopPage() {
  usePageMeta(
    'Shop Unavailable',
    'The SABAI online board and equipment shop is currently unavailable. Contact us directly for board and gear inquiries in Argao, Cebu.'
  );

  const { settings, products, isAdmin } = useApp();
  const visibleProducts = products.filter((p) => p.active);

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-3">Board & Equipment Store</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Online Shop
            </h1>
            <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl">
              Handcrafted skimboards, downhill longboards, surfskates, accessories, and gear from
              Argao, Cebu.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/admin?tab=products"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>Upload / Manage Photos</span>
            </Link>
          )}
        </div>
      </section>

      <section className="py-16 bg-[#F5F2EC]">
        <div className="max-w-2xl mx-auto px-5 sm:px-8">
          <div className="bg-white border border-[#DDD5C7] p-8 sm:p-12 text-center">
            <ShoppingBag className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
              The Shop Is Currently Unavailable
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#55616D] leading-relaxed">
              Online ordering and checkout are paused for now. Please contact our team directly or
              follow our Facebook page for availability updates.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-[#14191F]">
              <a
                href={`tel:${settings.contactPhone}`}
                className="inline-flex items-center gap-2 hover:text-[#0E5A7A] transition-colors font-mono tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#0E5A7A]" aria-hidden="true" />
                <span>{settings.contactPhone}</span>
              </a>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex items-center gap-2 hover:text-[#0E5A7A] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#0E5A7A]" aria-hidden="true" />
                <span>{settings.contactEmail}</span>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/contact"
                className="px-6 py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Contact Us
              </Link>
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#DDD5C7] bg-white hover:border-[#0A0D10] text-sm font-semibold text-[#14191F] transition-colors whitespace-nowrap"
              >
                <Facebook className="w-4 h-4" aria-hidden="true" />
                <span>Facebook</span>
              </a>
              <a
                href={settings.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#DDD5C7] bg-white hover:border-[#0A0D10] text-sm font-semibold text-[#14191F] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Messenger</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {visibleProducts.length > 0 && (
        <section className="py-16 bg-white border-t border-[#E9E3D7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="mb-8">
              <p className="text-xs font-medium text-[#0E5A7A] mb-1">Catalog Preview</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
                Boards & Gear Gallery
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {visibleProducts.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#DDD5C7] flex flex-col overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-[#F5F2EC] overflow-hidden">
                    <SmartImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#0E5A7A] font-medium">{item.category}</p>
                    <h3 className="font-display text-base font-bold text-[#0A0D10] mt-0.5">
                      {item.name}
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
