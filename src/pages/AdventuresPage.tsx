import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function AdventuresPage() {
  usePageMeta(
    'Adventures',
    'Browse guided boardriding, river trekking, hiking, camping, and stand-up paddleboarding adventures in Argao, Cebu.'
  );

  const { activities, isAdmin } = useApp();
  const [filter, setFilter] = useState<'all' | 'boardriding' | 'adventure'>('all');

  const filtered = activities.filter(
    (a) => a.active && (filter === 'all' || a.category === filter)
  );

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-3">Guided Experiences</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Adventures in Argao, Cebu
            </h1>
            <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl leading-relaxed">
              From coastal sandbars and scenic mountain asphalt to freshwater canyons and sunrise
              ridge hikes — explore every verified activity led by SABAI.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/admin?tab=activities"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>Upload / Manage Photos</span>
            </Link>
          )}
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 mb-10 border-b border-[#E9E3D7] pb-5">
            {[
              { id: 'all', label: 'All Experiences' },
              { id: 'boardriding', label: 'Boardriding Sports' },
              { id: 'adventure', label: 'Outdoor Adventures' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as 'all' | 'boardriding' | 'adventure')}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#0A0D10] text-white'
                    : 'bg-[#F5F2EC] text-[#39424B] hover:bg-[#E9E3D7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((item) => (
              <article key={item.id} className="bg-white border border-[#DDD5C7] flex flex-col">
                <Link to={`/sports/${item.slug}`} className="aspect-[4/3] overflow-hidden bg-[#F5F2EC]">
                  <SmartImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                  />
                </Link>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-[#55616D] mb-2">
                    {item.difficulty}
                    <span className="mx-1.5">·</span>
                    {item.duration}
                  </p>
                  <Link
                    to={`/sports/${item.slug}`}
                    className="font-display text-xl font-bold text-[#0A0D10] hover:text-[#0E5A7A] transition-colors"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-2 text-sm text-[#55616D] leading-relaxed flex-1">
                    {item.shortDescription}
                  </p>
                  <p className="mt-3 text-xs text-[#55616D]">{item.locationName}</p>
                  <div className="mt-5 pt-4 border-t border-[#F0EBE1] flex items-center justify-between">
                    <span className="text-xs text-[#55616D]">{item.duration}</span>
                    <Link
                      to={`/sports/${item.slug}`}
                      className="px-4 py-2 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
