/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";

/**
 * Error summary box shown at the top of a page; renders nothing without a message
 */
export const ErrorMessage = ({ msg = "" }) =>
  msg ? (
    <div className="sc-error-summary" role="alert">
      <h2>There is a problem</h2>
      <p>{msg}</p>
    </div>
  ) : null;

/**
 * Modal message. Pass onAccept for a single Ok button, or buttons as children.
 */
export const ModalNotify = ({ msg = "", onAccept, children, ...props }) => (
  <div className="sc-modal" {...props}>
    <div className="sc-modal__box" role="dialog" aria-modal="true">
      <p className="sc-heading-m">{msg}</p>
      <div className="sc-button-group">
        {onAccept ? (
          <button className="sc-button" onClick={onAccept}>
            Ok
          </button>
        ) : null}
        {children}
      </div>
    </div>
  </div>
);

/**
 * Labelled text input in the standard form-group layout
 */
export const TextField = ({ id, label, hint, ...inputProps }) => (
  <div className="sc-form-group">
    <label className="sc-label" htmlFor={id}>
      {label}
    </label>
    {hint ? <div className="sc-hint">{hint}</div> : null}
    <input className="sc-input" id={id} name={id} {...inputProps} />
  </div>
);

/**
 * Key/value rows, e.g. [["Username", "shrish"]], with an optional action per row
 */
export const SummaryList = ({ rows }) => (
  <dl className="sc-summary-list">
    {rows.map(([key, value, action]) => (
      <div className="sc-summary-list__row" key={key}>
        <dt className="sc-summary-list__key">{key}</dt>
        <dd className="sc-summary-list__value">{value}</dd>
        {action ? <dd className="sc-summary-list__value">{action}</dd> : null}
      </div>
    ))}
  </dl>
);

const GITHUB_MARK =
  "M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z";

// A plain link (not a router link): the server starts the GitHub OAuth redirect
export const GithubButton = ({ children }) => (
  <a className="sc-button sc-button--github" href="/auth/github">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={GITHUB_MARK} />
    </svg>
    {children}
  </a>
);

export const displayName = (user) =>
  [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;
