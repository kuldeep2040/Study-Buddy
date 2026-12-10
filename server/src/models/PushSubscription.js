// One document per DEVICE that turned notifications on (a phone, a laptop browser…).
// A user can have several. This is the "P.O. Box register" from docs/push-notifications.md.
//
// The browser gives us (via pushManager.subscribe):
//   endpoint → the device's address at Google/Apple/Mozilla/Microsoft (a long https URL)
//   keys     → p256dh + auth: used to ENCRYPT each message so only this device can read it
// These are private to the user: never sent to supporters or anyone else.
import mongoose from 'mongoose';

const pushSubscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    endpoint: { type: String, required: true, maxlength: 1024 },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    userAgent: { type: String, maxlength: 200, default: '' }, // e.g. "Android Chrome" — to tell devices apart
    lastSuccessAt: { type: Date, default: null }, // last time a push to this device was accepted
  },
  { timestamps: true },
);

// One document per device address. If ANOTHER user logs in on the same browser and turns
// notifications on, the address moves to them (so the old user's pushes stop going there).
pushSubscriptionSchema.index({ endpoint: 1 }, { unique: true });
// "All devices of this user" (every time we send).
pushSubscriptionSchema.index({ userId: 1, createdAt: -1 });

export const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);
