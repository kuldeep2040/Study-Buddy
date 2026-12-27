// One "forgot password" code per account. Asking again replaces the old code.
// The code itself is never stored, only a keyed hash of it (services/passwordReset.service.js).
import mongoose from 'mongoose';

const passwordResetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    codeHash: { type: String, default: null }, // null = already used
    attempts: { type: Number, default: 0, min: 0 }, // tries with this code
    expiresAt: { type: Date, required: true }, // when the CODE stops working
    // How many codes were emailed on which IST day (a daily limit that survives a server restart).
    sentDay: { type: String, required: true }, // 'YYYY-MM-DD'
    sentCount: { type: Number, required: true, min: 1 },
    // TTL index: MongoDB deletes the document by itself once this moment has passed. A day later
    // than the code itself, because the daily count has to outlive the code.
    removeAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export const PasswordReset = mongoose.model('PasswordReset', passwordResetSchema);
