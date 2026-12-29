export type BookingStatus = 'Pending' | 'Confirmed' | 'Paid' | 'Completed' | 'Cancelled';
export type PackageTier =
  | 'Standard Session'
  | 'With Equipment Rental'
  | 'Private Coaching'
  | 'Group Adventure Pack';

export type PaymentMethod = 'GCash' | 'Maya' | 'Bank Transfer' | 'Cash on Delivery';
export type PaymentStatus = 'Awaiting Verification' | 'Verified' | 'Unpaid' | 'Refunded';
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export type ActivityCategory = 'boardriding' | 'adventure';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';

export type ProductCategory =
  | 'Skimboards'
  | 'Longboards'
  | 'Surfskates'
  | 'Wheels & Bearings'
  | 'Protective Gear'
  | 'Apparel'
  | 'Accessories';

export type EventCategory =
  | 'Skimboarding'
  | 'Downhill Longboarding'
  | 'Surfskating'
  | 'Festival'
  | 'Clinic'
  | 'Environmental'
  | 'Community';

export type LocationCategory =
  | 'Skimboarding'
  | 'Longboarding'
  | 'Surfskating'
  | 'Meeting Point'
  | 'Tourism';

export type GalleryCategory =
  | 'Skimboarding'
  | 'Longboarding'
  | 'Surfskating'
  | 'Adventures'
  | 'Beaches'
  | 'Mountains'
  | 'Events'
  | 'Community'
  | 'Behind the Scenes';

export interface UserProfile {
  uid: string;
  username?: string;
  displayName: string;
  email: string;
  phone?: string;
  photoUrl?: string;
  address?: string;
  role: 'customer' | 'admin';
}

export interface AdminUsernameRecord {
  username: string;
  addedBy: string;
  createdAt?: unknown;
}

export interface Activity {
  id: string;
  slug: string;
  title: string;
  category: ActivityCategory;
  shortDescription: string;
  description: string;
  difficulty: DifficultyLevel;
  duration: string;
  locationName: string;
  pricePhp: number;
  availability: string;
  imageUrl: string;
  highlights?: string[];
  safetyNotes?: string;
  featured?: boolean;
  active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  pricePhp: number;
  stock: number;
  sizes?: string[];
  colors?: string[];
  imageUrl: string;
  featured?: boolean;
  active: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  pricePhp: number;
  quantity: number;
  size: string;
  color: string;
  imageUrl: string;
}

export interface Booking {
  id: string;
  referenceCode: string;
  userId: string;
  activityId: string;
  activityTitle: string;
  locationName: string;
  date: string;
  timeSlot: string;
  participants: number;
  packageTier: PackageTier;
  totalPhp: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  specialRequests?: string;
  status: BookingStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  itemsSummary: string;
  itemCount: number;
  subtotalPhp: number;
  shippingPhp: number;
  totalPhp: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  shippingAddress: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  venue: string;
  description: string;
  registrationFeePhp: number;
  registrationDetails?: string;
  resultsNotes?: string;
  imageUrl: string;
  status: 'Upcoming' | 'Open for Registration' | 'Completed';
}

export interface EventRegistration {
  id: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  participantName: string;
  email: string;
  phone: string;
  division: string;
  notes?: string;
  status: 'Pending' | 'Confirmed' | 'Cancelled';
  createdAt?: unknown;
}

export interface LocationPin {
  id: string;
  name: string;
  category: LocationCategory;
  description: string;
  lat: number;
  lng: number;
  safetyWarning?: string;
  verified: boolean;
}

export interface GalleryMedia {
  id: string;
  title: string;
  category: GalleryCategory;
  mediaType: 'image' | 'video';
  url: string;
  caption?: string;
  createdAt?: unknown;
}

export interface Inquiry {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  type: 'General Contact' | 'Adventure Inquiry' | 'Group Booking' | 'Partnership';
  subject: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  createdAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface SiteSettings {
  businessName: string;
  tagline: string;
  aboutBackground: string;
  mission: string;
  vision: string;
  contactPhone: string;
  contactEmail: string;
  officeAddress: string;
  facebookUrl: string;
  messengerUrl: string;
  gcashDetails: string;
  mayaDetails: string;
  bankDetails: string;
  announcement: string;
  heroImageUrl?: string;
  productsInitialized?: boolean;
  eventsInitialized?: boolean;
}

export type ChatSenderRole = 'customer' | 'admin' | 'ai';
export type ConversationStatus = 'Open' | 'Replied' | 'Resolved';
export type AssessmentPriority = 'Low' | 'Normal' | 'High';

export interface Conversation {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastSenderRole: ChatSenderRole;
  status: ConversationStatus;
  unreadByAdmin: boolean;
  unreadByCustomer: boolean;
  aiCategory?: string;
  aiPriority?: AssessmentPriority;
  aiSentiment?: string;
  aiSummary?: string;
  aiSuggestedReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  createdAt?: unknown;
}

