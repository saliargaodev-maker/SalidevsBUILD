import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ImagePlus, Play, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageMeta } from '../lib/format';
import { GalleryCategory, GalleryMedia } from '../types/domain';
import { SmartImage } from '../components/ui/SmartImage';

const CATEGORIES: Array<'All' | GalleryCategory> = [
  'All',
  'Skimboarding',
  'Longboarding',
  'Surfskating',
  'Adventures',
  'Beaches',
  'Mountains',
  'Events',
  'Community',
  'Behind the Scenes',
];

export function GalleryPage() {
  usePageMeta(
    'Gallery',
    'Browse skimboarding, downhill longboarding, surfskating, Argao beach, mountain river, and community event photos and videos.'
  );

  const { gallery, settings, isAdmin, showToast } = useApp();
  const facebookPhotosUrl = `${settings.facebookUrl.replace(/\/+$/, '')}/photos`;
  const [filter, setFilter] = useState<'All' | GalleryCategory>('All');
  const [lightbox, setLightbox] = useState<GalleryMedia | null>(null);

  const filtered = gallery.filter((g) => filter === 'All' || g.category === filter);

  async function shareItem(item: GalleryMedia) {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: item.caption || item.title, url: shareUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Gallery link copied for sharing.');
    } catch {
      showToast('Ready to share from your browser address bar.');
    }
  }

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-3">Media Archive</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Photo & Video Gallery
            </h1>
            <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl">
              Moments from Argao’s sandbars, highland asphalt, waterfront concrete lanes, canyon
              trails, and workshop shaping bench.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/admin?tab=gallery"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>Upload Pictures</span>
            </Link>
          )}
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap gap-1.5 mb-10 pb-6 border-b border-[#E9E3D7]">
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

          {filtered.length === 0 ? (
            <div className="py-20 text-center text-sm text-[#55616D]">
              No media items in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightbox(item)}
                  className="group text-left flex flex-col border border-[#E9E3D7] bg-white overflow-hidden"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F2EC]">
                    {item.mediaType === 'video' ? (
                      <div className="w-full h-full bg-[#0A0D10] flex items-center justify-center">
                        <Play className="w-10 h-10 text-white" />
                      </div>
                    ) : (
                      <SmartImage
                        src={item.url}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#0E5A7A] font-medium">{item.category}</p>
                    <h2 className="font-display text-base font-bold text-[#0A0D10] mt-0.5">
                      {item.title}
                    </h2>
                    {item.caption && (
                      <p className="text-xs text-[#55616D] mt-1 line-clamp-2">{item.caption}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="mt-14 bg-[#F5F2EC] border border-[#DDD5C7] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A0D10]">
                Official Photos on Facebook
              </h2>
              <p className="text-sm text-[#55616D] mt-1">
                Browse the latest community sessions, beach rides, and event albums directly on our
                official Facebook page.
              </p>
            </div>
            <a
              href={facebookPhotosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0A0D10] text-white text-sm font-semibold hover:bg-[#0E5A7A] transition-colors shrink-0"
            >
              <span>View Facebook Photos</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#0A0D10] text-white border border-white/15 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <p className="text-xs text-[#8ECAE0]">{lightbox.category}</p>
                <h3 className="font-display text-base font-bold">{lightbox.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void shareItem(lightbox)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/25 text-xs font-medium hover:border-white"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Close lightbox"
                  className="p-2 hover:text-[#8ECAE0]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-black max-h-[70vh] flex items-center justify-center overflow-hidden">
              {lightbox.mediaType === 'video' ? (
                <video src={lightbox.url} controls className="max-h-[70vh] w-full" />
              ) : (
                <SmartImage
                  src={lightbox.url}
                  alt={lightbox.title}
                  className="max-h-[70vh] w-full object-contain"
                />
              )}
            </div>
            {lightbox.caption && (
              <p className="px-5 py-4 text-sm text-[#CBD2D9]">{lightbox.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
