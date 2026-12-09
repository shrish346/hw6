/* Klondike rules shared by the server (authoritative validation) and the client (previews, autocomplete) */
"use strict";

export const SUITS = ["hearts", "spades", "diamonds", "clubs"];
export const RANKS = [
  "ace",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "jack",
  "queen",
  "king",
];
export const PILES = [1, 2, 3, 4, 5, 6, 7].map((i) => `pile${i}`);
export const STACKS = [1, 2, 3, 4].map((i) => `stack${i}`);
export const LOCATIONS = [...PILES, ...STACKS, "draw", "discard"];

// Points awarded for a move, following standard Windows Klondike scoring
const POINTS = {
  toStack: 10,
  wasteToPile: 5,
  flip: 5,
  stackToPile: -15,
};

const rank = (card) => RANKS.indexOf(String(card.value)) + 1;
const isRed = (card) => card.suit === "hearts" || card.suit === "diamonds";
const top = (cards) => cards[cards.length - 1];
const sameCard = (a, b) =>
  !!a && !!b && a.suit === b.suit && String(a.value) === String(b.value);

const cloneState = (state) =>
  Object.fromEntries(
    LOCATIONS.map((loc) => [loc, (state[loc] || []).map((c) => ({ ...c }))]),
  );

const fail = (error) => ({ error });

export const canPlaceOnStack = (card, stackTop) =>
  stackTop
    ? card.suit === stackTop.suit && rank(card) === rank(stackTop) + 1
    : rank(card) === 1;

export const canPlaceOnPile = (card, pileTop) =>
  pileTop
    ? pileTop.up &&
      isRed(card) !== isRed(pileTop) &&
      rank(card) === rank(pileTop) - 1
    : rank(card) === 13;

const isValidRun = (cards) =>
  cards.every(
    (card, i) => card.up && (i === 0 || canPlaceOnPile(card, cards[i - 1])),
  );

/**
 * Cards that a click on the talon would turn over, in the order they land on the waste
 */
export const cardsToDraw = (state, drawCount = 1) =>
  state.draw.slice(-drawCount).reverse();

const drawCards = (state, drawCount) => {
  if (state.draw.length === 0) {
    if (state.discard.length === 0) return fail("no cards left to draw");
    // Recycle the waste back onto the talon, face down
    state.draw = state.discard.reverse().map((c) => ({ ...c, up: false }));
    state.discard = [];
    return { state, cards: [], points: 0 };
  }
  const drawn = cardsToDraw(state, drawCount).map((c) => ({ ...c, up: true }));
  state.draw = state.draw.slice(0, -drawn.length);
  state.discard = [...state.discard, ...drawn];
  return { state, cards: drawn, points: 0 };
};

const pointsFor = (src, dst) => {
  if (STACKS.includes(dst)) return STACKS.includes(src) ? 0 : POINTS.toStack;
  if (src === "discard") return POINTS.wasteToPile;
  if (STACKS.includes(src)) return POINTS.stackToPile;
  return 0;
};

/**
 * Validate a requested move against the current game state
 *
 * @param currentState {Object} Piles, stacks, draw and discard arrays
 * @param requestedMove {Object} { cards: [{suit, value}], src, dst }
 * @param drawCount {Number} Cards turned over per click on the talon
 * @return {{error: String} | {state: Object, cards: Array, points: Number}}
 */
export const validateMove = (currentState, requestedMove, drawCount = 1) => {
  const { src, dst, cards = [] } = requestedMove;
  if (!LOCATIONS.includes(src) || !LOCATIONS.includes(dst) || src === dst)
    return fail("invalid source or destination");

  const state = cloneState(currentState);
  if (src === "draw") {
    if (dst !== "discard") return fail("talon cards can only go to the waste");
    return drawCards(state, drawCount);
  }
  if (cards.length === 0) return fail("no cards selected");
  if (cards.length > 1 && !PILES.includes(src))
    return fail(`only one card can be moved from ${src}`);

  // The requested cards must be exactly the face-up run at the end of the source
  const source = state[src];
  const start = source.length - cards.length;
  const moving = source.slice(Math.max(start, 0));
  if (start < 0 || !cards.every((card, i) => sameCard(card, moving[i])))
    return fail("those cards are not available to move");
  if (!isValidRun(moving)) return fail("those cards cannot move together");

  const dstTop = top(state[dst]);
  if (STACKS.includes(dst)) {
    if (moving.length !== 1 || !canPlaceOnStack(moving[0], dstTop))
      return fail(`cannot place that card on ${dst}`);
  } else if (PILES.includes(dst)) {
    if (!canPlaceOnPile(moving[0], dstTop))
      return fail(`cannot place that card on ${dst}`);
  } else {
    return fail(`cards cannot be placed on ${dst}`);
  }

  state[src] = source.slice(0, start);
  state[dst] = [...state[dst], ...moving];
  let points = pointsFor(src, dst);
  // Turn over the newly exposed tableau card
  const exposed = top(state[src]);
  if (PILES.includes(src) && exposed && !exposed.up) {
    exposed.up = true;
    points += POINTS.flip;
  }
  return { state, cards: moving, points };
};

/**
 * Rebuild a game's state and score by replaying its moves from the initial deal
 */
export const replayMoves = (initial, moves, drawCount = 1) =>
  moves.reduce(
    ({ state, score }, move) => {
      const result = validateMove(state, move, drawCount);
      return result.error
        ? { state, score }
        : { state: result.state, score: Math.max(0, score + result.points) };
    },
    { state: cloneState(initial), score: 0 },
  );

/**
 * Find a move of a pile or waste card onto a foundation, if one exists
 */
export const findStackMove = (state) => {
  for (const src of ["discard", ...PILES]) {
    const card = top(state[src]);
    if (!card || !card.up) continue;
    const dst = STACKS.find((s) => canPlaceOnStack(card, top(state[s])));
    if (dst)
      return { cards: [{ suit: card.suit, value: card.value }], src, dst };
  }
  return null;
};

export const cardsOnStacks = (state) =>
  STACKS.reduce((total, s) => total + state[s].length, 0);

export const isWon = (state) => cardsOnStacks(state) === 52;

/**
 * True when no pile card and no card anywhere in the talon/waste can reach a foundation.
 * Rearranging the tableau is deliberately ignored.
 */
export const noStackMovesLeft = (state) =>
  !findStackMove(state) &&
  ![...state.draw, ...state.discard].some((card) =>
    STACKS.some((s) => canPlaceOnStack(card, top(state[s]))),
  );
