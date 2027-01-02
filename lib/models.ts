import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const text = { type: String, required: true };

const registrationSchema = new Schema(
  {
    regId: { ...text, unique: true },
    token: { ...text, unique: true },
    name: text,
    nameKey: text,
    phone: text,
    school: text,
    class: text,
    sector: text,
    unit: text,
    enteredAt: { type: Date, default: null },
    entryMethod: { type: String, enum: ["qr", "counter", "spot", null], default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
registrationSchema.index({ nameKey: 1, phone: 1 }, { unique: true });

const counterSchema = new Schema({ _id: text, seq: { type: Number, default: 0 } });

const settingSchema = new Schema({
  _id: text,
  registrationOpen: { type: Boolean, default: true },
  // Certificate download window. No start means it has not been opened.
  certStart: { type: Date, default: null },
  certEnd: { type: Date, default: null },
});

const rateLimitSchema = new Schema({ _id: text, count: Number, expiresAt: Date });
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

function model<S extends Schema>(name: string, schema: S) {
  // Own collection names, so sharing a database with another app can never mix data.
  return (mongoose.models[name] ?? mongoose.model(name, schema, `biennale_${name.toLowerCase()}s`)) as Model<InferSchemaType<S>>;
}

export type RegistrationDoc = InferSchemaType<typeof registrationSchema>;
export const Registration = model("Registration", registrationSchema);
export const Counter = model("Counter", counterSchema);
export const Setting = model("Setting", settingSchema);
export const RateLimit = model("RateLimit", rateLimitSchema);
