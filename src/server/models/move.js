/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import mongoose from "mongoose";
const Schema = mongoose.Schema;
import CardState from "./card_state.js";

/* Schema for an individual move of Klondike */
const Move = new Schema({
  user: { type: Schema.ObjectId, ref: "User", required: true, index: true },
  game: { type: Schema.ObjectId, ref: "Game", required: true, index: true },
  cards: { type: [CardState] },
  src: { type: String, required: true },
  dst: { type: String, required: true },
  date: { type: Date },
  // Undone moves form the game's redo stack until a new move is played
  undone: { type: Boolean, default: false },
});

Move.pre("validate", function () {
  if (this.isNew) this.date = Date.now();
});

export default mongoose.model("Move", Move);
