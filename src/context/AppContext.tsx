import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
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
import { auth, db, isAdminEmail } from '../lib/firebase';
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

export type AuthMode = 'signin' | 'signup' | 'reset';

interface AppContextValue {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  authReady: boolean;
  emailVerified: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authModalOpen: boolean;
  authModalMode: AuthMode;
  openAuthModal: (mode?: AuthMode) => void;
  closeAuthModal: () => void;
  signInWithIdentifier: (identifier: string, password: string) => Promise<void>;
  signUpWithEmail: (
    displayName: string,
    username: string,
    email: string,
    password: string
  ) => Promise<void>;
  sendPasswordReset: (emailOrUsername: string) => Promise<string>;
  resendVerificationEmail: () => Promise<void>;
  reloadCurrentUser: () => Promise<boolean>;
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
  const [authReady, setAuthReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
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
    const emailMatchesAdmin = Boolean(fbUser.emailVerified && isAdminEmail(fbUser.email));
    setIsAdmin(emailMatchesAdmin);

    if (!fbUser.emailVerified) {
      if (auth.currentUser?.uid !== expectedUid) return;
      setProfile({
        uid: fbUser.uid,
        displayName: fbUser.displayName || 'Guest Rider',
        email: fbUser.email || '',
        photoUrl: fbUser.photoURL || '',
        role: 'customer',
      });
      return;
    }

    const userRef = doc(db, 'users', expectedUid);
    try {
      const snap = await getDoc(userRef);
      if (auth.currentUser?.uid !== expectedUid) return;
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
      } else {
        const initial: UserProfile = {
          uid: expectedUid,
          displayName: (fbUser.displayName || 'SABAI Member').trim().slice(0, 120) || 'SABAI Member',
          email: (fbUser.email || '').trim().slice(0, 160),
          phone: '',
          photoUrl: fbUser.photoURL || '',
          address: '',
          role: emailMatchesAdmin ? 'admin' : 'customer',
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
      setEmailVerified(Boolean(fbUser?.emailVerified));
      setProfile((prev) => (prev && prev.uid === fbUser?.uid ? prev : null));
      if (fbUser) {
        setIsAdmin(Boolean(fbUser.emailVerified && isAdminEmail(fbUser.email)));
        try {
          await loadUserProfile(fbUser);
        } catch {
          if (auth.currentUser?.uid === fbUser.uid) {
            setProfile({
              uid: fbUser.uid,
              displayName: fbUser.displayName || 'Member',
              email: fbUser.email || '',
              photoUrl: fbUser.photoURL || '',
              role: fbUser.emailVerified && isAdminEmail(fbUser.email) ? 'admin' : 'customer',
            });
          }
        }
      } else {
        setProfile(null);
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

      let anyLive = false;
      if (!actSnap.empty) {
        setActivities(actSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Activity, 'id'>) })));
        anyLive = true;
      }
      if (!prodSnap.empty) {
        setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
        anyLive = true;
      }
      if (!evtSnap.empty) {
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
        setSettings({ ...DEFAULT_SITE_SETTINGS, ...(setSnap.data() as Partial<SiteSettings>) });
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
        return 'Incorrect Gmail/username or password. Please check your details and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this Gmail already exists. Try signing in instead.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid Gmail or email address.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console under Authentication > Sign-in method.';
      default:
        return 'Could not complete authentication. Please check your connection and try again.';
    }
  };

  const getActionCodeSettings = () => {
    const base = import.meta.env.BASE_URL || '/';
    return {
      url: `${window.location.origin}${base}auth-action`,
      handleCodeInApp: false,
    };
  };

  const normalizeUsername = (raw: string): string =>
    raw.trim().toLowerCase().replace(/^@/, '');

  const resolveEmailFromIdentifier = async (identifier: string): Promise<string> => {
    const cleaned = identifier.trim();
    if (!cleaned) {
      throw new Error('Please enter your Gmail or username.');
    }
    if (cleaned.includes('@')) {
      return cleaned.toLowerCase();
    }
    const uname = normalizeUsername(cleaned);
    if (!/^[a-z0-9_.]{3,30}$/.test(uname)) {
      throw new Error('Enter a valid Gmail address or username (3–30 letters, numbers, _ or .).');
    }
    const snap = await getDoc(doc(db, 'usernames', uname));
    if (!snap.exists()) {
      throw new Error('Username not found. Please check the spelling or sign in with your Gmail.');
    }
    const data = snap.data() as { email?: string };
    if (!data?.email) {
      throw new Error('Could not resolve that username. Please sign in with your Gmail.');
    }
    return data.email.trim().toLowerCase();
  };

  const signInWithIdentifier = useCallback(
    async (identifier: string, password: string) => {
      setSigningIn(true);
      try {
        const email = await resolveEmailFromIdentifier(identifier);
        await signInWithEmailAndPassword(auth, email, password);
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

  const signUpWithEmail = useCallback(
    async (displayName: string, rawUsername: string, email: string, password: string) => {
      setSigningIn(true);
      try {
        const cleanName = displayName.trim().slice(0, 120) || 'SABAI Member';
        const cleanEmail = email.trim().toLowerCase();
        const uname = normalizeUsername(rawUsername);

        if (uname) {
          if (!/^[a-z0-9_.]{3,30}$/.test(uname)) {
            throw new Error('Username must be 3–30 characters using letters, numbers, _ or . only.');
          }
          const existingUname = await getDoc(doc(db, 'usernames', uname));
          if (existingUname.exists()) {
            throw new Error('That username is already taken. Please choose another one.');
          }
        }

        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });

        if (uname) {
          try {
            await setDoc(doc(db, 'usernames', uname), {
              uid: cred.user.uid,
              email: cleanEmail,
              createdAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking: user can still sign in with Gmail
          }
        }

        try {
          await sendEmailVerification(cred.user, getActionCodeSettings());
        } catch (verifyErr) {
          if (shouldFallbackActionSettings(verifyErr)) {
            try {
              await sendEmailVerification(cred.user);
            } catch {
              // Non-blocking: user can resend from verification banner
            }
          }
        }

        setAuthModalOpen(false);
        showToast('Account created! Check your Gmail to verify your account.');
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

  const sendPasswordReset = useCallback(async (emailOrUsername: string): Promise<string> => {
    setSigningIn(true);
    try {
      const targetEmail = await resolveEmailFromIdentifier(emailOrUsername);
      try {
        await sendPasswordResetEmail(auth, targetEmail, getActionCodeSettings());
      } catch (resetErr) {
        if (shouldFallbackActionSettings(resetErr)) {
          await sendPasswordResetEmail(auth, targetEmail);
        } else {
          throw resetErr;
        }
      }
      return targetEmail;
    } catch (err) {
      if (err instanceof Error && !('code' in (err as object))) {
        throw err;
      }
      throw new Error(mapAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const shouldFallbackActionSettings = (err: unknown): boolean => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    return code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri';
  };

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      try {
        await sendEmailVerification(auth.currentUser, getActionCodeSettings());
      } catch (verifyErr) {
        if (shouldFallbackActionSettings(verifyErr)) {
          await sendEmailVerification(auth.currentUser);
        } else {
          throw verifyErr;
        }
      }
      showToast('Verification email sent. Please check your inbox and spam folder.');
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, [showToast]);

  const reloadCurrentUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    const verified = Boolean(refreshed.emailVerified);
    setUser(refreshed);
    setEmailVerified(verified);
    if (verified) {
      await loadUserProfile(refreshed);
      showToast('Email verified! You now have full access.');
    } else {
      showToast('Your email is not verified yet. Please click the link in your inbox.');
    }
    return verified;
  }, [loadUserProfile, showToast]);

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
        authReady,
        emailVerified,
        isAdmin,
        signingIn,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        signInWithIdentifier,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        reloadCurrentUser,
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
