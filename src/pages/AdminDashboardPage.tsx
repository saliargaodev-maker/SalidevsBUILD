import { useEffect, useState, FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  writeBatch,
} from 'firebase/firestore';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Database, ExternalLink, Facebook, KeyRound, MessageCircle, Plus, RefreshCw, Shield, Trash2, UserPlus } from 'lucide-react';
import { ImageUploadField, ItemPhotoButton } from '../components/admin/ImageUploadField';
import { SmartImage } from '../components/ui/SmartImage';
import { useApp } from '../context/AppContext';
import {
  db,
  DEVELOPER_USERNAME,
  extractUsernameFromEmail,
  isDeveloperUsername,
  isValidUsername,
  normalizeUsername,
} from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { usePageMeta } from '../lib/format';
import { IMAGES } from '../data/seedCatalog';
import {
  Activity,
  ActivityCategory,
  AdminUsernameRecord,
  Booking,
  BookingStatus,
  DifficultyLevel,
  EventCategory,
  EventItem,
  EventRegistration,
  GalleryCategory,
  GalleryMedia,
  Inquiry,
  LocationCategory,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
  Review,
  SiteSettings,
  UserProfile,
} from '../types/domain';

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Skimboards',
  'Longboards',
  'Surfskates',
  'Wheels & Bearings',
  'Protective Gear',
  'Apparel',
  'Accessories',
];

const EVENT_CATEGORIES: EventCategory[] = [
  'Skimboarding',
  'Downhill Longboarding',
  'Surfskating',
  'Festival',
  'Clinic',
  'Environmental',
  'Community',
];

const EVENT_STATUSES: Array<EventItem['status']> = [
  'Upcoming',
  'Open for Registration',
  'Completed',
];

