/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import { NavLink } from "react-router";
import md5 from "md5";
import { displayName } from "./shared.js";

/**
 * @return {string}
 */
export function GravHash(email, size) {
  let hash = email && email.replace(/^\s+/, "").replace(/\s+$/, "");
  hash = hash && hash.toLowerCase();
  hash = hash && md5(hash);
  return `https://www.gravatar.com/avatar/${hash}?size=${size}`;
}

const UserNav = ({ user }) => (
  <>
    <NavLink to="/start">New game</NavLink>
    <span className="sc-header__divider" aria-hidden="true" />
    <NavLink className="sc-header__user" to={`/profile/${user.username}`}>
      <img alt="" src={GravHash(user.primary_email, 60)} />
      {displayName(user)}
    </NavLink>
    <NavLink to="/logout">Log out</NavLink>
  </>
);

const GuestNav = () => (
  <>
    <NavLink id="loginLink" to="/login">
      Log in
    </NavLink>
    <NavLink id="regLink" to="/register">
      Create an account
    </NavLink>
  </>
);

export const Header = ({ user }) => (
  <header className="sc-header">
    <div className="sc-width-container sc-header__inner">
      <NavLink to="/" className="sc-header__logo">
        ShrishCard
      </NavLink>
      <nav className="sc-header__nav" aria-label="Account">
        {user.username ? <UserNav user={user} /> : <GuestNav />}
      </nav>
    </div>
  </header>
);

export const Footer = () => <footer className="sc-footer" />;
