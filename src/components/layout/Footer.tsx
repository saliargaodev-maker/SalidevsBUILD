import { Link } from 'react-router-dom';
import { Facebook, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function Footer() {
  const { settings, isAdmin } = useApp();

  return (
    <footer className="bg-[#0A0D10] text-[#F5F2EC] pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div>
            <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-white">
              SABAI
            </Link>
            <p className="mt-3 text-sm text-[#B0B8C1] leading-relaxed max-w-xs">
              {settings.businessName}. Boardriding sports training, guided adventures, community
              competitions, and locally crafted boards in Argao, Cebu.
            </p>
            <div className="mt-5 flex items-center gap-4">
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-medium text-white hover:text-[#5CB6D6] transition-colors"
              >
                <Facebook className="w-4 h-4" aria-hidden="true" />
                <span>Facebook</span>
              </a>
              <a
                href={settings.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-medium text-white hover:text-[#5CB6D6] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Messenger</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Boardriding & Adventures</h3>
            <ul className="space-y-2.5 text-sm text-[#B0B8C1]">
              <li><Link to="/sports/skimboarding" className="hover:text-white transition-colors">Skimboarding</Link></li>
              <li><Link to="/sports/downhill-longboarding" className="hover:text-white transition-colors">Downhill Longboarding</Link></li>
              <li><Link to="/sports/surfskating" className="hover:text-white transition-colors">Surfskating</Link></li>
              <li><Link to="/adventures" className="hover:text-white transition-colors">Outdoor Adventures</Link></li>
              <li><Link to="/book" className="hover:text-white transition-colors">Book an Adventure</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#B0B8C1]">
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/shop" className="hover:text-white transition-colors">Online Shop</Link></li>
              <li><Link to="/events" className="hover:text-white transition-colors">Events & Competitions</Link></li>
              <li><Link to="/gallery" className="hover:text-white transition-colors">Photo & Video Gallery</Link></li>
              <li><Link to="/locations" className="hover:text-white transition-colors">Locations & Maps</Link></li>
              <li><Link to="/account" className="hover:text-white transition-colors">My Account</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-[#B0B8C1]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#5CB6D6]" aria-hidden="true" />
                <span>{settings.officeAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0 text-[#5CB6D6]" aria-hidden="true" />
                <a href={`tel:${settings.contactPhone}`} className="hover:text-white transition-colors tabular-nums">
                  {settings.contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-[#5CB6D6]" aria-hidden="true" />
                <a href={`mailto:${settings.contactEmail}`} className="hover:text-white transition-colors">
                  {settings.contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8A949E]">
          <p>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link>
            {isAdmin && (
              <Link to="/admin" className="hover:text-white transition-colors">Admin Portal</Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
