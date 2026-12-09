/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import crypto from "node:crypto";
import Joi from "joi";
import mongoose from "mongoose";

const GITHUB_API = "https://api.github.com";

const callbackSchema = Joi.object({
  code: Joi.string().required(),
  state: Joi.string().required(),
});

const callbackUrl = (req) =>
  `${req.protocol}://${req.get("host")}/auth/github/callback`;

const githubFetch = async (path, token) => {
  const res = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`GitHub ${path} responded ${res.status}`);
  return res.json();
};

const exchangeCode = async (code, redirectUri) => {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
  });
  const data = await res.json();
  if (!data.access_token)
    throw new Error(`token exchange failed: ${data.error || res.status}`);
  return data.access_token;
};

// Everything about a new account comes from GitHub; the user is never asked for anything
const fetchProfile = async (token) => {
  const [profile, emails] = await Promise.all([
    githubFetch("/user", token),
    githubFetch("/user/emails", token),
  ]);
  const primary =
    emails.find((e) => e.primary && e.verified) ||
    emails.find((e) => e.verified);
  const [first_name = "", ...rest] = (profile.name || "").split(" ");
  return {
    github_id: profile.id,
    login: profile.login,
    first_name,
    last_name: rest.join(" "),
    city: profile.location || "",
    primary_email: primary
      ? primary.email.toLowerCase()
      : `${profile.id}+${profile.login}@users.noreply.github.com`.toLowerCase(),
  };
};

export default (app) => {
  const User = mongoose.model("User");

  // GitHub logins may contain dashes and be up to 39 chars; ours are 4-16 alphanumerics
  const uniqueUsername = async (login) => {
    const cleaned = login
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 12);
    const base = cleaned.length >= 4 ? cleaned : `${cleaned}user`;
    let candidate = base;
    while (await User.exists({ username: candidate }))
      candidate = `${base}${crypto.randomInt(1000, 10000)}`;
    return candidate;
  };

  const findOrCreateUser = async (profile) => {
    const existing = await User.findOne({ github_id: profile.github_id });
    if (existing) return existing;
    // Link to a native account registered with the same verified email
    const byEmail = await User.findOne({
      primary_email: profile.primary_email,
    });
    if (byEmail) {
      byEmail.github_id = profile.github_id;
      return byEmail.save();
    }
    const { login, ...fields } = profile;
    const user = new User({ ...fields, username: await uniqueUsername(login) });
    return user.save();
  };

  /**
   * Start the GitHub OAuth flow
   */
  app.get("/auth/github", (req, res) => {
    if (!process.env.GITHUB_CLIENT_ID)
      return res.redirect("/login?error=github");
    req.session.oauthState = crypto.randomBytes(16).toString("hex");
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: callbackUrl(req),
      scope: "read:user user:email",
      state: req.session.oauthState,
    });
    res.redirect(`https://github.com/login/oauth/authorize?${params}`);
  });

  /**
   * GitHub redirects here after the user authorizes the app
   *
   * @param {req.query.code} One-time code to exchange for an access token
   * @param {req.query.state} Must match the value stored when the flow started
   */
  app.get("/auth/github/callback", async (req, res) => {
    let query;
    try {
      query = await callbackSchema.validateAsync(req.query, {
        stripUnknown: true,
      });
    } catch (err) {
      console.log(`GitHub.callback validation failure: ${err.message}`);
      return res.redirect("/login?error=github");
    }
    if (query.state !== req.session.oauthState) {
      console.log("GitHub.callback state mismatch");
      return res.redirect("/login?error=github");
    }

    try {
      const token = await exchangeCode(query.code, callbackUrl(req));
      const user = await findOrCreateUser(await fetchProfile(token));
      // Regenerate session when signing in to prevent fixation
      req.session.regenerate((err) => {
        if (err) return res.redirect("/login?error=github");
        req.session.user = user;
        res.redirect(`/profile/${user.username}`);
      });
    } catch (err) {
      console.log(`GitHub.callback failure: ${err.message}`);
      res.redirect("/login?error=github");
    }
  });
};
