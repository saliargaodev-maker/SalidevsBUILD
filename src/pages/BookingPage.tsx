import { Link } from 'react-router-dom';
import { CalendarX, Facebook, Mail, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';

export function BookingPage() {
  usePageMeta(
    'Booking Unavailable',
    'Online adventure bookings for Sali Argao Boardriding and Adventures Inc. are currently unavailable. Reach out to us directly for inquiries.'
  );

  const { settings } = useApp();

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs font-medium text-[#8ECAE0] mb-3">Reservations</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
            Book an Adventure
          </h1>
          <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl">
            Boardriding lessons, rentals, and guided outdoor experiences in Argao, Cebu.
          </p>
        </div>
      </section>

      <section className="py-24 bg-[#F5F2EC]">
        <div className="max-w-2xl mx-auto px-5 sm:px-8">
          <div className="bg-white border border-[#DDD5C7] p-8 sm:p-12 text-center">
            <CalendarX className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
              Booking Is Currently Unavailable
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#55616D] leading-relaxed">
              Online reservations are paused for now. For questions or updates about future
              sessions, please reach out to us directly using the details below.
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
    </div>
  );
}
