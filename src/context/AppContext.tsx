import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  extractUsernameFromEmail,
  isDeveloperUsername,
  isValidUsername,
  normalizeUsername,
  usernameToAuthEmail,
} from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import {
  Activity,
  CartItem,
  EventItem,
  GalleryMedia,
  LocationPin,
  Product,
  SiteSettings,
  UserProfile,
} from '../types/domain';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_ACTIVITIES,
  SEED_EVENTS,
  SEED_GALLERY,
  SEED_LOCATIONS,
  SEED_PRODUCTS,
} from '../data/seedCatalog';

const CART_KEY = 'sabai_cart_v1';

export type AuthMode = 'signin' | 'signup';

interface AppContextValue {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  username: string;
  authReady: boolean;
  isDeveloper: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authModalOpen: boolean;
  authModalMode: AuthMode;
  openAuthModal: (mode?: AuthMode) => void;
  closeAuthModal: () => void;
  signInWithUsername: (username: string, password: string) => Promise<void>;
  signUpWithUsername: (displayName: string, username: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;

  activities: Activity[];
  products: Product[];
  events: EventItem[];
  locations: LocationPin[];
  gallery: GalleryMedia[];
  settings: SiteSettings;
  catalogSynced: boolean;
  refreshCatalog: () => Promise<void>;
  seedCatalogToFirestore: () => Promise<void>;

  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (productId: string, size: string, color: string, delta: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signin');

  const [activities, setActivities] = useState<Activity[]>(SEED_ACTIVITIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [events, setEvents] = useState<EventItem[]>(SEED_EVENTS);
  const [locations, setLocations] = useState<LocationPin[]>(SEED_LOCATIONS);
  const [gallery, setGallery] = useState<GalleryMedia[]>(SEED_GALLERY);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [catalogSynced, setCatalogSynced] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  const loadUserProfile = useCallback(async (fbUser: FirebaseUser) => {
    const expectedUid = fbUser.uid;
    const uname = extractUsernameFromEmail(fbUser.email);
    const devFlag = isDeveloperUsername(uname);

    let adminFlag = devFlag;
    if (!adminFlag && uname && isValidUsername(uname)) {
      try {
        const adminSnap = await getDoc(doc(db, 'adminUsernames', uname));
        if (auth.currentUser?.uid !== expectedUid) return;
        adminFlag = adminSnap.exists();
      } catch {
        adminFlag = false;
      }
    }

    if (auth.currentUser?.uid !== expectedUid) return;
    setUsername(uname);
    setIsDeveloper(devFlag);
    setIsAdmin(adminFlag);

    const userRef = doc(db, 'users', expectedUid);
    try {
      const snap = await getDoc(userRef);
      if (auth.currentUser?.uid !== expectedUid) return;
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile({
          ...data,
          username: data.username || uname || undefined,
        });
      } else {
        const initial: UserProfile = {
          uid: expectedUid,
          ...(uname ? { username: uname } : {}),
          displayName:
            (fbUser.displayName || uname || 'SABAI Member').trim().slice(0, 120) || 'SABAI Member',
          email: (fbUser.email || '').trim().slice(0, 160),
          phone: '',
          photoUrl: fbUser.photoURL || '',
          address: '',
          role: adminFlag ? 'admin' : 'customer',
        };
        await setDoc(userRef, {
          ...initial,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (auth.currentUser?.uid !== expectedUid) return;
        setProfile(initial);
      }
    } catch (error) {
      if (auth.currentUser?.uid !== expectedUid) return;
      handleFirestoreError(error, OperationType.GET, `users/${expectedUid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setProfile((prev) => (prev && prev.uid === fbUser?.uid ? prev : null));
      if (fbUser) {
        const uname = extractUsernameFromEmail(fbUser.email);
        const devFlag = isDeveloperUsername(uname);
        setUsername(uname);
        setIsDeveloper(devFlag);
        setIsAdmin(devFlag);
        try {
          await loadUserProfile(fbUser);
        } catch {
          if (auth.currentUser?.uid === fbUser.uid) {
            setProfile({
              uid: fbUser.uid,
              ...(uname ? { username: uname } : {}),
              displayName: fbUser.displayName || uname || 'Member',
              email: fbUser.email || '',
              photoUrl: fbUser.photoURL || '',
              role: devFlag ? 'admin' : 'customer',
            });
          }
        }
      } else {
        setProfile(null);
        setUsername('');
        setIsDeveloper(false);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserProfile]);

  const refreshCatalog = useCallback(async () => {
    try {
      const [actSnap, prodSnap, evtSnap, locSnap, galSnap, setSnap] = await Promise.all([
        getDocs(query(collection(db, 'activities'), limit(50))),
        getDocs(query(collection(db, 'products'), limit(50))),
        getDocs(query(collection(db, 'events'), limit(30))),
        getDocs(query(collection(db, 'locations'), limit(30))),
        getDocs(query(collection(db, 'gallery'), limit(50))),
        getDoc(doc(db, 'siteSettings', 'main')),
      ]);

      const liveSettings: SiteSettings = setSnap.exists()
        ? { ...DEFAULT_SITE_SETTINGS, ...(setSnap.data() as Partial<SiteSettings>) }
        : DEFAULT_SITE_SETTINGS;

      let anyLive = false;
      if (!actSnap.empty) {
        setActivities(actSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Activity, 'id'>) })));
        anyLive = true;
      }
      if (!prodSnap.empty || liveSettings.productsInitialized) {
        setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
        anyLive = true;
      }
      if (!evtSnap.empty || liveSettings.eventsInitialized) {
        setEvents(evtSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) })));
        anyLive = true;
      }
      if (!locSnap.empty) {
        setLocations(locSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LocationPin, 'id'>) })));
        anyLive = true;
      }
      if (!galSnap.empty) {
        setGallery(galSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryMedia, 'id'>) })));
        anyLive = true;
      }
      if (setSnap.exists()) {
        setSettings(liveSettings);
        anyLive = true;
      }
      setCatalogSynced(anyLive);
    } catch {
      // Fall back cleanly to Argao default catalog while offline or uninitialized
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const seedCatalogToFirestore = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const act of SEED_ACTIVITIES) {
        const { id, ...rest } = act;
        batch.set(doc(db, 'activities', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const prod of SEED_PRODUCTS) {
        const { id, ...rest } = prod;
        batch.set(doc(db, 'products', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const evt of SEED_EVENTS) {
        const { id, ...rest } = evt;
        batch.set(doc(db, 'events', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const loc of SEED_LOCATIONS) {
        const { id, ...rest } = loc;
        batch.set(doc(db, 'locations', id), { ...rest, updatedAt: serverTimestamp() });
      }
      for (const media of SEED_GALLERY) {
        const { id, ...rest } = media;
        batch.set(doc(db, 'gallery', id), { ...rest, createdAt: serverTimestamp() });
      }
      batch.set(doc(db, 'siteSettings', 'main'), {
        ...DEFAULT_SITE_SETTINGS,
        productsInitialized: true,
        eventsInitialized: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await refreshCatalog();
      showToast('Starter catalog saved to your database.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedCatalog');
    }
  }, [isAdmin, refreshCatalog, showToast]);

  const openAuthModal = useCallback((mode: AuthMode = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const mapAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect username or password.';
      case 'auth/email-already-in-use':
        return 'That username is already taken.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid username (3–30 letters, numbers, _ or .).';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
        return 'Username/password sign-in is not enabled yet. Enable Email/Password in Firebase Console under Authentication > Sign-in method.';
      default:
        return 'Could not complete authentication. Please check your connection and try again.';
    }
  };

  const signInWithUsername = useCallback(
    async (rawUsername: string, password: string) => {
      setSigningIn(true);
      try {
        const uname = normalizeUsername(rawUsername);
        if (!isValidUsername(uname)) {
          throw new Error('Username must be 3–30 characters using letters, numbers, _ or . only.');
        }
        const internalEmail = usernameToAuthEmail(uname);
        await signInWithEmailAndPassword(auth, internalEmail, password);
        setAuthModalOpen(false);
        showToast('Signed in successfully.');
      } catch (err) {
        if (err instanceof Error && !('code' in (err as object))) {
          throw err;
        }
        throw new Error(mapAuthError(err));
      } finally {
        setSigningIn(false);
      }
    },
    [showToast]
  );

  const signUpWithUsername = useCallback(
    async (displayName: string, rawUsername: string, password: string) => {
      setSigningIn(true);
      try {
        const cleanName = displayName.trim().slice(0, 120) || 'SABAI Member';
        const uname = normalizeUsername(rawUsername);
        if (!isValidUsername(uname)) {
          throw new Error('Username must be 3–30 characters using letters, numbers, _ or . only.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }
        const internalEmail = usernameToAuthEmail(uname);
        const cred = await createUserWithEmailAndPassword(auth, internalEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        setAuthModalOpen(false);
        showToast(`Account @${uname} created!`);
      } catch (err) {
        if (err instanceof Error && !('code' in (err as object))) {
          throw err;
        }
        throw new Error(mapAuthError(err));
      } finally {
        setSigningIn(false);
      }
    },
    [showToast]
  );

  const logOut = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.');
  }, [showToast]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserProfile(auth.currentUser);
    }
  }, [loadUserProfile]);

  const addToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) =>
            item.productId === incoming.productId &&
            item.size === incoming.size &&
            item.color === incoming.color
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + incoming.quantity };
          return next;
        }
        return [...prev, incoming];
      });
      showToast(`Added ${incoming.name} to cart.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, size: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size && item.color === color) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.pricePhp * item.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        username,
        authReady,
        isDeveloper,
        isAdmin,
        signingIn,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        signInWithUsername,
        signUpWithUsername,
        logOut,
        refreshProfile,
        activities,
        products,
        events,
        locations,
        gallery,
        settings,
        catalogSynced,
        refreshCatalog,
        seedCatalogToFirestore,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
