import mongoose, { Schema, model, models } from "mongoose";

const UserSchema = new Schema({
  name: { type: String, required: true },
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true }, // hashed
  role: {
    type: String,
    enum: [
      "USER",
      "PROFESSIONAL",
      "SUPER_ADMIN",
      "OPERATIONS_ADMIN",
      "CATEGORY_ADMIN",
      "CONTENT_ADMIN",
      "SUPPORT_ADMIN",
      "client",
      "provider",
      "admin",
      "super_admin",
      "sub_admin",
    ],
    default: "USER",
  },
  emailVerified: { type: Boolean, default: false }, // must verify email
  verified: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: true },     // only matters for providers
  verificationToken: String,
  verificationTokenExpiry: Date,
  verificationCode: String,
  verificationExpires: Date,
  tokenVersion: { type: Number, default: 0 },
  loginRecoveryTokens: {
    type: [{
      tokenHash: { type: String, required: true },
      expiresAt: { type: Date, required: true },
    }],
    default: [],
  },
  businessId: { type: Schema.Types.ObjectId, ref: "Business", default: null }, // only for providers
  nin: { type: String, required: false, default: null }, // NIN or tax number (required for providers only)
  phoneNumber: { type: String, default: null },
  phone: { type: String, default: null },
  profilePhoto: { type: String, default: null },
  profileImage: { type: String, default: null },
  bio: { type: String, default: "" },
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
  responseTime: { type: Number, default: 0 }, // in minutes
  bankDetails: {
    accountName: { type: String, default: null },
    accountNumber: { type: String, default: null },
    bankCode: { type: String, default: null },
    verified: { type: Boolean, default: false }
  },
  walletId: { type: Schema.Types.ObjectId, ref: "Wallet", default: null },
  kyc: {
    status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
    document: { type: String, default: null },
    documentType: { type: String, default: null }, // national_id, passport, etc.
    verifiedAt: { type: Date, default: null }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default models.User || model("User", UserSchema);
