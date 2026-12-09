/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import Joi from "joi";
import {
  initialState,
  shuffleCards,
  filterGameForProfile,
  filterMoveForResults,
  validateMove,
} from "../../solitare.js";
import {
  LOCATIONS,
  RANKS,
  SUITS,
  cardsOnStacks,
  isWon,
  replayMoves,
} from "../../../shared/klondike.js";
import mongoose from "mongoose";

// Schema for new game validation
const newGameSchema = Joi.object({
  game: Joi.string().lowercase().required(),
  color: Joi.string().lowercase().required(),
  draw: Joi.any(),
});

// Schema for a requested move: { cards: [{ suit, value }], src, dst }
const moveSchema = Joi.object({
  cards: Joi.array()
    .items(
      Joi.object({
        suit: Joi.string()
          .valid(...SUITS)
          .required(),
        value: Joi.alternatives()
          .try(
            Joi.number().integer().min(2).max(10),
            Joi.string().valid(...RANKS),
          )
          .required(),
      }),
    )
    .default([]),
  src: Joi.string()
    .valid(...LOCATIONS)
    .required(),
  dst: Joi.string()
    .valid(...LOCATIONS)
    .required(),
});

export default (app) => {
  const Game = mongoose.model("Game");
  const Move = mongoose.model("Move");
  const User = mongoose.model("User");

  // Everything the game board needs to render and drive play
  const gameView = async (game) => ({
    ...filterGameForProfile(game),
    ...game.state.toJSON(),
    start: game.start.getTime(),
    owner: game.owner.username,
    drawCount: game.drawCount,
    color: game.color,
    cards_remaining: 52 - cardsOnStacks(game.state),
    redo: await Move.countDocuments({ game: game._id, undone: true }),
  });

  // Rebuild the game state from its initial deal and every move still in play
  const replayGame = async (game) => {
    const moves = await Move.find({ game: game._id, undone: false }).sort({
      _id: 1,
    });
    const { state, score } = replayMoves(
      game.initial.toJSON(),
      moves,
      game.drawCount,
    );
    game.state = state;
    game.score = score;
    game.moves = moves.length;
  };

  // Send the saved game back, or a conflict if another request changed it first
  const saveAndSend = async (res, game) => {
    try {
      await game.save();
      res.status(200).send(await gameView(game));
    } catch (err) {
      console.log(`Game.update save failure: ${err}`);
      if (err instanceof mongoose.Error.VersionError)
        res.status(409).send({ error: "game changed, please retry" });
      else res.status(500).send({ error: "failure saving game" });
    }
  };

  /**
   * Middleware: the logged-in user must own the active game named by req.params.id
   */
  const requireActiveOwnedGame = async (req, res, next) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });
    let game;
    try {
      game = await Game.findById(req.params.id).populate("owner", "username");
    } catch (err) {
      game = null;
    }
    if (!game)
      return res.status(404).send({ error: `unknown game: ${req.params.id}` });
    if (String(game.owner._id) !== String(req.session.user._id))
      return res.status(403).send({ error: "not the owner of this game" });
    if (!game.active)
      return res.status(400).send({ error: "game is no longer active" });
    // Games created before moves were recorded have not been played, so their deal is their state
    if (!game.initial) game.initial = game.state.toJSON();
    req.game = game;
    next();
  };

  /**
   * Create a new game
   *
   * @param {req.body.game} Type of game to be played
   * @param {req.body.color} Color of cards
   * @param {req.body.draw} Number of cards to draw
   * @return {201 with { id: ID of new game }}
   */
  app.post("/v1/game", async (req, res) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });

    let data;
    try {
      data = await newGameSchema.validateAsync(req.body, {
        stripUnknown: true,
      });
    } catch (err) {
      const message = err.details[0].message;
      console.log(`Game.create validation failure: ${message}`);
      return res.status(400).send({ error: message });
    }

    const state = initialState();
    const game = new Game({
      owner: req.session.user._id,
      active: true,
      color: data.color,
      game: data.game,
      drawCount: data.draw === "Draw 3" ? 3 : 1,
      score: 0,
      state,
      initial: state,
    });
    try {
      await game.save();
      // Save game to user's document too
      await User.findByIdAndUpdate(req.session.user._id, {
        $push: { games: game._id },
      });
      res.status(201).send({ id: game._id });
    } catch (err) {
      console.log(`Game.create save failure: ${err}`);
      res.status(400).send({ error: "failure creating game" });
    }
  });

  /**
   * Fetch game information
   *
   * @param {req.params.id} Id of game to fetch
   * @param {req.query.moves} If present, include the list of moves and the initial deal
   * @return {200} Game information
   */
  app.get("/v1/game/:id", async (req, res) => {
    try {
      const game = await Game.findById(req.params.id).populate(
        "owner",
        "username",
      );
      if (!game)
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      const view = await gameView(game);
      if (req.query.moves !== undefined) {
        const moves = await Move.find({ game: game._id, undone: false })
          .sort({ _id: 1 })
          .populate("user", "username");
        view.moves = moves.map(filterMoveForResults);
        view.initial = game.initial ? game.initial.toJSON() : null;
      }
      res.status(200).send(view);
    } catch (err) {
      console.log(`Game.get failure: ${err}`);
      res.status(404).send({ error: `unknown game: ${req.params.id}` });
    }
  });

  /**
   * Play a move
   *
   * @param {req.params.id} Id of game being played
   * @param {req.body} { cards: [{ suit, value }], src, dst }
   * @return {200} Updated game information, {400} if the move is not valid
   */
  app.put("/v1/game/:id", requireActiveOwnedGame, async (req, res) => {
    let requested;
    try {
      requested = await moveSchema.validateAsync(req.body, {
        stripUnknown: true,
      });
    } catch (err) {
      const message = err.details[0].message;
      console.log(`Game.move validation failure: ${message}`);
      return res.status(400).send({ error: message });
    }

    const game = req.game;
    const result = validateMove(game.state.toJSON(), requested, game.drawCount);
    if (result.error) return res.status(400).send({ error: result.error });

    try {
      // A new move clears the redo stack
      await Move.deleteMany({ game: game._id, undone: true });
      await new Move({
        user: req.session.user._id,
        game: game._id,
        cards: result.cards,
        src: requested.src,
        dst: requested.dst,
      }).save();
    } catch (err) {
      console.log(`Game.move save failure: ${err}`);
      return res.status(500).send({ error: "failure saving move" });
    }

    game.state = result.state;
    game.score = Math.max(0, game.score + result.points);
    game.moves += 1;
    if (isWon(result.state)) {
      game.won = true;
      game.active = false;
      game.end = Date.now();
    }
    await saveAndSend(res, game);
  });

  /**
   * Undo the most recent move, pushing it onto the redo stack
   *
   * @param {req.params.id} Id of game being played
   * @return {200} Updated game information, {400} if there is nothing to undo
   */
  app.put("/v1/game/:id/undo", requireActiveOwnedGame, async (req, res) => {
    try {
      const last = await Move.findOne({
        game: req.game._id,
        undone: false,
      }).sort({ _id: -1 });
      if (!last) return res.status(400).send({ error: "no moves to undo" });
      last.undone = true;
      await last.save();
      await replayGame(req.game);
    } catch (err) {
      console.log(`Game.undo failure: ${err}`);
      return res.status(500).send({ error: "failure undoing move" });
    }
    await saveAndSend(res, req.game);
  });

  /**
   * Redo the most recently undone move
   *
   * @param {req.params.id} Id of game being played
   * @return {200} Updated game information, {400} if there is nothing to redo
   */
  app.put("/v1/game/:id/redo", requireActiveOwnedGame, async (req, res) => {
    try {
      const next = await Move.findOne({
        game: req.game._id,
        undone: true,
      }).sort({ _id: 1 });
      if (!next) return res.status(400).send({ error: "no moves to redo" });
      next.undone = false;
      await next.save();
      await replayGame(req.game);
    } catch (err) {
      console.log(`Game.redo failure: ${err}`);
      return res.status(500).send({ error: "failure redoing move" });
    }
    await saveAndSend(res, req.game);
  });

  /**
   * End the game, e.g. when no useful moves remain
   *
   * @param {req.params.id} Id of game being played
   * @return {200} Final game information
   */
  app.put("/v1/game/:id/end", requireActiveOwnedGame, async (req, res) => {
    const game = req.game;
    game.active = false;
    game.won = isWon(game.state);
    game.end = Date.now();
    await saveAndSend(res, game);
  });

  // Provide end-point to request shuffled deck of cards and initial state - for testing
  app.get("/v1/cards/shuffle", (req, res) => {
    res.send(shuffleCards());
  });
  app.get("/v1/cards/initial", (req, res) => {
    res.send(initialState());
  });
};
