import { Link } from 'react-router-dom';
import { Calendar, Facebook, ImagePlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function EventsPage() {
  usePageMeta(
    'Events & Competitions',
    'SABAI events and competition schedules are currently unavailable. Check back for upcoming announcements in Argao, Cebu.'
  );

  const { settings, events, isAdmin } = useApp();

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-3">Competitions & Gatherings</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Events & Competitions
            </h1>
            <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl">
              Grassroots skimboarding opens, safety-led downhill freerides, surfskate jams, sports
              clinics, and coastal stewardship days across Argao, Cebu.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/admin?tab=events"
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
            <Calendar className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
              Events Are Currently Unavailable
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#55616D] leading-relaxed">
              Event schedules and registrations are paused for now while we finalize our upcoming
              calendar. Please follow our Facebook page or contact us for announcements.
            </p>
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
                <span>Follow for Updates</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {events.length > 0 && (
        <section className="py-16 bg-white border-t border-[#E9E3D7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="mb-8">
              <p className="text-xs font-medium text-[#0E5A7A] mb-1">Event Archive</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D10]">
                Community Events Preview
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="bg-white border border-[#DDD5C7] flex flex-col overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-[#F5F2EC] overflow-hidden">
                    <SmartImage
                      src={ev.imageUrl}
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs text-[#0E5A7A] font-medium">
                      {ev.category} · {ev.date}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0A0D10] mt-1">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-[#55616D] mt-1">{ev.venue}</p>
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
