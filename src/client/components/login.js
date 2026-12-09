/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router";
import { ErrorMessage, GithubButton, TextField } from "./shared.js";

export const Login = (props) => {
  let navigate = useNavigate();
  const [searchParams] = useSearchParams();
  let [username, setUser] = useState("");
  let [password, setPass] = useState("");
  let [error, setError] = useState(
    searchParams.get("error") === "github" ? "GitHub login failed" : "",
  );

  const onSubmit = async (ev) => {
    ev.preventDefault();
    let res = await fetch("/v1/session", {
      body: JSON.stringify({
        username,
        password,
      }),
      method: "POST",
      credentials: "include",
      headers: {
        "content-type": "application/json",
      },
    });
    const data = await res.json();
    if (res.ok) {
      props.logIn(data.username);
      navigate(`/profile/${data.username}`);
    } else {
      setError(
        data.error === "unauthorized"
          ? "Your username or password is incorrect"
          : data.error,
      );
    }
  };

  useEffect(() => {
    document.getElementById("username").focus();
  }, []);

  return (
    <div className="sc-width-container sc-main-wrapper">
      <div className="sc-grid sc-grid--two-thirds">
        <div>
          <ErrorMessage msg={error} />
          <h1 className="sc-heading-xl">Log in</h1>
          <GithubButton>Log in with GitHub</GithubButton>
          <div className="sc-or">or use your ShrishCard account</div>
          <form onSubmit={onSubmit}>
            <TextField
              id="username"
              label="Username"
              autoComplete="username"
              value={username}
              onChange={(ev) => setUser(ev.target.value.toLowerCase())}
            />
            <TextField
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(ev) => setPass(ev.target.value)}
            />
            <button id="submitBtn" className="sc-button" type="submit">
              Log in
            </button>
          </form>
          <p className="sc-body">
            New here?{" "}
            <NavLink className="sc-link" to="/register">
              Create an account
            </NavLink>
          </p>
        </div>
      </div>
    </div>
  );
};
