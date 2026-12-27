import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function SportsPage() {
  usePageMeta(
    'Boardriding Sports',
    'Skimboarding lessons, downhill longboarding training, and surfskate clinics in Argao, Cebu, Philippines.'
  );

  const { activities } = useApp();
  const sports = activities.filter((a) => a.category === 'boardriding' && a.active);

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs font-medium text-[#8ECAE0] mb-3">Boardriding Disciplines</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
            Boardriding Sports in Argao, Cebu
          </h1>
          <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl leading-relaxed">
            Structured coaching, safety-led sessions, rentals, and community progression across
            skimboarding, downhill longboarding, surfskating, and coastal water sports.
          </p>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-16">
          {sports.map((sport, index) => (
            <article
              key={sport.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-16 border-b border-[#E9E3D7] last:border-b-0 last:pb-0"
            >
              <div className={`lg:col-span-6 ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
                <div className="aspect-[4/3] overflow-hidden bg-[#F5F2EC]">
                  <SmartImage
                    src={sport.imageUrl}
                    alt={sport.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className={`lg:col-span-6 ${index % 2 === 1 ? 'lg:order-1' : ''}`}>
                <p className="text-xs text-[#55616D] mb-2">
                  {sport.difficulty}
                  <span className="mx-1.5">·</span>
                  {sport.duration}
                  <span className="mx-1.5">·</span>
                  {sport.locationName}
                </p>
                <h2 className="font-display text-3xl font-bold text-[#0A0D10]">{sport.title}</h2>
                <p className="mt-4 text-base text-[#55616D] leading-relaxed">{sport.description}</p>
                <p className="mt-4 text-xs text-[#55616D]">Availability: {sport.availability}</p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Link
                    to={`/sports/${sport.slug}`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors"
                  >
                    <span>View Program</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/contact"
                    className="px-6 py-3 border border-[#DDD5C7] hover:border-[#0A0D10] text-sm font-semibold text-[#0A0D10] transition-colors"
                  >
                    Inquire Now
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
