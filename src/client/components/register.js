/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  ErrorMessage,
  GithubButton,
  ModalNotify,
  TextField,
} from "./shared.js";
import { validPassword, validUsername } from "../../shared/index.js";

const FIELDS = [
  {
    id: "username",
    label: "Username",
    hint: "4 to 16 letters or numbers",
    autoComplete: "username",
  },
  { id: "first_name", label: "First name", autoComplete: "given-name" },
  { id: "last_name", label: "Last name", autoComplete: "family-name" },
  { id: "city", label: "City", autoComplete: "address-level2" },
  {
    id: "primary_email",
    label: "Email address",
    type: "email",
    autoComplete: "email",
  },
  {
    id: "password",
    label: "Password",
    hint: "At least 8 characters, with upper and lower case letters, a number and one of @ ! # $ % ^",
    type: "password",
    autoComplete: "new-password",
  },
];

export const Register = () => {
  let navigate = useNavigate();
  let [state, setState] = useState({
    username: "",
    first_name: "",
    last_name: "",
    city: "",
    primary_email: "",
    password: "",
  });
  let [error, setError] = useState("");
  let [notify, setNotify] = useState("");

  useEffect(() => {
    document.getElementById("username").focus();
  }, []);

  const onChange = (ev) => {
    setError("");
    // Update from form and clear errors
    setState({
      ...state,
      [ev.target.name]: ev.target.value,
    });
    // Make sure the username is valid
    if (ev.target.name === "username") {
      let usernameInvalid = validUsername(ev.target.value);
      if (usernameInvalid) setError(usernameInvalid.error);
    }
    // Make sure password is valid
    else if (ev.target.name === "password") {
      let pwdInvalid = validPassword(ev.target.value);
      if (pwdInvalid) setError(pwdInvalid.error);
    }
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    // Only proceed if there are no errors
    if (error !== "") return;
    const res = await fetch("/v1/user", {
      method: "POST",
      body: JSON.stringify(state),
      credentials: "include",
      headers: {
        "content-type": "application/json",
      },
    });
    if (res.ok) {
      // Notify users
      setNotify(`${state.username} registered. You will now need to log in.`);
    } else {
      const err = await res.json();
      setError(err.error);
    }
  };

  return (
    <div className="sc-width-container sc-main-wrapper">
      {notify !== "" ? (
        <ModalNotify
          id="notification"
          msg={notify}
          onAccept={() => navigate("/login")}
        />
      ) : null}
      <div className="sc-grid sc-grid--two-thirds">
        <div>
          <ErrorMessage msg={error} />
          <h1 className="sc-heading-xl">Create an account</h1>
          <p className="sc-body">
            The quickest way is with GitHub. We'll take your username, name,
            city and email from your GitHub profile.
          </p>
          <GithubButton>Register with GitHub</GithubButton>
          <div className="sc-or">or fill in your details</div>
          <form onSubmit={onSubmit}>
            {FIELDS.map((field) => (
              <TextField
                key={field.id}
                {...field}
                value={state[field.id]}
                onChange={onChange}
              />
            ))}
            <button id="submitBtn" className="sc-button" type="submit">
              Create account
            </button>
          </form>
          <p className="sc-body">
            Already have an account?{" "}
            <NavLink className="sc-link" to="/login">
              Log in
            </NavLink>
          </p>
        </div>
      </div>
    </div>
  );
};
