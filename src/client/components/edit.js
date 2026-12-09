/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { ErrorMessage, TextField } from "./shared.js";

const FIELDS = [
  { id: "first_name", label: "First name", autoComplete: "given-name" },
  { id: "last_name", label: "Last name", autoComplete: "family-name" },
  { id: "city", label: "City", autoComplete: "address-level2" },
];

export const Edit = ({ user, onSaved }) => {
  const navigate = useNavigate();
  const [state, setState] = useState({
    first_name: user.first_name,
    last_name: user.last_name,
    city: user.city,
  });
  const [error, setError] = useState("");

  const onChange = (ev) =>
    setState({ ...state, [ev.target.name]: ev.target.value });

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const res = await fetch("/v1/user", {
      method: "PUT",
      body: JSON.stringify(state),
      credentials: "include",
      headers: { "content-type": "application/json" },
    });
    if (res.ok) {
      await onSaved(user.username);
      navigate(`/profile/${user.username}`);
    } else {
      const err = await res.json();
      setError(err.error);
    }
  };

  return (
    <div className="sc-width-container sc-main-wrapper">
      <div className="sc-grid sc-grid--two-thirds">
        <div>
          <ErrorMessage msg={error} />
          <span className="sc-caption-l">{user.username}</span>
          <h1 className="sc-heading-xl">Edit your profile</h1>
          <form onSubmit={onSubmit}>
            {FIELDS.map((field) => (
              <TextField
                key={field.id}
                {...field}
                value={state[field.id]}
                onChange={onChange}
              />
            ))}
            <div className="sc-button-group">
              <button className="sc-button" type="submit">
                Save changes
              </button>
              <NavLink
                className="sc-link sc-body"
                to={`/profile/${user.username}`}
              >
                Cancel
              </NavLink>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
