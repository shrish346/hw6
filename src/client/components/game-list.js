/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import { NavLink } from "react-router";

const StatusTag = ({ game }) => {
  if (game.active) return <strong className="sc-tag">In progress</strong>;
  if (game.won) return <strong className="sc-tag sc-tag--green">Won</strong>;
  return <strong className="sc-tag sc-tag--grey">Ended</strong>;
};

const Game = ({ game }) => (
  <tr>
    <td>
      <StatusTag game={game} />
    </td>
    <td className="sc-table__optional">
      {new Date(game.start).toLocaleString()}
    </td>
    <td className="sc-table__numeric">{game.moves}</td>
    <td className="sc-table__numeric">{game.score}</td>
    <td>
      {game.active ? (
        <NavLink className="sc-link" to={`/game/${game.id}`}>
          Continue
        </NavLink>
      ) : null}{" "}
      <NavLink className="sc-link" to={`/results/${game.id}`}>
        Results
      </NavLink>
    </td>
  </tr>
);

export const GameList = ({ games, toCreateGame }) => (
  <>
    <div className="sc-section-header">
      <h2 className="sc-heading-l">Games ({games.length})</h2>
      {toCreateGame ? (
        <NavLink id="startLink" className="sc-button" to="/start">
          Start a new game
        </NavLink>
      ) : null}
    </div>
    {games.length === 0 ? (
      <p className="sc-body sc-hint">No games played yet.</p>
    ) : (
      <table className="sc-table">
        <thead>
          <tr>
            <th>Status</th>
            <th className="sc-table__optional">Started</th>
            <th className="sc-table__numeric">Moves</th>
            <th className="sc-table__numeric">Score</th>
            <th>
              <span className="sc-visually-hidden">Links</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {[...games].reverse().map((game) => (
            <Game key={game.id} game={game} />
          ))}
        </tbody>
      </table>
    )}
  </>
);
