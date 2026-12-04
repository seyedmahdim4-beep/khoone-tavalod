
import mongoose from "mongoose";

const PurchaseItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    title: { type: String, required: true },
    sku: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const PurchaseInvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: String,
      required: true,
    },
    supplier: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
    },
    items: {
      type: [PurchaseItemSchema],
      required: true,
    },
    discount: { type: Number, default: 0, min: 0 },
    shipping: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "" },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

PurchaseInvoiceSchema.index(
  { invoiceNumber: 1 },
  { unique: true }
);

PurchaseInvoiceSchema.index({ createdAt: -1 });
PurchaseInvoiceSchema.index({ "supplier.name": 1 });

export default mongoose.models.PurchaseInvoice ||
  mongoose.model("PurchaseInvoice", PurchaseInvoiceSchema);
