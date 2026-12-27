import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, MapPin, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function SportDetailPage() {
  const { slug } = useParams();
  const { activities } = useApp();
  const activity = activities.find((a) => a.slug === slug) || activities[0];

  usePageMeta(
    activity.title,
    `${activity.title} in Argao, Cebu: ${activity.shortDescription}`
  );

  return (
    <div className="pt-16">
      <section className="relative bg-[#0A0D10] text-white py-20 sm:py-28 overflow-hidden">
        <SmartImage
          src={activity.imageUrl}
          alt={activity.title}
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0D10] via-[#0A0D10]/70 to-[#0A0D10]/60"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <Link
            to={activity.category === 'boardriding' ? '/sports' : '/adventures'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8ECAE0] hover:text-white mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {activity.category === 'boardriding' ? 'Boardriding Sports' : 'Adventures'}</span>
          </Link>
          <p className="text-xs text-[#CBD2D9] mb-2">
            {activity.difficulty}
            <span className="mx-2">·</span>
            {activity.duration}
            <span className="mx-2">·</span>
            {activity.availability}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
            {activity.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            {activity.shortDescription}
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 space-y-10">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0A0D10] mb-4">Overview</h2>
              <p className="text-base text-[#39424B] leading-relaxed">{activity.description}</p>
            </div>

            {activity.highlights && activity.highlights.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0A0D10] mb-5">
                  What’s Included
                </h2>
                <ul className="space-y-3">
                  {activity.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-[#39424B]">
                      <Check className="w-4 h-4 text-[#0E5A7A] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activity.safetyNotes && (
              <div className="bg-[#F5F2EC] border border-[#DDD5C7] p-6">
                <div className="flex items-center gap-2 text-[#0A0D10] font-semibold text-sm mb-2">
                  <ShieldAlert className="w-4 h-4 text-[#0E5A7A]" aria-hidden="true" />
                  <span>Safety Requirements</span>
                </div>
                <p className="text-sm text-[#39424B] leading-relaxed">{activity.safetyNotes}</p>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="bg-[#F5F2EC] border border-[#DDD5C7] p-7 lg:sticky lg:top-24">
              <p className="text-xs font-medium text-[#0E5A7A]">Session Details</p>
              <h2 className="font-display text-xl font-bold text-[#0A0D10] mt-1">
                {activity.duration} · {activity.difficulty}
              </h2>
              <div className="mt-5 space-y-3 text-sm text-[#39424B] border-t border-[#DDD5C7] pt-5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#0E5A7A] mt-0.5 shrink-0" />
                  <span>{activity.locationName}</span>
                </div>
                <p className="text-xs text-[#55616D]">Schedule: {activity.availability}</p>
                <p className="text-xs text-[#55616D]">
                  Online bookings are currently paused. Please contact our team directly for
                  inquiries and availability updates.
                </p>
              </div>
              <Link
                to="/contact"
                className="mt-6 w-full inline-flex items-center justify-center py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors"
              >
                Contact to Inquire
              </Link>
              <Link
                to="/locations"
                className="mt-3 w-full inline-flex items-center justify-center py-2.5 border border-[#DDD5C7] bg-white hover:border-[#0A0D10] text-xs font-semibold text-[#14191F] transition-colors"
              >
                View Location on Map
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
