
import mongoose from "mongoose";

const InvoiceItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    stockAppliedQuantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
  },
  { _id: false }
);

const InvoiceSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },

    invoiceDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    title: {
      type: String,
      default: "فاکتور فروش",
      maxlength: 100,
    },

    sellerName: {
      type: String,
      default: "خونه تولد",
      maxlength: 150,
    },

    sellerPhone: {
      type: String,
      default: "",
      maxlength: 30,
    },

    sellerAddress: {
      type: String,
      default: "",
      maxlength: 500,
    },

    customerName: {
      type: String,
      default: "",
      maxlength: 150,
    },

    customerPhone: {
      type: String,
      default: "",
      maxlength: 30,
    },

    customerProvince: {
      type: String,
      default: "",
      maxlength: 100,
    },

    customerCity: {
      type: String,
      default: "",
      maxlength: 100,
    },

    customerAddress: {
      type: String,
      default: "",
      maxlength: 500,
    },

    items: {
      type: [InvoiceItemSchema],
      required: true,
      validate: (items) => items.length > 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    shippingAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    previousDebtAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    notes: {
      type: String,
      default: "",
      maxlength: 2000,
    },

    subtotalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Invoice ||
  mongoose.model("Invoice", InvoiceSchema);
