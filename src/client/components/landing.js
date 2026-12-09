/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import { NavLink } from "react-router";
import { SummaryList } from "./shared.js";

const FEATURES = [
  {
    suit: "♠",
    title: "HTTPS",
    text: "The site is served over HTTPS with a CA issued certificate.",
  },
  {
    suit: "♥",
    title: "Edit profile",
    text: "Change your first name, last name or city. It shows on your profile and in the header right away.",
  },
  {
    suit: "♦",
    title: "Results page",
    text: "Every move of a game is listed, with the cards shown by rank and suit.",
  },
  {
    suit: "♣",
    title: "Clickable moves",
    text: "Click any move on the results page to see the board right after that move.",
  },
  {
    suit: "♠",
    title: "GitHub login",
    text: "Register and log in with GitHub. Your username comes from your GitHub account.",
  },
  {
    suit: "♥",
    title: "Autocomplete",
    text: "Plays every available move to the foundations, each one sent to and validated by the server.",
  },
  {
    suit: "♦",
    title: "End of game",
    text: "You are asked whether to end the game when no useful moves are left, and told when you win.",
  },
  {
    suit: "♣",
    title: "Infinite undo and redo",
    text: "Undo all the way back to the deal. Playing a new move clears the redo stack.",
  },
  {
    suit: "♠",
    title: "Clean console",
    text: "No errors or warnings in the browser console.",
  },
];

const CONTROLS = [
  ["Pick up cards", "Click a face-up card. Cards below it come along."],
  ["Put them down", "Click the pile you want them on, or drag and drop."],
  ["Change your mind", "Press Esc, click a face-down card or the background."],
  ["Draw", "Click the talon (top left). Click it when empty to recycle."],
];

const isRed = (suit) => suit === "♥" || suit === "♦";

const Feature = ({ suit, title, text }) => (
  <li className="sc-feature">
    <span
      className={`sc-feature__icon sc-feature__icon--${isRed(suit) ? "red" : "black"}`}
      aria-hidden="true"
    >
      {suit}
    </span>
    <div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  </li>
);

export const Landing = ({ user }) => (
  <>
    <div className="sc-hero">
      <div className="sc-width-container">
        <h1 className="sc-heading-xl">Please test these features</h1>
        <p className="sc-body-l">
          Everything below is finished and ready for Derby Day.
        </p>
        <div className="sc-button-group">
          {user.username ? (
            <NavLink className="sc-button sc-button--inverse" to="/start">
              Start a game
            </NavLink>
          ) : (
            <>
              <NavLink className="sc-button sc-button--inverse" to="/register">
                Create an account
              </NavLink>
              <NavLink className="sc-button sc-button--inverse" to="/login">
                Log in
              </NavLink>
            </>
          )}
        </div>
      </div>
    </div>
    <div className="sc-width-container sc-main-wrapper">
      <h2 className="sc-heading-l">Features</h2>
      <ul className="sc-features">
        {FEATURES.map((feature) => (
          <Feature key={feature.title} {...feature} />
        ))}
      </ul>
      <h2 className="sc-heading-l">How to play</h2>
      <SummaryList rows={CONTROLS} />
    </div>
  </>
);
