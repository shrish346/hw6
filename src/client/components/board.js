/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import { Pile } from "./pile.js";
import { PILES, STACKS } from "../../shared/klondike.js";

/**
 * The Klondike layout: talon, waste and foundations on top, the seven tableau piles below.
 * Pass `handlers` (from useGame) to make it playable; omit them for a read-only board.
 */
export const Board = ({
  state,
  drawCount = 1,
  compact = false,
  selection,
  handlers = {},
}) => {
  const pileProps = (name) => ({
    name,
    cards: state[name],
    selectedIndex:
      selection && selection.src === name ? selection.index : undefined,
    ...handlers,
  });
  return (
    <div className={`sc-board ${compact ? "sc-board--compact" : ""}`}>
      <div className="sc-card-row">
        <Pile {...pileProps("draw")} spacing={0} />
        <Pile
          {...pileProps("discard")}
          spacing={20}
          horizontal
          fan={drawCount}
        />
        <div className="sc-card-row__gap" />
        {STACKS.map((name) => (
          <Pile key={name} {...pileProps(name)} spacing={0} />
        ))}
      </div>
      <div className="sc-card-row">
        {PILES.map((name) => (
          <Pile key={name} {...pileProps(name)} />
        ))}
      </div>
    </div>
  );
};
