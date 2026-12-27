import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogOut, Shield, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { usePageMeta } from '../lib/format';
import { Booking, EventRegistration, Order } from '../types/domain';

export function AccountPage() {
  usePageMeta(
    'My Account',
    'Sign in with Google to manage your SABAI profile, adventure reservations, shop orders, and event registrations.'
  );

  const { user, profile, authReady, isAdmin, signInGoogle, signingIn, logOut, refreshProfile, showToast } =
    useApp();

  const [tab, setTab] = useState<'bookings' | 'orders' | 'events' | 'profile'>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [loading, setLoading] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [refDraft, setRefDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setPhotoUrl(profile.photoUrl || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;
    let active = true;

    async function loadMine() {
      setLoading(true);
      try {
        const [bSnap, oSnap, rSnap] = await Promise.all([
          getDocs(query(collection(db, 'bookings'), where('userId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'orders'), where('userId', '==', uid), limit(50))),
          getDocs(query(collection(db, 'eventRegistrations'), where('userId', '==', uid), limit(50))),
        ]);
        if (!active) return;
        setBookings(bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })));
        setOrders(oSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
        setRegistrations(
          rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRegistration, 'id'>) }))
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'accountRecords');
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadMine();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 40),
        address: address.trim().slice(0, 300),
        photoUrl: photoUrl.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      showToast('Profile updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  }

  async function cancelBooking(b: Booking) {
    try {
      await updateDoc(doc(db, 'bookings', b.id), {
        status: 'Cancelled',
        specialRequests: `${b.specialRequests || ''} [Cancelled by customer]`.trim().slice(0, 600),
        updatedAt: serverTimestamp(),
      });
      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'Cancelled' } : x)));
      showToast('Booking cancellation saved.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${b.id}`);
    }
  }

  async function submitPaymentRef(orderId: string) {
    const refVal = (refDraft[orderId] || '').trim();
    if (!refVal) return;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        paymentReference: refVal.slice(0, 100),
        paymentStatus: 'Awaiting Verification',
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, paymentReference: refVal, paymentStatus: 'Awaiting Verification' }
            : o
        )
      );
      showToast('Payment reference submitted for verification.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  }

  if (!authReady) {
    return (
      <div className="pt-32 pb-20 text-center text-sm text-[#55616D]">Loading account...</div>
    );
  }

  if (!user) {
    return (
      <div className="pt-16">
        <section className="py-24 bg-[#F5F2EC] min-h-[75vh] flex items-center">
          <div className="max-w-md mx-auto w-full bg-white border border-[#DDD5C7] p-8 sm:p-10 text-center">
            <UserIcon className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold text-[#0A0D10]">My Account</h1>
            <p className="mt-2 text-sm text-[#55616D] leading-relaxed mb-7">
              Sign in securely with Google to view your adventure bookings, track online shop
              orders, manage event registrations, and update your profile. We never ask for your
              Gmail password.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInGoogle()}
              className="w-full py-3.5 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {profile?.photoUrl || user.photoURL ? (
              <img
                src={profile?.photoUrl || user.photoURL || ''}
                alt={profile?.displayName || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-14 h-14 object-cover rounded-full border border-white/20"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#0E5A7A] flex items-center justify-center font-display text-xl font-bold">
                {(profile?.displayName || 'U')[0]}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold">
                {profile?.displayName || user.displayName || 'Member'}
              </h1>
              <p className="text-xs text-[#B0B8C1]">{user.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0E5A7A] text-white text-xs font-semibold hover:bg-[#167DA3]"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Dashboard</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => void logOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/25 text-white text-xs font-semibold hover:border-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      <section className="py-12 bg-white min-h-[60vh]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap gap-2 border-b border-[#E9E3D7] pb-4 mb-8">
            {[
              { id: 'bookings', label: `Bookings (${bookings.length})` },
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'events', label: `Event Registrations (${registrations.length})` },
              { id: 'profile', label: 'Profile Settings' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-[#0A0D10] text-white'
                    : 'bg-[#F5F2EC] text-[#39424B] hover:bg-[#E9E3D7]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[#55616D]">Loading your records...</p>
          ) : tab === 'bookings' ? (
            bookings.length === 0 ? (
              <div className="py-12 text-center bg-[#F5F2EC] border border-[#DDD5C7] p-8">
                <p className="text-sm text-[#55616D] mb-4">You have no adventure bookings yet.</p>
                <Link
                  to="/book"
                  className="inline-block px-5 py-2.5 bg-[#0A0D10] text-white text-xs font-semibold"
                >
                  Book an Adventure
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-6 border border-[#DDD5C7] bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono tabular-nums text-[#55616D]">
                        {b.referenceCode} · Status:{' '}
                        <strong className="text-[#0E5A7A]">{b.status}</strong>
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#0A0D10] mt-1">
                        {b.activityTitle}
                      </h3>
                      <p className="text-xs text-[#39424B] mt-1">
                        {b.date} · {b.timeSlot} · {b.participants} rider(s) · {b.packageTier}
                      </p>
                      <p className="text-xs text-[#55616D] mt-0.5">{b.locationName}</p>
                      {b.adminNotes && (
                        <p className="text-xs text-[#0E5A7A] mt-2">Team note: {b.adminNotes}</p>
                      )}
                    </div>
                    <div className="flex flex-col md:items-end gap-2">
                      {b.status !== 'Completed' && b.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => void cancelBooking(b)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Cancel Reservation
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'orders' ? (
            orders.length === 0 ? (
              <div className="py-12 text-center bg-[#F5F2EC] border border-[#DDD5C7] p-8">
                <p className="text-sm text-[#55616D] mb-4">You have no shop orders yet.</p>
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 bg-[#0A0D10] text-white text-xs font-semibold"
                >
                  Browse Shop
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <div key={o.id} className="p-6 border border-[#DDD5C7] bg-white space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs font-mono tabular-nums text-[#55616D]">
                        {o.orderNumber} · Order:{' '}
                        <strong className="text-[#0A0D10]">{o.orderStatus}</strong> · Payment:{' '}
                        <strong className="text-[#0E5A7A]">{o.paymentStatus}</strong>
                      </p>
                    </div>
                    <p className="text-sm text-[#14191F]">{o.itemsSummary}</p>
                    <p className="text-xs text-[#55616D]">
                      {o.paymentMethod} · Deliver to: {o.shippingAddress}
                    </p>
                    {o.paymentReference && (
                      <p className="text-xs font-mono text-[#0E5A7A]">
                        Submitted Reference: {o.paymentReference}
                      </p>
                    )}
                    {o.orderStatus === 'Pending' && o.paymentMethod !== 'Cash on Delivery' && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <input
                          type="text"
                          placeholder="Add or update payment reference..."
                          value={refDraft[o.id] || ''}
                          onChange={(e) =>
                            setRefDraft((prev) => ({ ...prev, [o.id]: e.target.value }))
                          }
                          className="flex-1 px-3 py-2 border border-[#DDD5C7] text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => void submitPaymentRef(o.id)}
                          className="px-4 py-2 bg-[#0A0D10] text-white text-xs font-semibold"
                        >
                          Submit Reference
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : tab === 'events' ? (
            registrations.length === 0 ? (
              <div className="py-12 text-center bg-[#F5F2EC] border border-[#DDD5C7] p-8">
                <p className="text-sm text-[#55616D] mb-4">No event registrations yet.</p>
                <Link
                  to="/events"
                  className="inline-block px-5 py-2.5 bg-[#0A0D10] text-white text-xs font-semibold"
                >
                  Explore Events
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {registrations.map((r) => (
                  <div
                    key={r.id}
                    className="p-5 border border-[#DDD5C7] bg-white flex items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0A0D10]">
                        {r.eventTitle}
                      </h3>
                      <p className="text-xs text-[#55616D] mt-0.5">
                        {r.participantName} · Division: {r.division}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#0E5A7A]">{r.status}</span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form onSubmit={saveProfile} className="max-w-lg space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Default Shipping Address</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Profile Picture URL</label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-xs font-semibold"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
