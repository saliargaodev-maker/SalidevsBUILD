import { useNavigate } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function CartDrawer() {
  const { cartOpen, setCartOpen } = useApp();
  const navigate = useNavigate();

  if (!cartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shop notice"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E9E3D7] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#0A0D10]">Online Shop</h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close drawer"
            className="p-2 text-[#55616D] hover:text-[#0A0D10]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <ShoppingBag className="w-9 h-9 text-[#0E5A7A] mb-3" aria-hidden="true" />
          <h3 className="font-display text-xl font-bold text-[#0A0D10]">
            Currently Unavailable
          </h3>
          <p className="text-sm text-[#55616D] mt-2 mb-6 leading-relaxed">
            The online shop and checkout are paused for now. Reach out to us directly for updates.
          </p>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              navigate('/contact');
            }}
            className="px-6 py-3 bg-[#0A0D10] text-white text-sm font-semibold hover:bg-[#0E5A7A] transition-colors"
          >
            Contact Us
          </button>
        </div>
      </aside>
    </div>
  );
}
