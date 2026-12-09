/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { NavLink, useParams } from "react-router";
import { GravHash } from "./header.js";
import { GameList } from "./game-list.js";
import { ErrorMessage, SummaryList, displayName } from "./shared.js";

const ChangeLink = ({ show, field }) =>
  show ? (
    <NavLink className="sc-link" to="/edit">
      Change<span className="sc-visually-hidden"> {field}</span>
    </NavLink>
  ) : null;

const ProfileDetails = ({ user, isUser }) => {
  const rows = [
    ["Username", user.username],
    ["First name", user.first_name],
    ["Last name", user.last_name],
    ["City", user.city],
    ["Email address", user.primary_email],
  ];
  return (
    <SummaryList
      rows={rows.map(([key, value]) => [
        key,
        value,
        key !== "Username" && key !== "Email address" ? (
          <ChangeLink show={isUser} field={key.toLowerCase()} />
        ) : null,
      ])}
    />
  );
};

export const Profile = (props) => {
  const { username } = useParams();
  let [state, setState] = useState({
    username: "",
    first_name: "",
    last_name: "",
    primary_email: "",
    city: "",
    games: [],
    error: "",
  });

  useEffect(() => {
    fetch(`/v1/user/${username}`)
      .then((res) => res.json())
      .then((data) =>
        setState((prev) =>
          data.error ? { ...prev, error: data.error } : { ...data, error: "" },
        ),
      )
      .catch(() =>
        setState((prev) => ({ ...prev, error: "unable to load user" })),
      );
  }, [username]);

  // Is the logged-in user viewing their own profile
  const isUser = state.username !== "" && state.username === props.currentUser;
  return (
    <div className="sc-width-container sc-main-wrapper">
      <ErrorMessage msg={state.error} />
      <span className="sc-caption-l">
        {isUser ? "Your profile" : "Player profile"}
      </span>
      <div className="sc-profile-head">
        <img alt="" src={GravHash(state.primary_email, 200)} />
        <h1 className="sc-heading-xl">{displayName(state)}</h1>
      </div>
      <ProfileDetails user={state} isUser={isUser} />
      <GameList toCreateGame={isUser} games={state.games} />
    </div>
  );
};