function toSafeSlug(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`.slice(0, 80);
}

type AdminTab =
  | 'overview'
  | 'admins'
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
    username,
    authReady,
    isDeveloper,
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

  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') as AdminTab | null;
  const validTabs: AdminTab[] = [
    'overview',
    'admins',
    'users',
    'bookings',
    'orders',
    'products',
    'activities',
    'events',
    'locations',
    'gallery',
    'reviews',
    'inquiries',
    'settings',
  ];
  const [tab, setTab] = useState<AdminTab>(
    initialTab && validTabs.includes(initialTab) ? initialTab : 'overview'
  );
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [adminList, setAdminList] = useState<AdminUsernameRecord[]>([]);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [adminActionBusy, setAdminActionBusy] = useState(false);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);

  // Forms (bookings stay protected)
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [prodForm, setProdForm] = useState({
    name: '',
    category: 'Skimboards' as ProductCategory,
    stock: 1,
    description: '',
    imageUrl: IMAGES.productSkim,
  });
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
    status: 'Upcoming' as EventItem['status'],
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

      if (isDeveloper) {
        try {
          const aSnap = await getDocs(query(collection(db, 'adminUsernames'), limit(100)));
          setAdminList(
            aSnap.docs.map((d) => ({
              username: d.id,
              ...(d.data() as Omit<AdminUsernameRecord, 'username'>),
            }))
          );
        } catch {
          setAdminList([]);
        }
      } else {
        setAdminList([]);
      }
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
  }, [authReady, isAdmin, isDeveloper]);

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
      if (colName === 'products' || colName === 'events') {
        const initialized = await ensureCollectionInitialized(colName, id);
        if (!initialized) {
          const flagKey = colName === 'products' ? 'productsInitialized' : 'eventsInitialized';
          if (!settings[flagKey]) {
            const checkSnap = await getDocs(query(collection(db, colName), limit(2)));
            if (checkSnap.size <= 1) {
              await setDoc(
                doc(db, 'siteSettings', 'main'),
                buildSettingsPayload({ ...settings, [flagKey]: true })
              );
            }
          }
          await deleteDoc(doc(db, colName, id));
        }
        await refreshCatalog();
        showToast(colName === 'products' ? 'Shop item removed.' : 'Event removed.');
        return;
      }

      await deleteDoc(doc(db, colName, id));
      if (colName === 'users') setUsersList((prev) => prev.filter((u) => u.uid !== id));
      if (colName === 'eventRegistrations')
        setRegistrations((prev) => prev.filter((r) => r.id !== id));
      if (colName === 'inquiries') setInquiries((prev) => prev.filter((i) => i.id !== id));
      if (colName === 'reviews') setReviews((prev) => prev.filter((r) => r.id !== id));
      if (['activities', 'locations', 'gallery'].includes(colName)) {
        await refreshCatalog();
      }
      showToast('Item removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
    }
  }

  async function handleAddAdmin(e: FormEvent) {
    e.preventDefault();
    if (!isDeveloper) return;
    setAdminActionError(null);
    const uname = normalizeUsername(newAdminUsername);
    if (!isValidUsername(uname)) {
      setAdminActionError('Enter a valid username (3–30 letters, numbers, _ or .).');
      return;
    }
    if (isDeveloperUsername(uname)) {
      setAdminActionError(`@${DEVELOPER_USERNAME} already has permanent Developer access.`);
      return;
    }
    setAdminActionBusy(true);
    try {
      await setDoc(doc(db, 'adminUsernames', uname), {
        username: uname,
        addedBy: username || DEVELOPER_USERNAME,
        createdAt: serverTimestamp(),
      });
      const matchedUser = usersList.find(
        (u) => normalizeUsername(u.username || extractUsernameFromEmail(u.email)) === uname
      );
      if (matchedUser) {
        try {
          await updateDoc(doc(db, 'users', matchedUser.uid), {
            role: 'admin',
            updatedAt: serverTimestamp(),
          });
          setUsersList((prev) =>
            prev.map((u) => (u.uid === matchedUser.uid ? { ...u, role: 'admin' } : u))
          );
        } catch {
          // Non-blocking: adminUsernames record is authoritative in Firestore rules
        }
      }
      setAdminList((prev) => {
        const filtered = prev.filter((a) => a.username !== uname);
        return [...filtered, { username: uname, addedBy: username || DEVELOPER_USERNAME }].sort(
          (a, b) => a.username.localeCompare(b.username)
        );
      });
      setNewAdminUsername('');
      showToast(`@${uname} added as Admin.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `adminUsernames/${uname}`);
      setAdminActionError('Could not add admin username. Please try again.');
    } finally {
      setAdminActionBusy(false);
    }
  }

  async function handleRemoveAdmin(uname: string) {
    if (!isDeveloper || isDeveloperUsername(uname)) return;
    setAdminActionBusy(true);
    setAdminActionError(null);
    try {
      await deleteDoc(doc(db, 'adminUsernames', uname));
      const matchedUser = usersList.find(
        (u) => normalizeUsername(u.username || extractUsernameFromEmail(u.email)) === uname
      );
      if (matchedUser) {
        try {
          await updateDoc(doc(db, 'users', matchedUser.uid), {
            role: 'customer',
            updatedAt: serverTimestamp(),
          });
          setUsersList((prev) =>
            prev.map((u) => (u.uid === matchedUser.uid ? { ...u, role: 'customer' } : u))
          );
        } catch {
          // Non-blocking
        }
      }
      setAdminList((prev) => prev.filter((a) => a.username !== uname));
      showToast(`Removed admin access for @${uname}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `adminUsernames/${uname}`);
      setAdminActionError('Could not remove admin username. Please try again.');
    } finally {
      setAdminActionBusy(false);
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

  function buildProductPayload(p: Omit<Product, 'id'>, imageUrlOverride?: string) {
    return {
      slug: toSafeSlug(p.slug || p.name, 'item'),
      name: p.name.trim().slice(0, 120),
      category: p.category,
      description: (p.description.trim() || p.name.trim()).slice(0, 2000),
      pricePhp: Math.min(500000, Math.max(0, Number(p.pricePhp) || 0)),
      stock: Math.min(100000, Math.max(0, Math.round(Number(p.stock) || 0))),
      ...(p.sizes && p.sizes.length > 0 ? { sizes: p.sizes.slice(0, 10) } : {}),
      ...(p.colors && p.colors.length > 0 ? { colors: p.colors.slice(0, 10) } : {}),
      imageUrl: (imageUrlOverride || p.imageUrl || IMAGES.productSkim).trim().slice(0, 500),
      ...(typeof p.featured === 'boolean' ? { featured: p.featured } : {}),
      active: Boolean(p.active),
      updatedAt: serverTimestamp(),
    };
  }

  function buildEventPayload(ev: Omit<EventItem, 'id'>, imageUrlOverride?: string) {
    return {
      title: ev.title.trim().slice(0, 140),
      category: ev.category,
      date: ev.date.trim().slice(0, 32),
      venue: ev.venue.trim().slice(0, 140),
      description: (ev.description.trim() || ev.title.trim()).slice(0, 2000),
      registrationFeePhp: Math.min(100000, Math.max(0, Number(ev.registrationFeePhp) || 0)),
      ...(ev.registrationDetails?.trim()
        ? { registrationDetails: ev.registrationDetails.trim().slice(0, 600) }
        : {}),
      ...(ev.resultsNotes?.trim() ? { resultsNotes: ev.resultsNotes.trim().slice(0, 800) } : {}),
      imageUrl: (imageUrlOverride || ev.imageUrl || IMAGES.heroSkim).trim().slice(0, 500),
      status: ev.status,
      updatedAt: serverTimestamp(),
    };
  }

  async function ensureCollectionInitialized(
    colName: 'products' | 'events',
    excludeId?: string
  ): Promise<boolean> {
    const flagKey = colName === 'products' ? 'productsInitialized' : 'eventsInitialized';
    if (settings[flagKey]) return false;
    const snap = await getDocs(query(collection(db, colName), limit(1)));
    if (!snap.empty) return false;

    const batch = writeBatch(db);
    if (colName === 'products') {
      for (const item of products) {
        if (excludeId && item.id === excludeId) continue;
        const { id, ...rest } = item;
        batch.set(doc(db, 'products', id), buildProductPayload(rest));
      }
    } else {
      for (const item of events) {
        if (excludeId && item.id === excludeId) continue;
        const { id, ...rest } = item;
        batch.set(doc(db, 'events', id), buildEventPayload(rest));
      }
    }
    batch.set(
      doc(db, 'siteSettings', 'main'),
      buildSettingsPayload({ ...settings, [flagKey]: true })
    );
    await batch.commit();
    return true;
  }

  async function createProduct(e: FormEvent) {
    e.preventDefault();
    const cleanName = prodForm.name.trim();
    if (cleanName.length < 2) {
      showToast('Enter a product name (at least 2 characters).');
      return;
    }
    const cleanDescription = prodForm.description.trim() || cleanName;
    if (cleanDescription.length < 2) {
      showToast('Enter a short description.');
      return;
    }
    try {
      await ensureCollectionInitialized('products');
      await addDoc(
        collection(db, 'products'),
        buildProductPayload({
          slug: toSafeSlug(cleanName, 'item'),
          name: cleanName,
          category: prodForm.category,
          description: cleanDescription,
          pricePhp: 0,
          stock: Math.min(100000, Math.max(0, Math.round(Number(prodForm.stock) || 0))),
          imageUrl: prodForm.imageUrl.trim() || IMAGES.productSkim,
          featured: false,
          active: true,
        })
      );
      setProdForm({
        name: '',
        category: prodForm.category,
        stock: 1,
        description: '',
        imageUrl: IMAGES.productSkim,
      });
      await refreshCatalog();
      showToast('Shop item added.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  }

  async function createEvent(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = evtForm.title.trim();
    const cleanVenue = evtForm.venue.trim();
    const cleanDesc = evtForm.description.trim();
    if (cleanTitle.length < 2 || cleanVenue.length < 2 || cleanDesc.length < 2) {
      showToast('Title, venue, and description must each be at least 2 characters.');
      return;
    }
    try {
      await ensureCollectionInitialized('events');
      await addDoc(
        collection(db, 'events'),
        buildEventPayload({
          title: cleanTitle,
          category: evtForm.category,
          date: evtForm.date,
          venue: cleanVenue,
          description: cleanDesc,
          registrationFeePhp: 0,
          imageUrl: evtForm.imageUrl.trim() || IMAGES.heroSkim,
          status: evtForm.status,
        })
      );
      setEvtForm({
        ...evtForm,
        title: '',
        description: '',
      });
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
        title: galForm.title.trim().slice(0, 120),
        category: galForm.category,
        mediaType: galForm.mediaType,
        url: (galForm.url.trim() || IMAGES.heroSkim).slice(0, 500),
        ...(galForm.caption.trim() ? { caption: galForm.caption.trim().slice(0, 400) } : {}),
        createdAt: serverTimestamp(),
      });
      setGalForm({ ...galForm, title: '', caption: '' });
      await refreshCatalog();
      showToast('Media added to gallery.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
    }
  }

  async function saveProductImage(p: Product, imageUrl: string) {
    try {
      await ensureCollectionInitialized('products');
      const { id, ...rest } = p;
      await setDoc(doc(db, 'products', id), buildProductPayload(rest, imageUrl));
      await refreshCatalog();
      showToast(`Photo updated for ${p.name}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `products/${p.id}`);
    }
  }

  async function saveActivityImage(a: Activity, imageUrl: string) {
    try {
      await setDoc(doc(db, 'activities', a.id), {
        slug: a.slug,
        title: a.title.slice(0, 120),
        category: a.category,
        shortDescription: a.shortDescription.slice(0, 240),
        description: a.description.slice(0, 2500),
        difficulty: a.difficulty,
        duration: a.duration.slice(0, 60),
        locationName: a.locationName.slice(0, 120),
        pricePhp: Number(a.pricePhp) || 0,
        availability: a.availability.slice(0, 120),
        imageUrl: imageUrl.slice(0, 500),
        ...(a.highlights ? { highlights: a.highlights.slice(0, 10) } : {}),
        ...(a.safetyNotes ? { safetyNotes: a.safetyNotes.slice(0, 600) } : {}),
        ...(typeof a.featured === 'boolean' ? { featured: a.featured } : {}),
        active: Boolean(a.active),
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
      showToast(`Photo updated for ${a.title}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `activities/${a.id}`);
    }
  }

  async function saveEventImage(ev: EventItem, imageUrl: string) {
    try {
      await ensureCollectionInitialized('events');
      const { id, ...rest } = ev;
      await setDoc(doc(db, 'events', id), buildEventPayload(rest, imageUrl));
      await refreshCatalog();
      showToast(`Photo updated for ${ev.title}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `events/${ev.id}`);
    }
  }

  async function saveGalleryImage(g: GalleryMedia, url: string) {
    try {
      await setDoc(doc(db, 'gallery', g.id), {
        title: g.title.slice(0, 120),
        category: g.category,
        mediaType: 'image',
        url: url.slice(0, 500),
        ...(g.caption ? { caption: g.caption.slice(0, 400) } : {}),
        createdAt: serverTimestamp(),
      });
      await refreshCatalog();
      showToast(`Photo updated for ${g.title}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `gallery/${g.id}`);
    }
  }

  function buildSettingsPayload(source: SiteSettings) {
    return {
      businessName: source.businessName.slice(0, 140),
      tagline: (source.tagline || '').slice(0, 200),
      aboutBackground: (source.aboutBackground || '').slice(0, 2000),
      mission: (source.mission || '').slice(0, 1000),
      vision: (source.vision || '').slice(0, 1000),
      contactPhone: source.contactPhone.slice(0, 80),
      contactEmail: source.contactEmail.slice(0, 160),
      officeAddress: source.officeAddress.slice(0, 240),
      facebookUrl: (source.facebookUrl || '').slice(0, 300),
      messengerUrl: (source.messengerUrl || '').slice(0, 300),
      gcashDetails: (source.gcashDetails || '').slice(0, 240),
      mayaDetails: (source.mayaDetails || '').slice(0, 240),
      bankDetails: (source.bankDetails || '').slice(0, 300),
      announcement: (source.announcement || '').slice(0, 240),
      heroImageUrl: (source.heroImageUrl || IMAGES.heroSkim).slice(0, 500),
      ...(typeof source.productsInitialized === 'boolean'
        ? { productsInitialized: source.productsInitialized }
        : {}),
      ...(typeof source.eventsInitialized === 'boolean'
        ? { eventsInitialized: source.eventsInitialized }
        : {}),
      updatedAt: serverTimestamp(),
    };
  }

  async function saveHeroImage(url: string) {
    const next = { ...settingsForm, heroImageUrl: url };
    setSettingsForm(next);
    if (!url.trim()) return;
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), buildSettingsPayload(next));
      await refreshCatalog();
      showToast('Home picture updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
    }
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), buildSettingsPayload(settingsForm));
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
              <span>
                {isDeveloper
                  ? `Developer Account · @${username || DEVELOPER_USERNAME}`
                  : `Admin Account · @${username || 'admin'}`}
              </span>
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">
              {isDeveloper ? 'SABAI Developer & Admin Dashboard' : 'SABAI Administrator Dashboard'}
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
                ...(isDeveloper
                  ? ([['admins', `Admins (${adminList.length + 1})`]] as Array<[AdminTab, string]>)
                  : []),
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
          ) : tab === 'admins' && isDeveloper ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-5">
                <form
                  onSubmit={handleAddAdmin}
                  className="bg-white border border-[#DDD5C7] p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-[#0A0D10] flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-[#0E5A7A]" aria-hidden="true" />
                    <span>Add Admin by Username</span>
                  </h2>
                  <p className="text-xs text-[#55616D] leading-relaxed">
                    Grant Administrator access to any username. If they have not created their
                    account yet, they will automatically become an Admin once they sign up with that
                    exact username.
                  </p>
                  {adminActionError && (
                    <div
                      role="alert"
                      className="px-3 py-2 bg-red-50 border border-red-200 text-xs text-red-900"
                    >
                      {adminActionError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#14191F] mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={30}
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
                      placeholder="e.g. kenneth_admin"
                      className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={adminActionBusy}
                    className="w-full py-2.5 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    {adminActionBusy ? 'Saving...' : 'Grant Admin Access'}
                  </button>
                </form>

                <div className="bg-white border border-[#DDD5C7] p-6 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#0A0D10] flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#0E5A7A]" aria-hidden="true" />
                    <span>Password Reset Requests</span>
                  </h3>
                  <p className="text-xs text-[#55616D] leading-relaxed">
                    For security, passwords are encrypted and cannot be viewed or retrieved in
                    readable form. When a user messages the official Facebook Page for a new
                    password, verify their identity and update or remove their account in{' '}
                    <strong>Firebase Console → Authentication → Users</strong> so they can set a new
                    password.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={settings.messengerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Messenger Inbox</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DDD5C7] hover:border-[#0A0D10] text-[#0A0D10] text-xs font-semibold"
                    >
                      <Facebook className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Facebook Page</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="bg-[#0A0D10] text-white border border-[#0A0D10] p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold flex items-center gap-2">
                      <span>@{DEVELOPER_USERNAME}</span>
                      <span className="text-[11px] font-medium text-[#8ECAE0]">
                        · Developer (Protected)
                      </span>
                    </p>
                    <p className="text-xs text-[#CBD2D9] mt-0.5">
                      Can add or remove administrators and manage the entire platform.
                    </p>
                  </div>
                  <Shield className="w-4 h-4 text-[#8ECAE0] shrink-0" aria-hidden="true" />
                </div>

                {adminList.length === 0 ? (
                  <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                    No additional admins added yet. Use the form on the left to add an admin
                    username.
                  </p>
                ) : (
                  adminList.map((adm) => (
                    <div
                      key={adm.username}
                      className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0A0D10]">
                          @{adm.username}{' '}
                          <span className="text-xs font-normal text-[#0E5A7A]">· admin</span>
                        </p>
                        <p className="text-xs text-[#55616D]">Added by @{adm.addedBy}</p>
                      </div>
                      <button
                        type="button"
                        disabled={adminActionBusy}
                        onClick={() => void handleRemoveAdmin(adm.username)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-4">
              <div className="bg-white border border-[#DDD5C7] px-4 py-3 text-xs text-[#55616D] flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#0E5A7A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  User passwords are never stored in readable form and cannot be viewed here. When a
                  member messages the official Facebook Page requesting a new password, reset or
                  delete their account in <strong>Firebase Console → Authentication → Users</strong>.
                </span>
              </div>
              <div className="space-y-3">
                {usersList.length === 0 ? (
                  <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                    No registered user profiles yet.
                  </p>
                ) : (
                  usersList.map((u) => {
                    const displayHandle = u.username || extractUsernameFromEmail(u.email) || '';
                    const isDevRow = isDeveloperUsername(displayHandle);
                    return (
                      <div
                        key={u.uid}
                        className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#0A0D10]">
                            {u.displayName}{' '}
                            <span className="text-xs font-normal text-[#0E5A7A]">
                              · {isDevRow ? 'developer' : u.role}
                            </span>
                          </p>
                          <p className="text-xs text-[#55616D]">
                            {displayHandle ? `@${displayHandle}` : u.email}
                            {u.phone ? ` · ${u.phone}` : ''}
                          </p>
                        </div>
                        {!isDevRow && (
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
            <div className="space-y-6">
              <p className="text-xs text-[#55616D] bg-white border border-[#DDD5C7] px-4 py-3">
                Online ordering and checkout stay paused for customers. Admins can add, remove, and
                upload pictures for shop items below.
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={createProduct}
                  className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4 self-start"
                >
                  <h2 className="font-display text-lg font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Shop Item
                  </h2>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="Item Name (e.g. Carbon Skimboard 51)"
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={prodForm.category}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, category: e.target.value as ProductCategory })
                      }
                      aria-label="Product category"
                      className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                    >
                      {PRODUCT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      required
                      aria-label="Stock quantity"
                      placeholder="Stock"
                      value={prodForm.stock}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, stock: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3 py-2 border border-[#DDD5C7] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    minLength={2}
                    maxLength={2000}
                    placeholder="Description"
                    value={prodForm.description}
                    onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <ImageUploadField
                    folder="products"
                    label="Product Picture"
                    value={prodForm.imageUrl}
                    previewAlt={prodForm.name || 'Product preview'}
                    onChange={(url) => setProdForm({ ...prodForm, imageUrl: url })}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                  >
                    Save Shop Item
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {products.length === 0 ? (
                    <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                      No shop items yet. Use the form on the left to add one.
                    </p>
                  ) : (
                    products.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-20 h-16 shrink-0 border border-[#DDD5C7] bg-[#F5F2EC] overflow-hidden">
                            <SmartImage
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0A0D10] truncate">{p.name}</p>
                            <p className="text-xs text-[#55616D] font-mono tabular-nums mt-0.5 mb-1.5">
                              {p.category} · Stock: {p.stock}
                            </p>
                            <ItemPhotoButton
                              folder="products"
                              label="Upload Picture"
                              onUploaded={(url) => saveProductImage(p, url)}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteRecord('products', p.id)}
                          className="p-2 text-[#7A848E] hover:text-red-700 shrink-0"
                          aria-label={`Remove ${p.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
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
                <ImageUploadField
                  folder="activities"
                  label="Adventure Picture"
                  value={actForm.imageUrl}
                  previewAlt={actForm.title || 'Adventure preview'}
                  onChange={(url) => setActForm({ ...actForm, imageUrl: url })}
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
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-16 h-12 shrink-0 border border-[#DDD5C7] bg-[#F5F2EC] overflow-hidden">
                        <SmartImage
                          src={a.imageUrl}
                          alt={a.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0A0D10] truncate">{a.title}</p>
                        <p className="text-xs text-[#55616D] font-mono tabular-nums mb-1.5">
                          {a.category} · {a.duration}
                        </p>
                        <ItemPhotoButton
                          folder="activities"
                          onUploaded={(url) => saveActivityImage(a, url)}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('activities', a.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700 shrink-0"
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
                    minLength={2}
                    maxLength={140}
                    placeholder="Event Title"
                    value={evtForm.title}
                    onChange={(e) => setEvtForm({ ...evtForm, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={evtForm.category}
                      onChange={(e) =>
                        setEvtForm({ ...evtForm, category: e.target.value as EventCategory })
                      }
                      aria-label="Event category"
                      className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                    >
                      {EVENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={evtForm.status}
                      onChange={(e) =>
                        setEvtForm({ ...evtForm, status: e.target.value as EventItem['status'] })
                      }
                      aria-label="Event status"
                      className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                    >
                      {EVENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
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
                    minLength={2}
                    maxLength={140}
                    placeholder="Venue"
                    value={evtForm.venue}
                    onChange={(e) => setEvtForm({ ...evtForm, venue: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    minLength={2}
                    maxLength={2000}
                    placeholder="Description"
                    value={evtForm.description}
                    onChange={(e) => setEvtForm({ ...evtForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                  />
                  <ImageUploadField
                    folder="events"
                    label="Event Picture"
                    value={evtForm.imageUrl}
                    previewAlt={evtForm.title || 'Event preview'}
                    onChange={(url) => setEvtForm({ ...evtForm, imageUrl: url })}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0A0D10] text-white text-xs font-semibold hover:bg-[#0E5A7A]"
                  >
                    Save Event
                  </button>
                </form>
                <div className="lg:col-span-7 space-y-3">
                  {events.length === 0 ? (
                    <p className="text-sm text-[#55616D] bg-white border border-[#DDD5C7] p-6">
                      No events yet. Use the form on the left to add one.
                    </p>
                  ) : (
                    events.map((ev) => (
                      <div
                        key={ev.id}
                        className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-16 h-12 shrink-0 border border-[#DDD5C7] bg-[#F5F2EC] overflow-hidden">
                            <SmartImage
                              src={ev.imageUrl}
                              alt={ev.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{ev.title}</p>
                            <p className="text-xs text-[#55616D] font-mono tabular-nums mb-1.5">
                              {ev.category} · {ev.date} · {ev.venue}
                            </p>
                            <ItemPhotoButton
                              folder="events"
                              onUploaded={(url) => saveEventImage(ev, url)}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteRecord('events', ev.id)}
                          className="p-2 text-[#7A848E] hover:text-red-700 shrink-0"
                          aria-label={`Remove ${ev.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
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
                <div className="grid grid-cols-2 gap-3">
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
                  <select
                    value={galForm.mediaType}
                    onChange={(e) =>
                      setGalForm({
                        ...galForm,
                        mediaType: e.target.value as 'image' | 'video',
                      })
                    }
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-sm bg-white"
                  >
                    <option value="image">Photo</option>
                    <option value="video">Video URL</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Caption (optional)"
                  value={galForm.caption}
                  onChange={(e) => setGalForm({ ...galForm, caption: e.target.value })}
                  className="w-full px-3 py-2 border border-[#DDD5C7] text-sm"
                />
                {galForm.mediaType === 'image' ? (
                  <ImageUploadField
                    folder="gallery"
                    label="Gallery Photo"
                    value={galForm.url}
                    previewAlt={galForm.title || 'Gallery preview'}
                    onChange={(url) => setGalForm({ ...galForm, url })}
                  />
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="Direct Video URL (https://...)"
                    value={galForm.url}
                    onChange={(e) => setGalForm({ ...galForm, url: e.target.value })}
                    className="w-full px-3 py-2 border border-[#DDD5C7] text-xs"
                  />
                )}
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
                    className="bg-white border border-[#DDD5C7] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-16 h-12 shrink-0 border border-[#DDD5C7] bg-[#F5F2EC] overflow-hidden flex items-center justify-center">
                        {g.mediaType === 'video' ? (
                          <span className="text-[10px] font-mono text-[#55616D]">VIDEO</span>
                        ) : (
                          <SmartImage
                            src={g.url}
                            alt={g.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{g.title}</p>
                        <p className="text-xs text-[#55616D] mb-1.5">{g.category}</p>
                        {g.mediaType === 'image' && (
                          <ItemPhotoButton
                            folder="gallery"
                            onUploaded={(url) => saveGalleryImage(g, url)}
                          />
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteRecord('gallery', g.id)}
                      className="p-2 text-[#7A848E] hover:text-red-700 shrink-0"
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
              <div className="p-4 bg-[#F5F2EC] border border-[#DDD5C7] space-y-2">
                <ImageUploadField
                  folder="home"
                  label="Home Page Main Picture (Hero Banner)"
                  value={settingsForm.heroImageUrl || IMAGES.heroSkim}
                  previewAlt="Home hero preview"
                  onChange={(url) => setSettingsForm((prev) => ({ ...prev, heroImageUrl: url }))}
                  onUploadComplete={(url) => saveHeroImage(url)}
                />
                <p className="text-[11px] text-[#55616D]">
                  Uploads save immediately to the Home page banner. You can also paste a direct
                  image URL and click Save Settings.
                </p>
              </div>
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
                ] as Array<[Exclude<keyof SiteSettings, 'productsInitialized' | 'eventsInitialized'>, string]>
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1">{label}</label>
                  <input
                    type="text"
                    value={settingsForm[key] || ''}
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
