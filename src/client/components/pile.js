/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";

export const Card = ({ card, top, left, selected, onClick, onDragStart }) => {
  const source = card.up
    ? `/images/${card.value}_of_${card.suit}.png`
    : "/images/face_down.jpg";
  const classes = [
    "sc-card",
    onClick ? "sc-card--clickable" : "",
    selected ? "sc-card--selected" : "",
  ].join(" ");
  return (
    <img
      id={`${card.suit}:${card.value}`}
      className={classes}
      alt={card.up ? `${card.value} of ${card.suit}` : "face down card"}
      style={{ left: `${left}%`, top: `${top}%` }}
      src={source}
      draggable={!!onDragStart}
      onClick={onClick}
      onDragStart={onDragStart}
    />
  );
};

/**
 * A pile of cards. Without handlers it renders read-only.
 *
 * @param name {String} Location of this pile in the game state, e.g. "pile3"
 * @param fan {Number} How many of the top cards to spread out (defaults to all)
 * @param selectedIndex {Number} Cards from this index up are highlighted
 * @param onCardClick {Function} (name, index) when a card is clicked
 * @param onPileClick {Function} (name) when the pile itself (not a card) is clicked
 * @param onDragStart {Function} (name, index) when a face-up card starts dragging
 * @param onDrop {Function} (name) when dragged cards are dropped on this pile
 */
export const Pile = ({
  name,
  cards = [],
  spacing = 14,
  horizontal = false,
  fan = cards.length,
  selectedIndex,
  onCardClick,
  onPileClick,
  onDragStart,
  onDrop,
}) => {
  // Face-down cards overlap more tightly than face-up ones so ranks stay readable
  const fanStart = cards.length - fan;
  let nextOffset = 0;
  const children = cards.map((card, i) => {
    const offset = nextOffset;
    if (i >= fanStart) nextOffset += card.up ? spacing : spacing / 2;
    const dragStart =
      onDragStart && card.up
        ? (ev) => {
            ev.dataTransfer.setData("text/plain", name);
            onDragStart(name, i);
          }
        : undefined;
    return (
      <Card
        key={`${card.suit}:${card.value}`}
        card={card}
        top={horizontal ? 0 : offset}
        left={horizontal ? offset : 0}
        selected={selectedIndex !== undefined && i >= selectedIndex}
        onClick={
          onCardClick &&
          ((ev) => {
            ev.stopPropagation();
            onCardClick(name, i);
          })
        }
        onDragStart={dragStart}
      />
    );
  });
  const allowDrop = (ev) => ev.preventDefault();
  return (
    <div
      className="sc-pile"
      onClick={
        onPileClick &&
        ((ev) => {
          ev.stopPropagation();
          onPileClick(name);
        })
      }
      onDragOver={onDrop && allowDrop}
      onDrop={
        onDrop &&
        ((ev) => {
          ev.preventDefault();
          onDrop(name);
        })
      }
    >
      <div className="sc-pile__frame" />
      {children}
    </div>
  );
};
