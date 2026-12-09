/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import { useEffect, useRef, useState } from "react";
import {
  PILES,
  cardsToDraw,
  findStackMove,
  validateMove,
} from "../../shared/klondike.js";

const AUTOPLAY_DELAY_MS = 150;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Moves are sent as { suit, value } with numeric values where possible, e.g. { suit: "clubs", value: 7 }
const toMoveCard = ({ suit, value }) => ({
  suit,
  value: Number(value) || value,
});

const putGame = async (id, path, body) => {
  const res = await fetch(`/v1/game/${id}${path}`, {
    method: "PUT",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
};

/**
 * All state and actions for playing a game: card selection, click and drag-and-drop moves,
 * undo/redo, autocomplete and ending the game.
 */
export const useGame = (id) => {
  const [game, setGame] = useState(null);
  const [selection, setSelection] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const dragFrom = useRef(null);

  useEffect(() => {
    fetch(`/v1/game/${id}`)
      .then((res) => res.json())
      .then((data) => (data.error ? setError(data.error) : setGame(data)))
      .catch(() => setError("unable to load game"));
  }, [id]);

  // Escape deselects any picked-up cards
  useEffect(() => {
    const onKey = (ev) => ev.key === "Escape" && setSelection(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Run one server interaction at a time so moves never race each other
  const exclusive =
    (fn) =>
    async (...args) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setSelection(null);
      setError("");
      try {
        await fn(...args);
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    };

  // Show a move immediately, then keep the server's state or roll back if it refuses
  const send = async (move, base) => {
    // The assignment asks for every requested move to be printed to the console
    console.log(move);
    const preview = validateMove(base, move, base.drawCount);
    if (preview.error) {
      setError(preview.error);
      return null;
    }
    setGame({ ...base, ...preview.state });
    try {
      const next = await putGame(id, "", move);
      setGame(next);
      return next;
    } catch (err) {
      setGame(base);
      setError(err.message);
      return null;
    }
  };

  const play = exclusive((move) => send(move, game));

  const runAction = (path) =>
    exclusive(async () => {
      try {
        setGame(await putGame(id, path));
      } catch (err) {
        setError(err.message);
      }
    });

  const autocomplete = exclusive(async () => {
    let current = game;
    let move;
    while (current && (move = findStackMove(current))) {
      current = await send(move, current);
      await pause(AUTOPLAY_DELAY_MS);
    }
  });

  const draw = () =>
    play({
      cards: cardsToDraw(game, game.drawCount).map(toMoveCard),
      src: "draw",
      dst: "discard",
    });

  const moveTo = (from, dst) => {
    setSelection(null);
    if (from.src === dst) return;
    play({
      cards: game[from.src].slice(from.index).map(toMoveCard),
      src: from.src,
      dst,
    });
  };

  const onCardClick = (src, index) => {
    if (busyRef.current) return;
    if (src === "draw") return draw();
    // Face-down cards cannot be picked up, and clicking one drops the selection
    if (!game[src][index].up) return setSelection(null);
    if (selection && selection.src !== src) return moveTo(selection, src);
    // Only tableau piles let you pick up a run; elsewhere it is always the top card
    const pick = PILES.includes(src) ? index : game[src].length - 1;
    const same = selection && selection.index === pick;
    setSelection(same ? null : { src, index: pick });
  };

  const onPileClick = (src) => {
    if (busyRef.current) return;
    if (src === "draw") return draw();
    if (selection) moveTo(selection, src);
  };

  const onDragStart = (src, index) => {
    const pick = PILES.includes(src) ? index : game[src].length - 1;
    dragFrom.current = { src, index: pick };
    setSelection(dragFrom.current);
  };

  const onDrop = (dst) => {
    if (dragFrom.current && !busyRef.current) moveTo(dragFrom.current, dst);
    dragFrom.current = null;
  };

  return {
    game,
    selection,
    error,
    busy,
    clearSelection: () => setSelection(null),
    handlers: { onCardClick, onPileClick, onDragStart, onDrop },
    autocomplete,
    undo: runAction("/undo"),
    redo: runAction("/redo"),
    endGame: runAction("/end"),
  };
};
