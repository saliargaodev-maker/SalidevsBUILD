import { useState, FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, ExternalLink, Facebook, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { VerificationBanner } from '../components/auth/EmailAuthPanel';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { usePageMeta } from '../lib/format';

export function ContactPage() {
  usePageMeta(
    'Contact Us',
    'Get in touch with Sali Argao Boardriding and Adventures Inc. for lessons, group bookings, board shaping, and partnerships in Argao, Cebu.'
  );

  const { settings, user, profile, emailVerified, openAuthModal, showToast } = useApp();

  const [name, setName] = useState(profile?.displayName || user?.displayName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [type, setType] = useState<
    'General Contact' | 'Adventure Inquiry' | 'Group Booking' | 'Partnership'
  >('Adventure Inquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    if (!emailVerified) {
      showToast('Please verify your email address before sending an inquiry.');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'inquiries'), {
        userId: user.uid,
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 160),
        phone: phone.trim().slice(0, 40),
        type,
        subject: subject.trim().slice(0, 160),
        message: message.trim().slice(0, 1500),
        status: 'New',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setSubject('');
      setMessage('');
      showToast('Inquiry received by the SABAI team.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'inquiries');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pt-16">
      <section className="bg-[#0A0D10] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs font-medium text-[#8ECAE0] mb-3">Get In Touch</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
            Contact Us
          </h1>
          <p className="mt-4 text-base text-[#CBD2D9] max-w-2xl">
            Reach our basecamp team in Argao for daily tide checks, private coaching requests,
            custom board builds, and partnership inquiries.
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#F5F2EC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#DDD5C7] p-7 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#0A0D10]">
                Basecamp & Social Channels
              </h2>
              <div className="space-y-4 text-sm text-[#39424B]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#0E5A7A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-[#0A0D10]">Address</p>
                    <p>{settings.officeAddress}</p>
                    <a
                      href="https://www.google.com/maps/dir/?api=1&destination=9.875,123.6067"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5A7A] hover:underline mt-1"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#0E5A7A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-[#0A0D10]">Phone</p>
                    <p className="font-mono tabular-nums">{settings.contactPhone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#0E5A7A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-[#0A0D10]">Email</p>
                    <p>{settings.contactEmail}</p>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E9E3D7] flex flex-col gap-3">
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-2.5 bg-[#0E5A7A] text-white text-xs font-semibold hover:bg-[#09435C]"
                >
                  <Facebook className="w-4 h-4" />
                  <span>Official Facebook Page</span>
                </a>
                <a
                  href={settings.messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-2.5 border border-[#0A0D10] text-[#0A0D10] text-xs font-semibold hover:bg-[#0A0D10] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat via Messenger</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DDD5C7] p-7 sm:p-9">
            {sent ? (
              <div className="py-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-[#0E5A7A] mx-auto mb-3" />
                <h2 className="font-display text-2xl font-bold text-[#0A0D10]">Inquiry Sent</h2>
                <p className="text-sm text-[#55616D] mt-2 mb-6">
                  Thank you for reaching out. Our team in Argao will respond to your message soon.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-5 py-2.5 bg-[#0A0D10] text-white text-xs font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="font-display text-2xl font-bold text-[#0A0D10]">
                  Send an Inquiry
                </h2>
                {user && !emailVerified && <VerificationBanner />}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Inquiry Type</label>
                    <select
                      value={type}
                      onChange={(e) =>
                        setType(
                          e.target.value as
                            | 'General Contact'
                            | 'Adventure Inquiry'
                            | 'Group Booking'
                            | 'Partnership'
                        )
                      }
                      className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm bg-white"
                    >
                      <option value="Adventure Inquiry">Adventure Inquiry</option>
                      <option value="General Contact">General Contact</option>
                      <option value="Group Booking">Group Booking</option>
                      <option value="Partnership">Partnership</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Message</label>
                  <textarea
                    rows={5}
                    required
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || Boolean(user && !emailVerified)}
                  className="px-7 py-3 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {user
                    ? submitting
                      ? 'Sending...'
                      : 'Submit Inquiry'
                    : 'Sign in with Email to Send'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
