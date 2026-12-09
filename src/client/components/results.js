/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { NavLink, useParams } from "react-router";

import { Board } from "./board.js";
import { ErrorMessage, SummaryList } from "./shared.js";
import { replayMoves } from "../../shared/klondike.js";

const SUIT_SYMBOLS = { hearts: "♥", diamonds: "♦", spades: "♠", clubs: "♣" };
const FACE_LABELS = { ace: "A", jack: "J", queen: "Q", king: "K" };

const cardLabel = ({ suit, value }) =>
  `${FACE_LABELS[value] || value}${SUIT_SYMBOLS[suit]}`;

const placeName = (location) =>
  location === "discard"
    ? "waste"
    : location
        .replace(/^pile(\d)$/, "pile $1")
        .replace(/^stack(\d)$/, "foundation $1");

const describeMove = ({ cards, src, dst }) => {
  if (src === "draw")
    return cards.length
      ? `Drew ${cards.map(cardLabel).join(" ")}`
      : "Recycled the waste into the talon";
  const extra = cards.length > 1 ? ` and ${cards.length - 1} more` : "";
  return `${cardLabel(cards[0])}${extra} from ${placeName(src)} to ${placeName(dst)}`;
};

const seconds = (from, to) => Math.round((to - from) / 1000);

const Move = ({ move, index, start, selected, onSelect }) => (
  <tr
    className={`sc-move-row ${selected ? "sc-move-row--selected" : ""}`}
    tabIndex={0}
    aria-selected={selected}
    onClick={() => onSelect(index)}
    onKeyDown={(ev) => ev.key === "Enter" && onSelect(index)}
  >
    <td>{index + 1}</td>
    <td className="sc-table__optional">
      {seconds(start, Date.parse(move.date))}s
    </td>
    <td>
      <NavLink
        className="sc-link"
        to={`/profile/${move.player}`}
        onClick={(ev) => ev.stopPropagation()}
      >
        {move.player}
      </NavLink>
    </td>
    <td>{describeMove(move)}</td>
  </tr>
);

const MovesList = ({ moves, start, selected, onSelect }) => (
  <table className="sc-table">
    <thead>
      <tr>
        <th>#</th>
        <th className="sc-table__optional">Time</th>
        <th>Player</th>
        <th>Move</th>
      </tr>
    </thead>
    <tbody>
      {moves.map((move, index) => (
        <Move
          key={move.id}
          move={move}
          index={index}
          start={start}
          selected={selected === index}
          onSelect={onSelect}
        />
      ))}
    </tbody>
  </table>
);

const StatusTag = ({ game }) => {
  if (game.active) return <strong className="sc-tag">In progress</strong>;
  if (game.won) return <strong className="sc-tag sc-tag--green">Won</strong>;
  return <strong className="sc-tag sc-tag--grey">Ended</strong>;
};

const GameDetail = ({ game }) => (
  <SummaryList
    rows={[
      ["Status", <StatusTag game={game} />],
      [
        "Duration",
        `${seconds(game.start, game.end ? Date.parse(game.end) : Date.now())} seconds`,
      ],
      ["Number of moves", game.moves.length],
      ["Points", game.score],
      ["Cards remaining", game.cards_remaining],
    ]}
  />
);

// The board as it stood right after the selected move
const MoveSnapshot = ({ game, selected }) => {
  const { state } = replayMoves(
    game.initial,
    game.moves.slice(0, selected + 1),
    game.drawCount,
  );
  return (
    <div className="sc-snapshot">
      <h2 className="sc-heading-m">Board after move {selected + 1}</h2>
      <Board state={state} drawCount={game.drawCount} compact />
    </div>
  );
};

export const Results = () => {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/v1/game/${id}?moves`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) return setError(data.error);
        setGame(data);
        setSelected(data.moves.length ? data.moves.length - 1 : null);
      })
      .catch(() => setError("unable to load results"));
  }, [id]);

  if (!game)
    return (
      <div className="sc-width-container sc-main-wrapper">
        <ErrorMessage msg={error} />
      </div>
    );
  return (
    <div className="sc-width-container sc-main-wrapper">
      <span className="sc-caption-l">{game.owner}'s game</span>
      <h1 className="sc-heading-xl">Game results</h1>
      <div className="sc-grid sc-grid--halves">
        <div>
          <GameDetail game={game} />
          {game.active ? (
            <NavLink className="sc-button" to={`/game/${id}`}>
              Back to the game
            </NavLink>
          ) : null}
        </div>
        <div className="sc-inset-text">
          Select any move to see the board exactly as it was after that move.
        </div>
      </div>
      <div className="sc-grid sc-grid--halves">
        <div>
          <h2 className="sc-heading-m">Moves</h2>
          {game.moves.length ? (
            <MovesList
              moves={game.moves}
              start={game.start}
              selected={selected}
              onSelect={setSelected}
            />
          ) : (
            <p className="sc-body sc-hint">No moves played yet.</p>
          )}
        </div>
        {selected !== null && game.initial ? (
          <MoveSnapshot game={game} selected={selected} />
        ) : null}
      </div>
    </div>
  );
};

export default Results;
