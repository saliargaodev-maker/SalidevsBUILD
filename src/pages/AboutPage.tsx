import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/seedCatalog';
import { usePageMeta } from '../lib/format';
import { SmartImage } from '../components/ui/SmartImage';

export function AboutPage() {
  usePageMeta(
    'About Us',
    'Learn about Sali Argao Boardriding and Adventures Inc. (SABAI), our mission, boardriding culture, conservation work, and local board craftsmanship in Argao, Cebu.'
  );

  const { settings } = useApp();

  const pillars = [
    {
      num: '01.',
      title: 'Boardriding Culture',
      body: 'Connecting skimboarders, downhill longboarders, and surfskaters across Argao and southern Cebu through regular community sessions and respectful beach etiquette.',
    },
    {
      num: '02.',
      title: 'Sports Development',
      body: 'Structured beginner clinics, youth rider workshops, and competitive preparation focused on proper fundamentals, protective gear discipline, and progression.',
    },
    {
      num: '03.',
      title: 'Adventure Tourism',
      body: 'Safe, small-group coastal and highland excursions led by Argao residents who know the tides, terrain, weather patterns, and cultural stories firsthand.',
    },
    {
      num: '04.',
      title: 'Environmental Conservation',
      body: 'Quarterly shoreline cleanups, Leave No Trace river trekking guidelines, and watershed stewardship partnering with local barangays and youth organizations.',
    },
    {
      num: '05.',
      title: 'Local Partnerships',
      body: 'Collaborating with Argao tourism groups, coastal resorts, transport drivers, and heritage cafés so adventure spending stays directly in our town.',
    },
    {
      num: '06.',
      title: 'Local Athletes & Craftsmanship',
      body: 'Every board shaped in our workshop supports homegrown builders, funds youth clinic gear, and equips riders with durable Philippine-tested designs.',
    },
  ];

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#8ECAE0] mb-3">About SABAI</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {settings.businessName}
            </h1>
            <p className="mt-6 text-base text-[#CBD2D9] leading-relaxed">
              {settings.aboutBackground}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/sports"
                className="px-6 py-3 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-sm font-semibold transition-colors"
              >
                Explore Sports
              </Link>
              <Link
                to="/contact"
                className="px-6 py-3 border border-white/25 hover:border-white text-white text-sm font-semibold transition-colors"
              >
                Partner With Us
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden bg-[#12161B]">
              <SmartImage
                src={IMAGES.river}
                alt="Argao mountain river eco-adventure guided by SABAI"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#F5F2EC] border-b border-[#DDD5C7]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="bg-white border border-[#DDD5C7] p-8 sm:p-10">
            <h2 className="font-display text-2xl font-bold text-[#0A0D10] mb-4">Our Mission</h2>
            <p className="text-base text-[#39424B] leading-relaxed">{settings.mission}</p>
          </div>
          <div className="bg-white border border-[#DDD5C7] p-8 sm:p-10">
            <h2 className="font-display text-2xl font-bold text-[#0A0D10] mb-4">Our Vision</h2>
            <p className="text-base text-[#39424B] leading-relaxed">{settings.vision}</p>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-xs font-medium text-[#0E5A7A] mb-2">Community Pillars</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0D10] tracking-tight">
              Built in Argao, for Riders and Locals Alike
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {pillars.map((p) => (
              <div key={p.num} className="pt-6 border-t border-[#DDD5C7]">
                <h3 className="font-display text-lg font-bold text-[#0A0D10]">
                  {p.num} {p.title}
                </h3>
                <p className="mt-3 text-sm text-[#55616D] leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
