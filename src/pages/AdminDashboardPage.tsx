import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Database, MessageCircle, Plus, RefreshCw, Shield, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, isAdminEmail } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { usePageMeta } from '../lib/format';
import { IMAGES } from '../data/seedCatalog';
import {
  ActivityCategory,
  Booking,
  BookingStatus,
  DifficultyLevel,
  EventCategory,
  EventRegistration,
  GalleryCategory,
  Inquiry,
  LocationCategory,
  Order,
  OrderStatus,
  PaymentStatus,
  Review,
  SiteSettings,
  UserProfile,
} from '../types/domain';

type AdminTab =
  | 'overview'
  | 'users'
  | 'bookings'
  | 'orders'
  | 'products'
  | 'activities'
  | 'events'
  | 'locations'
  | 'gallery'
  | 'reviews'
  | 'inquiries'
  | 'settings';

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    activities,
    products,
    events,
    locations,
    gallery,
    settings,
    catalogSynced,
    refreshCatalog,
    seedCatalogToFirestore,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);

  // Forms (excluding bookings & shop products)
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [actForm, setActForm] = useState({
    title: '',
    category: 'boardriding' as ActivityCategory,
    difficulty: 'All Levels' as DifficultyLevel,
    duration: '2 hours',
    locationName: 'Argao, Cebu',
    pricePhp: 850,
    availability: 'Daily · By Request',
    shortDescription: '',
    description: '',
    imageUrl: IMAGES.heroSkim,
  });
  const [evtForm, setEvtForm] = useState({
    title: '',
    category: 'Skimboarding' as EventCategory,
    date: '2027-05-10',
    venue: 'Argao, Cebu',
    registrationFeePhp: 500,
    description: '',
    imageUrl: IMAGES.heroSkim,
  });
  const [locForm, setLocForm] = useState({
    name: '',
    category: 'Tourism' as LocationCategory,
    lat: 9.8808,
    lng: 123.6078,
    description: '',
    safetyWarning: '',
  });
  const [galForm, setGalForm] = useState({
    title: '',
    category: 'Skimboarding' as GalleryCategory,
    mediaType: 'image' as 'image' | 'video',
    url: IMAGES.heroSkim,
    caption: '',
  });

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [uSnap, bSnap, oSnap, rSnap, iSnap, revSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(200))),
        getDocs(query(collection(db, 'bookings'), limit(100))),
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'eventRegistrations'), limit(100))),
        getDocs(query(collection(db, 'inquiries'), limit(100))),
        getDocs(query(collection(db, 'reviews'), limit(100))),
      ]);
      setUsersList(uSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) })));
      setBookings(bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })));
      setOrders(oSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
      setRegistrations(
        rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRegistration, 'id'>) }))
      );
      setInquiries(iSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) })));
      setReviews(revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'adminCollections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminRecords();
    }
  }, [authReady, isAdmin]);

  usePageMeta(
    isAdmin ? 'Admin Dashboard' : 'Page Not Found',
    isAdmin ? 'Protected operations and content dashboard.' : 'The requested page could not be found.'
  );

  if (!authReady) {
    return null;
  }

  if (!user || !isAdmin) {
    return (
      <div className="pt-16 min-h-[75vh] bg-[#F5F2EC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#DDD5C7] p-8 text-center">
          <p className="text-xs font-mono uppercase tracking-widest text-[#7A848E]">404</p>
          <h1 className="font-display text-2xl font-bold text-[#0A0D10] mt-2">
            Page Not Found
          </h1>
          <p className="text-sm text-[#55616D] mt-2 mb-6 leading-relaxed">
            The page you are looking for does not exist or is unavailable.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center w-full py-3 bg-[#0A0D10] text-white text-sm font-semibold hover:bg-[#0E5A7A] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
  const newInquiries = inquiries.filter((i) => i.status === 'New').length;

  const summaryChart = [
    { metric: 'Users', count: usersList.length },
    { metric: 'Bookings', count: bookings.length },
    { metric: 'Orders', count: orders.length },
    { metric: 'Event Regs', count: registrations.length },
    { metric: 'Inquiries', count: inquiries.length },
    { metric: 'Reviews', count: reviews.length },
  ];

  const bookingChart = (
    ['Pending', 'Confirmed', 'Paid', 'Completed', 'Cancelled'] as BookingStatus[]
  ).map((s) => ({
    status: s,
    count: bookings.filter((b) => b.status === s).length,
  }));

  async function updateBookingStatus(id: string, status: BookingStatus) {
    try {
      await updateDoc(doc(db, 'bookings', id), { status, updatedAt: serverTimestamp() });
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      showToast(`Booking marked ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
    }
  }

  async function updateOrder(id: string, orderStatus: OrderStatus, paymentStatus: PaymentStatus) {
    try {
      await updateDoc(doc(db, 'orders', id), {
        orderStatus,
        paymentStatus,
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, orderStatus, paymentStatus } : o))
      );
      showToast('Order status updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
    }
  }

  async function updateEventRegStatus(id: string, status: 'Pending' | 'Confirmed' | 'Cancelled') {
    try {
      await updateDoc(doc(db, 'eventRegistrations', id), { status });
      setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast(`Registration marked ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `eventRegistrations/${id}`);
    }
  }

  async function updateInquiryStatus(id: string, status: 'New' | 'Reviewed' | 'Resolved') {
    try {
      await updateDoc(doc(db, 'inquiries', id), { status });
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      showToast(`Inquiry marked ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
    }
  }

  async function deleteRecord(colName: string, id: string) {
    try {
      await deleteDoc(doc(db, colName, id));
      if (colName === 'users') setUsersList((prev) => prev.filter((u) => u.uid !== id));
      if (colName === 'eventRegistrations')
        setRegistrations((prev) => prev.filter((r) => r.id !== id));
      if (colName === 'inquiries') setInquiries((prev) => prev.filter((i) => i.id !== id));
      if (colName === 'reviews') setReviews((prev) => prev.filter((r) => r.id !== id));
      if (['activities', 'events', 'locations', 'gallery'].includes(colName)) {
        await refreshCatalog();
      }
      showToast('Item removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
    }
  }

  async function createActivity(e: FormEvent) {
    e.preventDefault();
    const slug = actForm.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    try {
      await addDoc(collection(db, 'activities'), {
        slug: slug || `activity-${Date.now()}`,
        title: actForm.title.trim(),
        category: actForm.category,
        difficulty: actForm.difficulty,
        duration: actForm.duration.trim(),
        locationName: actForm.locationName.trim(),
        pricePhp: Number(actForm.pricePhp),
        availability: actForm.availability.trim(),
        shortDescription: actForm.shortDescription.trim(),
        description: actForm.description.trim() || actForm.shortDescription.trim(),
        imageUrl: actForm.imageUrl.trim() || IMAGES.heroSkim,
        featured: true,
        active: true,
        updatedAt: serverTimestamp(),
      });
      setActForm({ ...actForm, title: '', shortDescription: '', description: '' });
      await refreshCatalog();
      showToast('Sport/adventure added.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'activities');
    }
  }

  async function createEvent(e: FormEvent) {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'events'), {
        ...evtForm,
        registrationFeePhp: Number(evtForm.registrationFeePhp),
        status: 'Open for Registration',
        updatedAt: serverTimestamp(),
      });
      setEvtForm({ ...evtForm, title: '', description: '' });
      await refreshCatalog();
      showToast('Event added.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'events');
    }
  }

  async function createLocation(e: FormEvent) {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'locations'), {
        ...locForm,
        lat: Number(locForm.lat),
        lng: Number(locForm.lng),
        verified: true,
        updatedAt: serverTimestamp(),
      });
      setLocForm({ ...locForm, name: '', description: '', safetyWarning: '' });
      await refreshCatalog();
      showToast('Location pin added.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'locations');
    }
  }

  async function createGalleryItem(e: FormEvent) {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'gallery'), {
        ...galForm,
        createdAt: serverTimestamp(),
      });
      setGalForm({ ...galForm, title: '', caption: '' });
      await refreshCatalog();
      showToast('Media added to gallery.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
    }
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), {
        ...settingsForm,
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
      showToast('Website settings saved.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
    }
  }

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-1 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin Account · {user.email}</span>
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">
              SABAI Administrator Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/messenger"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#0A0D10] hover:bg-[#F5F2EC] text-xs font-semibold whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Messenger Inbox</span>
            </Link>
            <button
              type="button"
              onClick={() => void loadAdminRecords()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/25 hover:border-white text-white text-xs font-semibold whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            {!catalogSynced && (
              <button
                type="button"
                onClick={() => void seedCatalogToFirestore()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E5A7A] hover:bg-[#167DA3] text-white text-xs font-semibold whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span>Save Starter Catalog</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="py-10 bg-[#F5F2EC] min-h-[70vh]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap gap-1.5 mb-8 pb-4 border-b border-[#DDD5C7]">
            {(
              [
                ['overview', 'Totals & Reports'],
                ['users', `Registered (${usersList.length})`],
                ['bookings', `Bookings (${bookings.length})`],
                ['orders', `Orders (${orders.length})`],
                ['products', `Shop (${products.length})`],
                ['activities', `Sports & Adventures (${activities.length})`],
                ['events', `Events (${events.length})`],
                ['locations', `Locations (${locations.length})`],
                ['gallery', `Gallery (${gallery.length})`],
                ['reviews', `Reviews (${reviews.length})`],
                ['inquiries', `Inquiries (${inquiries.length})`],
                ['settings', 'Site Settings'],
              ] as Array<[AdminTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-[#0A0D10] text-white'
                    : 'bg-white text-[#39424B] border border-[#DDD5C7] hover:border-[#0A0D10]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[#55616D]">Loading live records...</p>
          ) : tab === 'overview' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Total Registered Users</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0E5A7A] mt-1">
                    {usersList.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Total Bookings</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {bookings.length}
                  </p>
                  <p className="text-xs text-[#55616D] mt-1 font-mono tabular-nums">
                    {pendingBookings} pending approval
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Total Shop Orders</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {orders.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Event Registrations</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {registrations.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Total Inquiries</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {inquiries.length}
                  </p>
                  <p className="text-xs text-[#55616D] mt-1 font-mono tabular-nums">
                    {newInquiries} new
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Customer Reviews</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {reviews.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Sports & Adventures</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {activities.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <p className="text-xs text-[#55616D]">Locations & Gallery</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0A0D10] mt-1">
                    {locations.length + gallery.length}
                  </p>
                  <p className="text-xs text-[#55616D] mt-1 font-mono tabular-nums">
                    {locations.length} pins · {gallery.length} media
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <h2 className="font-display text-lg font-bold text-[#0A0D10] mb-5">
                    Platform Activity Totals
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summaryChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                        <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0A0D10" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6">
                  <h2 className="font-display text-lg font-bold text-[#0A0D10] mb-5">
                    Bookings by Status
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={bookingChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9E3D7" />
                        <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0E5A7A" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-3">
              {usersList.length === 0 ? (
                <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                  No registered user profiles yet.
                </p>
              ) : (
                usersList.map((u) => {
                  const isPrimaryAdmin = isAdminEmail(u.email);
                  return (
                    <div
                      key={u.uid}
                      className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0A0D10]">
                          {u.displayName}{' '}
                          <span className="text-xs font-normal text-[#0E5A7A]">· {u.role}</span>
                        </p>
                        <p className="text-xs text-[#55616D]">
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </p>
                      </div>
                      {!isPrimaryAdmin && (
                        <button
                          type="button"
                          onClick={() => void deleteRecord('users', u.uid)}
                          className="p-2 text-[#7A848E] hover:text-red-700"
                          aria-label={`Remove user ${u.displayName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === 'bookings' ? (
            <div className="space-y-4">
              <p className="text-xs text-[#55616D] bg-white border border-[#DDD5C7] px-4 py-3">
                Bookings are protected from adding or deleting in this dashboard. You can view
                details and approve or update booking statuses.
              </p>
              {bookings.length === 0 ? (
                <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                  No reservations submitted yet.
                </p>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white border border-[#DDD5C7] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono tabular-nums text-[#55616D]">
                        {b.referenceCode} · {b.date} · {b.timeSlot}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0A0D10] mt-0.5">
                        {b.activityTitle} — {b.contactName} ({b.participants} rider)
                      </h3>
                      <p className="text-xs text-[#55616D]">
                        {b.contactEmail} · {b.contactPhone}
                      </p>
                    </div>
                    <select
                      value={b.status}
                      onChange={(e) =>
                        void updateBookingStatus(b.id, e.target.value as BookingStatus)
                      }
                      className="px-3 py-2 border border-[#DDD5C7] text-xs font-semibold bg-white"
                    >
                      {(['Pending', 'Confirmed', 'Paid', 'Completed', 'Cancelled'] as BookingStatus[]).map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-4">
              <p className="text-xs text-[#55616D] bg-white border border-[#DDD5C7] px-4 py-3">
                Shop orders are protected from adding or deleting in this dashboard. You can view
                totals and update payment/order fulfillment statuses.
              </p>
              {orders.length === 0 ? (
                <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                  No shop orders placed yet.
                </p>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.id}
                    className="bg-white border border-[#DDD5C7] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono tabular-nums text-[#55616D]">
                        {o.orderNumber} · {o.paymentMethod}
                        {o.paymentReference ? ` · Ref: ${o.paymentReference}` : ''}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0A0D10] mt-0.5">
                        {o.contactName}
                      </h3>
                      <p className="text-xs text-[#55616D] mt-0.5">{o.itemsSummary}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={o.paymentStatus}
                        onChange={(e) =>
                          void updateOrder(o.id, o.orderStatus, e.target.value as PaymentStatus)
                        }
                        className="px-3 py-2 border border-[#DDD5C7] text-xs font-semibold bg-white"
                      >
                        {(['Awaiting Verification', 'Verified', 'Unpaid', 'Refunded'] as PaymentStatus[]).map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                      <select
                        value={o.orderStatus}
                        onChange={(e) =>
                          void updateOrder(o.id, e.target.value as OrderStatus, o.paymentStatus)
                        }
                        className="px-3 py-2 border border-[#DDD5C7] text-xs font-semibold bg-white"
                      >
                        {(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'products' ? (
            <div className="space-y-4">
              <p className="text-xs text-[#55616D] bg-white border border-[#DDD5C7] px-4 py-3">
                Shop catalog is view-only here — adding and removing products are disabled.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {products.map((p) => (
                  <div key={p.id} className="bg-white border border-[#DDD5C7] p-4">
                    <p className="text-sm font-bold text-[#0A0D10]">{p.name}</p>
                    <p className="text-xs text-[#55616D] font-mono tabular-nums mt-0.5">
                      {p.category} · Stock: {p.stock}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'activities' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={createActivity}
                className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4 self-start"
              >
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Sport or Adventure
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Title (e.g. Caving, Skateboarding)"
                  value={actForm.title}
                  onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <select
                  value={actForm.category}
                  onChange={(e) =>
                    setActForm({ ...actForm, category: e.target.value as ActivityCategory })
                  }
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                >
                  <option value="boardriding">Boardriding</option>
                  <option value="adventure">Adventure</option>
                </select>
                <input
                  type="text"
                  placeholder="Location"
                  value={actForm.locationName}
                  onChange={(e) => setActForm({ ...actForm, locationName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Short description"
                  value={actForm.shortDescription}
                  onChange={(e) => setActForm({ ...actForm, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                >
                  Save Activity
                </button>
              </form>
              <div className="lg:col-span-7 space-y-3">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0A0D10]">{a.title}</p>
                      <p className="text-xs text-[#55616D] font-mono tabular-nums">
                        {a.category} · {a.duration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('activities', a.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700"
                      aria-label={`Remove ${a.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'events' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={createEvent}
                  className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4 self-start"
                >
                  <h2 className="font-display text-lg font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Event
                  </h2>
                  <input
                    type="text"
                    required
                    placeholder="Event Title"
                    value={evtForm.title}
                    onChange={(e) => setEvtForm({ ...evtForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <input
                    type="date"
                    required
                    value={evtForm.date}
                    onChange={(e) => setEvtForm({ ...evtForm, date: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm font-mono"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Venue"
                    value={evtForm.venue}
                    onChange={(e) => setEvtForm({ ...evtForm, venue: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Description"
                    value={evtForm.description}
                    onChange={(e) => setEvtForm({ ...evtForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                  >
                    Save Event
                  </button>
                </form>
                <div className="lg:col-span-7 space-y-3">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold">{ev.title}</p>
                        <p className="text-xs text-[#55616D] font-mono tabular-nums">
                          {ev.date} · {ev.venue}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteRecord('events', ev.id)}
                        className="p-2 text-[#7A848E] hover:text-red-700"
                        aria-label={`Remove ${ev.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0A0D10]">
                  Event Registrations ({registrations.length})
                </h2>
                {registrations.length === 0 ? (
                  <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-5">
                    No event registrations recorded.
                  </p>
                ) : (
                  registrations.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white border border-[#DDD5C7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0A0D10]">
                          {r.participantName} — {r.eventTitle}
                        </p>
                        <p className="text-xs text-[#55616D]">
                          {r.division} · {r.email} · {r.phone}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={r.status}
                          onChange={(e) =>
                            void updateEventRegStatus(
                              r.id,
                              e.target.value as 'Pending' | 'Confirmed' | 'Cancelled'
                            )
                          }
                          className="px-3 py-1.5 border border-[#DDD5C7] text-xs bg-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void deleteRecord('eventRegistrations', r.id)}
                          className="p-2 text-[#7A848E] hover:text-red-700"
                          aria-label={`Remove registration for ${r.participantName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : tab === 'locations' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={createLocation}
                className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4 self-start"
              >
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Historical Site
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Historical Landmark Name"
                  value={locForm.name}
                  onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="any"
                    required
                    value={locForm.lat}
                    onChange={(e) => setLocForm({ ...locForm, lat: Number(e.target.value) })}
                    className="px-3 py-2 border border-[#DDD5C7] text-sm font-mono"
                  />
                  <input
                    type="number"
                    step="any"
                    required
                    value={locForm.lng}
                    onChange={(e) => setLocForm({ ...locForm, lng: Number(e.target.value) })}
                    className="px-3 py-2 border border-[#DDD5C7] text-sm font-mono"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Historical Description"
                  value={locForm.description}
                  onChange={(e) => setLocForm({ ...locForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <input
                  type="text"
                  placeholder="Visitor Note (optional)"
                  value={locForm.safetyWarning}
                  onChange={(e) => setLocForm({ ...locForm, safetyWarning: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                >
                  Add Historical Site
                </button>
              </form>
              <div className="lg:col-span-7 space-y-3">
                {locations.map((l) => (
                  <div
                    key={l.id}
                    className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold">{l.name}</p>
                      <p className="text-xs text-[#55616D] font-mono tabular-nums">
                        {l.category} · {l.lat.toFixed(4)}, {l.lng.toFixed(4)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('locations', l.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700"
                      aria-label={`Remove ${l.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'gallery' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={createGalleryItem}
                className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4 self-start"
              >
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Gallery Media
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Title"
                  value={galForm.title}
                  onChange={(e) => setGalForm({ ...galForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                <select
                  value={galForm.category}
                  onChange={(e) =>
                    setGalForm({ ...galForm, category: e.target.value as GalleryCategory })
                  }
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                >
                  {[
                    'Skimboarding',
                    'Longboarding',
                    'Surfskating',
                    'Adventures',
                    'Beaches',
                    'Mountains',
                    'Events',
                    'Community',
                    'Behind the Scenes',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Media URL"
                  value={galForm.url}
                  onChange={(e) => setGalForm({ ...galForm, url: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                >
                  Add to Gallery
                </button>
              </form>
              <div className="lg:col-span-7 space-y-3">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold">{g.title}</p>
                      <p className="text-xs text-[#55616D]">{g.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('gallery', g.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700"
                      aria-label={`Remove ${g.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'reviews' ? (
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                  No customer reviews yet.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white border border-[#DDD5C7] p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono tabular-nums text-[#0E5A7A]">
                        {rev.rating}/5 · {rev.authorName}
                      </p>
                      <p className="text-sm text-[#39424B] mt-1">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('reviews', rev.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700 shrink-0"
                      aria-label={`Remove review by ${rev.authorName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'inquiries' ? (
            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                  No contact inquiries yet.
                </p>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-white border border-[#DDD5C7] p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-[#0E5A7A] font-medium">
                        {inq.type} · {inq.status}
                      </p>
                      <h3 className="font-display text-base font-bold mt-0.5">{inq.subject}</h3>
                      <p className="text-xs text-[#55616D] mt-0.5">
                        {inq.name} · {inq.email}
                      </p>
                      <p className="text-sm text-[#39424B] mt-2">{inq.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          void updateInquiryStatus(
                            inq.id,
                            e.target.value as 'New' | 'Reviewed' | 'Resolved'
                          )
                        }
                        className="px-3 py-1.5 border border-[#DDD5C7] text-xs bg-white"
                      >
                        <option value="New">New</option>
                        <option value="Reviewed">Reviewed</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void deleteRecord('inquiries', inq.id)}
                        className="p-2 text-[#7A848E] hover:text-red-700"
                        aria-label={`Remove inquiry ${inq.subject}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <form
              onSubmit={saveSettings}
              className="bg-white border border-[#DDD5C7] p-7 max-w-3xl space-y-5"
            >
              <h2 className="font-display text-xl font-bold">Website, Payment & Social Settings</h2>
              {(
                [
                  ['businessName', 'Business Name'],
                  ['tagline', 'Homepage Subtitle'],
                  ['contactPhone', 'Contact Phone'],
                  ['contactEmail', 'Business Email'],
                  ['officeAddress', 'Basecamp Address'],
                  ['facebookUrl', 'Official Facebook Page URL'],
                  ['messengerUrl', 'Messenger Link URL'],
                  ['gcashDetails', 'GCash Payment Instructions'],
                  ['mayaDetails', 'Maya Payment Instructions'],
                  ['bankDetails', 'Bank Transfer Instructions'],
                  ['announcement', 'Homepage Announcement Bar'],
                ] as Array<[keyof SiteSettings, string]>
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1">{label}</label>
                  <input
                    type="text"
                    value={settingsForm[key]}
                    onChange={(e) => setSettingsForm({ ...settingsForm, [key]: e.target.value })}
                    className="w-full px-3.5 py-2 border border-[#DDD5C7] text-sm"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold mb-1">Company Background</label>
                <textarea
                  rows={3}
                  value={settingsForm.aboutBackground}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, aboutBackground: e.target.value })
                  }
                  className="w-full px-3.5 py-2 border border-[#DDD5C7] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Mission</label>
                  <textarea
                    rows={3}
                    value={settingsForm.mission}
                    onChange={(e) => setSettingsForm({ ...settingsForm, mission: e.target.value })}
                    className="w-full px-3.5 py-2 border border-[#DDD5C7] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Vision</label>
                  <textarea
                    rows={3}
                    value={settingsForm.vision}
                    onChange={(e) => setSettingsForm({ ...settingsForm, vision: e.target.value })}
                    className="w-full px-3.5 py-2 border border-[#DDD5C7] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-7 py-3 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-sm font-semibold"
              >
                Save Settings
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
