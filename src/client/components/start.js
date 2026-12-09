/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ErrorMessage } from "./shared.js";

const GAME_OPTIONS = [
  "klondike",
  "pyramid",
  "canfield",
  "golf",
  "yukon",
  "hearts",
].map((game) => ({
  value: game,
  label: game[0].toUpperCase() + game.slice(1),
}));

const DRAW_OPTIONS = [
  { value: "Draw 1", label: "Draw 1", hint: "Turn over one card at a time" },
  { value: "Draw 3", label: "Draw 3", hint: "Turn over three cards: harder" },
];

// There is only one card back, but the API (and its provided tests) still require a colour
const CARD_COLOR = "red";

const Radios = ({ legend, name, options, value, onChange, disabled }) => (
  <fieldset className="sc-fieldset" disabled={disabled}>
    <legend className="sc-fieldset__legend">{legend}</legend>
    {options.map((option) => (
      <div className="sc-radios__item" key={option.value}>
        <input
          className="sc-radios__input"
          type="radio"
          id={`${name}-${option.value}`}
          name={name}
          value={option.value}
          checked={value === option.value}
          onChange={onChange}
        />
        <label className="sc-radios__label" htmlFor={`${name}-${option.value}`}>
          {option.label}
          {option.hint ? (
            <span className="sc-radios__hint">{option.hint}</span>
          ) : null}
        </label>
      </div>
    ))}
  </fieldset>
);

export const Start = () => {
  let navigate = useNavigate();
  let [state, setState] = useState({ game: "klondike", draw: "Draw 1" });
  let [error, setError] = useState("");

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const response = await fetch("/v1/game", {
      body: JSON.stringify({ ...state, color: CARD_COLOR }),
      method: "POST",
      credentials: "include",
      headers: {
        "content-type": "application/json",
      },
    });
    const data = await response.json();
    if (response.ok) {
      navigate(`/game/${data.id}`);
    } else {
      setError(data.error);
    }
  };

  const onChange = (ev) =>
    setState({
      ...state,
      [ev.target.name]: ev.target.value,
    });

  return (
    <div className="sc-width-container sc-main-wrapper">
      <div className="sc-grid sc-grid--two-thirds">
        <form onSubmit={onSubmit}>
          <ErrorMessage msg={error} />
          <h1 className="sc-heading-xl">Start a new game</h1>
          <Radios
            legend="Which game do you want to play?"
            name="game"
            options={GAME_OPTIONS}
            value={state.game}
            onChange={onChange}
          />
          <Radios
            legend="How many cards do you want to draw?"
            name="draw"
            options={DRAW_OPTIONS}
            value={state.draw}
            onChange={onChange}
            disabled={state.game === "hearts"}
          />
          <button id="startBtn" className="sc-button" type="submit">
            Start game
          </button>
        </form>
      </div>
    </div>
  );
};

export default Start;
