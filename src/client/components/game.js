/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router";
import { Board } from "./board.js";
import { ErrorMessage, ModalNotify } from "./shared.js";
import { useGame } from "../hooks/use-game.js";
import { findStackMove, noStackMovesLeft } from "../../shared/klondike.js";

const Stats = ({ game }) => (
  <dl className="sc-stats">
    <div>
      <dt>Score</dt>
      <dd>{game.score}</dd>
    </div>
    <div>
      <dt>Moves</dt>
      <dd>{game.moves}</dd>
    </div>
    <div>
      <dt>Cards left</dt>
      <dd>{game.cards_remaining}</dd>
    </div>
  </dl>
);

const Toolbar = ({ game, controls, onEnd }) => (
  <div className="sc-toolbar" onClick={(ev) => ev.stopPropagation()}>
    <button
      className="sc-button sc-button--secondary"
      disabled={controls.busy || game.moves === 0}
      onClick={controls.undo}
    >
      Undo
    </button>
    <button
      className="sc-button sc-button--secondary"
      disabled={controls.busy || !game.redo}
      onClick={controls.redo}
    >
      Redo
    </button>
    <button
      className="sc-button"
      disabled={controls.busy || !findStackMove(game)}
      onClick={controls.autocomplete}
    >
      Autocomplete
    </button>
    <span className="sc-toolbar__spacer" />
    <NavLink className="sc-link sc-body" to={`/results/${game.id}`}>
      View results
    </NavLink>
    <button
      className="sc-button sc-button--warning"
      disabled={controls.busy}
      onClick={onEnd}
    >
      End game
    </button>
  </div>
);

const GameOver = ({ game }) => (
  <div
    className={`sc-notification ${game.won ? "sc-notification--success" : ""}`}
  >
    <h2 className="sc-notification__title">
      {game.won ? "Success" : "Game over"}
    </h2>
    <div className="sc-notification__content">
      <p className="sc-heading-m">
        {game.won
          ? "You won! Every card made it to the foundations."
          : "This game has ended."}{" "}
        <NavLink className="sc-link" to={`/results/${game.id}`}>
          See every move
        </NavLink>
      </p>
    </div>
  </div>
);

export const Game = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const controls = useGame(id);
  const { game, selection, error, busy } = controls;
  const [keepPlaying, setKeepPlaying] = useState(false);

  const playable = !!game && game.active && game.owner === user.username;
  const stuck = playable && noStackMovesLeft(game);
  // Ask again only after a foundation move has become possible and then run out
  useEffect(() => {
    if (!stuck) setKeepPlaying(false);
  }, [stuck]);

  if (!game)
    return (
      <div className="sc-width-container sc-main-wrapper">
        <ErrorMessage msg={error} />
      </div>
    );

  const toResults = () => navigate(`/results/${game.id}`);
  const endGame = () => controls.endGame().then(toResults);
  return (
    <div
      className="sc-width-container sc-main-wrapper"
      onClick={controls.clearSelection}
    >
      <div className="sc-game-head">
        <div>
          <span className="sc-caption-l">
            {game.owner}'s game · Draw {game.drawCount}
          </span>
          <h1 className="sc-heading-l">
            {game.game[0].toUpperCase() + game.game.slice(1)}
          </h1>
        </div>
        <Stats game={game} />
      </div>
      {playable ? (
        <Toolbar game={game} controls={controls} onEnd={endGame} />
      ) : null}
      {!game.active ? <GameOver game={game} /> : null}
      <ErrorMessage msg={error} />
      <Board
        state={game}
        drawCount={game.drawCount}
        selection={selection}
        handlers={playable ? controls.handlers : undefined}
      />
      {stuck && !keepPlaying && !busy ? (
        <ModalNotify msg="No more cards can reach the foundations. Do you want to end the game?">
          <button className="sc-button sc-button--warning" onClick={endGame}>
            End game
          </button>
          <button
            className="sc-button sc-button--secondary"
            onClick={() => setKeepPlaying(true)}
          >
            Keep playing
          </button>
        </ModalNotify>
      ) : null}
    </div>
  );
};
