import { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { LocationCategory, LocationPin } from '../types/domain';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const ARGAO_CENTER = { lat: 9.8825, lng: 123.6056 };

const CATEGORIES: Array<'All' | LocationCategory> = [
  'All',
  'Meeting Point',
  'Skimboarding',
  'Longboarding',
  'Surfskating',
  'Tourism',
];

const PIN_COLORS: Record<LocationCategory, string> = {
  'Meeting Point': '#0A0D10',
  Skimboarding: '#0E5A7A',
  Longboarding: '#B45309',
  Surfskating: '#167DA3',
  Tourism: '#15803D',
};

export function LocationsPage() {
  usePageMeta(
    'Locations & Maps',
    'Verified skimboarding sandbars, downhill longboard roads, surfskate lanes, meeting points, and eco-tourism spots in Argao, Cebu.'
  );

  const { locations } = useApp();
  const [filter, setFilter] = useState<'All' | LocationCategory>('All');
  const [activeLoc, setActiveLoc] = useState<LocationPin | null>(locations[0] || null);
  const [mapCenter, setMapCenter] = useState(ARGAO_CENTER);

  const visibleLocations = locations.filter(
    (loc) => filter === 'All' || loc.category === filter
  );

  const selectLocation = (loc: LocationPin) => {
    setActiveLoc(loc);
    setMapCenter({ lat: loc.lat, lng: loc.lng });
  };

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs font-medium text-[#8ECAE0] mb-2">Interactive Map</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
            Locations & Verified Routes
          </h1>
          <p className="mt-3 text-base text-[#CBD2D9] max-w-2xl">
            Explore SABAI’s verified skimboarding breaks, downhill asphalt corridors, surfskate
            promenade, basecamp meeting point, and river trails in Argao, Cebu. Always review safety
            notes before heading out.
          </p>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap gap-1.5 mb-8">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filter === cat
                    ? 'bg-[#0A0D10] text-white'
                    : 'bg-[#F5F2EC] text-[#39424B] hover:bg-[#E9E3D7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Location directory list */}
            <div className="lg:col-span-5 space-y-4 max-h-[600px] overflow-y-auto pr-1">
              {visibleLocations.map((loc) => {
                const selected = activeLoc?.id === loc.id;
                return (
                  <div
                    key={loc.id}
                    onClick={() => selectLocation(loc)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') selectLocation(loc);
                    }}
                    className={`p-5 border cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#0E5A7A] bg-[#F5F2EC]'
                        : 'border-[#DDD5C7] bg-white hover:border-[#0A0D10]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#0E5A7A] font-medium flex items-center gap-1.5">
                          <span>{loc.category}</span>
                          {loc.verified && (
                            <>
                              <span aria-hidden="true" className="text-[#8A949E]">·</span>
                              <span className="inline-flex items-center gap-1 text-[#15803D]">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                Verified
                              </span>
                            </>
                          )}
                        </p>
                        <h2 className="font-display text-lg font-bold text-[#0A0D10] mt-1">
                          {loc.name}
                        </h2>
                      </div>
                      <MapPin className="w-4 h-4 text-[#0E5A7A] shrink-0 mt-1" aria-hidden="true" />
                    </div>
                    <p className="mt-2 text-sm text-[#55616D] leading-relaxed">{loc.description}</p>
                    {loc.safetyWarning && (
                      <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{loc.safetyWarning}</span>
                      </div>
                    )}
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-[#55616D]">
                        {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                      </span>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-semibold text-[#0E5A7A] hover:underline"
                      >
                        <span>Directions</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Google Map */}
            <div className="lg:col-span-7 border border-[#DDD5C7] bg-[#F5F2EC]">
              {MAPS_API_KEY ? (
                <div className="h-[520px] lg:h-[600px] w-full">
                  <APIProvider apiKey={MAPS_API_KEY} language="en" region="PH">
                    <GoogleMap
                      defaultCenter={ARGAO_CENTER}
                      center={mapCenter}
                      defaultZoom={12}
                      mapId="DEMO_MAP_ID"
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      gestureHandling="cooperative"
                      onCenterChanged={(ev) => {
                        const c = ev.detail.center;
                        if (c) setMapCenter({ lat: c.lat, lng: c.lng });
                      }}
                      className="w-full h-full"
                    >
                      {visibleLocations.map((loc) => (
                        <AdvancedMarker
                          key={loc.id}
                          position={{ lat: loc.lat, lng: loc.lng }}
                          title={loc.name}
                          onClick={() => setActiveLoc(loc)}
                        >
                          <Pin
                            background={PIN_COLORS[loc.category] || '#0E5A7A'}
                            borderColor="#FFFFFF"
                            glyphColor="#FFFFFF"
                          />
                        </AdvancedMarker>
                      ))}
                      {activeLoc && (
                        <InfoWindow
                          position={{ lat: activeLoc.lat, lng: activeLoc.lng }}
                          onCloseClick={() => setActiveLoc(null)}
                        >
                          <div className="max-w-[230px] p-1 text-[#14191F]">
                            <p className="text-[11px] font-semibold text-[#0E5A7A]">
                              {activeLoc.category}
                            </p>
                            <h3 className="text-sm font-bold mt-0.5">{activeLoc.name}</h3>
                            <p className="text-xs text-[#55616D] mt-1">{activeLoc.description}</p>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${activeLoc.lat},${activeLoc.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block mt-2 text-xs font-semibold text-[#0E5A7A] underline"
                            >
                              Open Directions in Google Maps
                            </a>
                          </div>
                        </InfoWindow>
                      )}
                    </GoogleMap>
                  </APIProvider>
                </div>
              ) : (
                <div className="h-[520px] flex flex-col items-center justify-center p-8 text-center">
                  <MapPin className="w-10 h-10 text-[#0E5A7A] mb-3" />
                  <h3 className="font-display text-xl font-bold text-[#0A0D10]">
                    Interactive Map Key Not Configured
                  </h3>
                  <p className="text-sm text-[#55616D] max-w-md mt-2">
                    Select any verified location card on the left to launch turn-by-turn directions
                    directly in Google Maps.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
