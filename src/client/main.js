/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";

import "./base.css";
import { Footer, Header } from "./components/header.js";
import { Landing } from "./components/landing.js";
import { Login } from "./components/login.js";
import { Logout } from "./components/logout.js";
import { Register } from "./components/register.js";
import { Profile } from "./components/profile.js";
import { Start } from "./components/start.js";
import { Results } from "./components/results.js";
import { Game } from "./components/game.js";
import { Edit } from "./components/edit.js";

const defaultUser = {
  username: "",
  first_name: "",
  last_name: "",
  primary_email: "",
  city: "",
  games: [],
};

/***
 * Only render children for a logged-in user, otherwise go to the login page
 */
const ReqUser = ({ user, children }) =>
  !user || user.username === "" ? (
    <Navigate to="/login" replace={true} />
  ) : (
    children
  );

/***
 * Is the user logged in or not
 */
const CheckRegister = ({ loggedIn, username }) =>
  loggedIn ? (
    <Navigate to={`/profile/${username}`} replace={true} />
  ) : (
    <Register />
  );

/***
 * Main application entry point
 */
const MyApp = () => {
  // If the user has logged in, grab info from localStorage
  const data = localStorage.getItem("user");
  let [state, setState] = useState(data ? JSON.parse(data) : defaultUser);

  // Helper to check if the user is logged in or not
  const loggedIn = () => {
    return state.username && state.primary_email;
  };

  // Helper to manage what happens when the user logs in
  const logIn = async (username) => {
    const response = await fetch(`/v1/user/${username}`);
    const user = await response.json();
    localStorage.setItem("user", JSON.stringify(user));
    setState(user);
  };

  // Helper for when a user logs out
  const logOut = () => {
    localStorage.removeItem("user");
    setState(defaultUser);
  };

  // The server session is the source of truth: it may have expired, or a GitHub login just finished
  useEffect(() => {
    fetch("/v1/session", { credentials: "include" })
      .then(async (res) => {
        if (res.status === 200) await logIn((await res.json()).username);
        else logOut();
      })
      .catch(logOut);
  }, []);

  return (
    <BrowserRouter>
      <div className="sc-page">
        <a className="sc-skip-link sc-link" href="#main-content">
          Skip to main content
        </a>
        <Header user={state} />
        <main className="sc-main" id="main-content">
          <Routes>
            <Route index element={<Landing user={state} />} />
            <Route path="/login" element={<Login logIn={logIn} />} />
            <Route path="/logout" element={<Logout logOut={logOut} />} />
            <Route
              path="/register"
              element={
                <CheckRegister
                  loggedIn={loggedIn()}
                  username={state.username}
                />
              }
            />
            <Route
              path="/profile/:username"
              element={<Profile currentUser={state.username} />}
            />
            <Route
              path="/edit"
              element={
                <ReqUser user={state}>
                  <Edit key={state.username} user={state} onSaved={logIn} />
                </ReqUser>
              }
            />
            <Route
              path="/start"
              element={
                <ReqUser user={state}>
                  <Start />
                </ReqUser>
              }
            />
            <Route path="/game/:id" element={<Game user={state} />} />
            <Route path="/results/:id" element={<Results />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
};

const root = createRoot(document.getElementById("mainDiv"));
root.render(<MyApp />);
