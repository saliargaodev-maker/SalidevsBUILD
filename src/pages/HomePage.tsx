import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Facebook, ImagePlus, MessageCircle, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/seedCatalog';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function HomePage() {
  usePageMeta(
    'Ride. Explore. Experience.',
    'Discover skimboarding, downhill longboarding, surfskating, guided eco-adventures, events, and handcrafted boards in Argao, Cebu, Philippines.'
  );

  const { activities, settings, isAdmin } = useApp();

  const boardriding = activities.filter((a) => a.category === 'boardriding' && a.active).slice(0, 3);
  const adventures = activities.filter((a) => a.category === 'adventure' && a.active).slice(0, 3);

  return (
    <div>
      {/* Cinematic Full-Screen Hero */}
      <section className="relative min-h-[92vh] w-full flex items-end overflow-hidden bg-[#0A0D10]">
        <div className="absolute inset-0">
          <SmartImage
            src={settings.heroImageUrl || IMAGES.heroSkim}
            alt="Sali Argao Boardriding and Adventures in Argao, Cebu"
            loading="eager"
            className="w-full h-full object-cover object-center hero-kenburns"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0A0D10]/90 via-[#0A0D10]/40 to-[#0A0D10]/35"
          />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pb-16 sm:pb-24 pt-32">
          <p className="text-sm font-medium text-[#8ECAE0] mb-4 tracking-wide">
            Sali Argao Boardriding and Adventures Inc. · Argao, Cebu, Philippines
          </p>
          <h1
            className="font-display font-extrabold text-white tracking-tight leading-[1.02] max-w-4xl"
            style={{ fontSize: 'clamp(2.6rem, 6vw, 4.75rem)', textWrap: 'balance' }}
          >
            RIDE. EXPLORE. EXPERIENCE.
          </h1>
          <p className="mt-5 text-base sm:text-xl text-white/85 max-w-2xl leading-relaxed">
            {settings.tagline}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              to="/adventures"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-sm font-semibold tracking-wide whitespace-nowrap transition-colors"
            >
              <span>EXPLORE ADVENTURES</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center px-7 py-3.5 bg-white text-[#0A0D10] hover:bg-[#F5F2EC] text-sm font-semibold tracking-wide whitespace-nowrap transition-colors"
            >
              CONTACT US
            </Link>
            {isAdmin && (
              <Link
                to="/admin?tab=settings"
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-black/55 hover:bg-[#0E5A7A] text-white border border-white/30 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>Change Home Picture</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Announcement Bar (only if set) */}
      {settings.announcement && (
        <div className="bg-[#F5F2EC] border-b border-[#DDD5C7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#14191F]">
            <span>{settings.announcement}</span>
            <Link to="/contact" className="font-semibold text-[#0E5A7A] hover:underline whitespace-nowrap shrink-0">
              Contact us →
            </Link>
          </div>
        </div>
      )}

      {/* Featured Boardriding Sports — Asymmetric Editorial Grid */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-medium text-[#0E5A7A] mb-2">Boardriding Culture</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight">
                Featured Boardriding Sports
              </h2>
            </div>
            <Link
              to="/sports"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0D10] hover:text-[#0E5A7A] transition-colors whitespace-nowrap"
            >
              <span>View all sports</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {boardriding.map((sport, index) => (
              <Link
                key={sport.id}
                to={`/sports/${sport.slug}`}
                className={`group relative overflow-hidden bg-[#0A0D10] flex flex-col justify-end min-h-[340px] ${
                  index === 0 ? 'lg:col-span-7 lg:min-h-[460px]' : 'lg:col-span-5'
                } ${index === 2 ? 'lg:col-span-12 lg:min-h-[300px]' : ''}`}
              >
                <SmartImage
                  src={sport.imageUrl}
                  alt={sport.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                />
                <div className="relative z-10 p-7 sm:p-8">
                  <div className="text-xs text-[#C7D1DA] mb-2 flex flex-wrap items-center gap-2">
                    <span>{sport.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sport.duration}</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {sport.title}
                  </h3>
                  <p className="mt-2 text-sm text-white/80 max-w-xl leading-relaxed">
                    {sport.shortDescription}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Outdoor Adventures */}
      <section className="py-20 sm:py-24 bg-[#F5F2EC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-medium text-[#0E5A7A] mb-2">Beyond the Shoreline</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight">
                Featured Adventures in Argao
              </h2>
            </div>
            <Link
              to="/adventures"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0D10] hover:text-[#0E5A7A] transition-colors whitespace-nowrap"
            >
              <span>Explore all adventures</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {adventures.map((adv) => (
              <article key={adv.id} className="bg-white border border-[#DDD5C7] flex flex-col">
                <div className="aspect-[4/3] overflow-hidden bg-[#E9E3D7]">
                  <SmartImage
                    src={adv.imageUrl}
                    alt={adv.title}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="text-xs text-[#55616D] mb-2">
                    <span>{adv.difficulty}</span>
                    <span className="mx-1.5">·</span>
                    <span>{adv.duration}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0A0D10]">{adv.title}</h3>
                  <p className="mt-2 text-sm text-[#55616D] leading-relaxed flex-1">
                    {adv.shortDescription}
                  </p>
                  <div className="mt-5 pt-4 border-t border-[#F0EBE1] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#55616D]">{adv.locationName}</span>
                    <Link
                      to={`/sports/${adv.slug}`}
                      className="text-sm font-semibold text-[#0E5A7A] hover:text-[#0A0D10] transition-colors whitespace-nowrap"
                    >
                      Learn more →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Locally Made Boards & Equipment */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-medium text-[#0E5A7A] mb-2">Locally Crafted Equipment</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight">
                Popular Boards & Gear
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0D10] hover:text-[#0E5A7A] transition-colors whitespace-nowrap"
            >
              <span>Visit the shop</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border-t border-b border-[#E9E3D7] py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <ShoppingBag className="w-5 h-5 text-[#0E5A7A] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-xl font-bold text-[#0A0D10]">
                  Online shop is temporarily unavailable
                </h3>
                <p className="text-sm text-[#55616D] mt-1 leading-relaxed">
                  Online board and equipment ordering is paused for now. Message us directly on
                  Facebook or contact our team for inquiries.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="px-5 py-2.5 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* Upcoming Events & Competitions */}
      <section className="py-20 sm:py-24 bg-[#0A0D10] text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-medium text-[#8ECAE0] mb-2">Calendar</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                Upcoming Events & Clinics
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#8ECAE0] transition-colors whitespace-nowrap"
            >
              <span>See all events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border-t border-b border-white/10 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <Calendar className="w-5 h-5 text-[#8ECAE0] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Events are temporarily unavailable
                </h3>
                <p className="text-sm text-[#B0B8C1] mt-1 leading-relaxed">
                  Competition and community event registrations are paused for now while our next
                  schedule is finalized. Follow our Facebook page for announcements.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="px-5 py-2.5 border border-white/25 hover:border-white hover:bg-white hover:text-[#0A0D10] text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* Rider Testimonials */}
      <section className="py-20 sm:py-24 bg-[#F5F2EC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs font-medium text-[#0E5A7A] mb-2">Community Feedback</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight mb-12">
            Trusted by Local & Visiting Riders
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                quote:
                  'Booked a morning skimboarding clinic with my cousins from Cebu City. Within two hours we were all dropping cleanly on the sandbar with calm, safety-first coaching.',
                name: 'Marco Villanueva',
                role: 'Visiting Rider · Cebu City',
              },
              {
                quote:
                  'Their highland downhill session actually enforces proper helmet checks and corner spotters. It is reassuring to see an organized group championing safe longboarding in southern Cebu.',
                name: 'Clarissa Mendoza',
                role: 'Freeride Skater · Dumaguete',
              },
              {
                quote:
                  'Picked up a handcrafted SABAI foam-core skimboard straight from Argao. Light underfoot, durable rail finish, and great balance during shorebreak wraps.',
                name: 'Jomar Kintanar',
                role: 'Amateur Skimboarder · Argao',
              },
            ].map((item) => (
              <blockquote
                key={item.name}
                className="bg-white border border-[#DDD5C7] p-7 flex flex-col justify-between"
              >
                <p className="text-sm sm:text-base text-[#14191F] leading-relaxed">“{item.quote}”</p>
                <footer className="mt-6 pt-4 border-t border-[#F0EBE1]">
                  <p className="text-sm font-semibold text-[#0A0D10]">{item.name}</p>
                  <p className="text-xs text-[#55616D] mt-0.5">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Official Facebook Community & Contact CTA */}
      <section className="py-20 bg-white border-t border-[#E9E3D7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#0E5A7A] mb-2">Official Community Channel</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight">
              Follow SABAI on Facebook
            </h2>
            <p className="mt-4 text-base text-[#55616D] leading-relaxed max-w-2xl">
              Stay updated with daily Argao tide conditions, weekend surfskate flow schedules,
              competition heats, shoreline cleanups, and fresh custom board releases on our
              official Facebook page.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-sm font-semibold transition-colors"
              >
                <Facebook className="w-4 h-4" aria-hidden="true" />
                <span>Follow on Facebook</span>
              </a>
              <a
                href={settings.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#0A0D10] text-[#0A0D10] hover:bg-[#0A0D10] hover:text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Message on Messenger</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F5F2EC] border border-[#DDD5C7] p-8">
            <h3 className="font-display text-xl font-bold text-[#0A0D10] mb-4">
              Booking & Basecamp Info
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#55616D]">Basecamp Location</dt>
                <dd className="text-[#14191F] font-medium mt-0.5">{settings.officeAddress}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55616D]">Phone</dt>
                <dd className="text-[#14191F] font-mono tabular-nums mt-0.5">
                  {settings.contactPhone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55616D]">Email</dt>
                <dd className="text-[#14191F] mt-0.5">{settings.contactEmail}</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="px-5 py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A] transition-colors"
              >
                Contact Us
              </Link>
              <Link
                to="/messenger"
                className="px-5 py-2.5 border border-[#DDD5C7] bg-white text-[#14191F] text-xs font-semibold hover:border-[#0A0D10] transition-colors"
              >
                Open Messenger
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
