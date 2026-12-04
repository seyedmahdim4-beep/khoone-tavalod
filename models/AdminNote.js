
import mongoose from "mongoose";

const AdminNoteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: "",
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    createdBy: {
      type: String,
      default: "مدیر",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.AdminNote ||
  mongoose.model("AdminNote", AdminNoteSchema);
