const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "From is required"]
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "To is required"]
    },
    messageContent: {
      type: {
        type: String,
        enum: ["file", "text"],
        required: [true, "Type is required"]
      },
      text: {
        type: String,
        required: [true, "Text is required"]
      }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("message", messageSchema);
