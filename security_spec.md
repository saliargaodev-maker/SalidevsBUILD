# SABAI Firestore Security Specification

## 1. Data Invariants
1. Customers can only read, list, and create their own bookings, orders, event registrations, and inquiries (`userId == request.auth.uid`).
2. Bookings MUST always be created with `status == "Pending"`; customers may only request transition to `"Cancelled"` while not yet `"Completed"`. Only verified admins can transition bookings to `"Confirmed"`, `"Paid"`, or `"Completed"`.
3. Shop orders MUST always be created with `paymentStatus` in `["Awaiting Verification", "Unpaid"]` and `orderStatus == "Pending"`. Customers cannot self-mark orders as `"Verified"`, `"Paid"`, `"Shipped"`, or `"Delivered"`.
4. Only verified administrators (`email` in `["saliargaodev@gmail.com", "callekennethkenneth@gmail.com", "saliargaoboardridingass@gmail.com"]` with `email_verified == true`) may create/update/delete catalog records (`activities`, `products`, `events`, `locations`, `gallery`, `siteSettings`) or access admin collections.
5. User profile creation forces `role == "customer"` unless verified admin, and blocks non-admin users from modifying `role`.
6. Every document ID passes `isValidId()`, every string enforces `.size()` limits, and all timestamps match `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Confirmed Booking**: Customer creates booking with `status: "Confirmed"`.
2. **Self-Verified Order Payment**: Customer creates order with `paymentStatus: "Verified"`.
3. **Cross-User Booking Read**: Customer A attempts `get` or `list` of Customer B's booking.
4. **Role Escalation**: Customer updates `/users/{uid}` setting `role: "admin"`.
5. **Admin Spoof (Unverified Email)**: User with `email: "saliargaodev@gmail.com"` and `email_verified: false` attempts admin write.
6. **Shadow Field Injection**: Customer creates booking with extra key `isApproved: true`.
7. **ID Poisoning**: Write to `/bookings/` with a 500-character document ID containing invalid symbols.
8. **Catalog Tampering**: Customer attempts to modify `/products/{id}` price to `0`.
9. **Terminal State Reopen**: Customer updates a `"Completed"` booking back to `"Pending"`.
10. **Timestamp Spoofing**: Customer submits `createdAt` in the past instead of `serverTimestamp()`.
11. **PII Leak**: Customer A attempts `get` on `/users/{customerBUid}`.
12. **Unscoped List Query**: Client queries `/bookings` without `where("userId", "==", uid)` as a non-admin.
