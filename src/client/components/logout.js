/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import { useEffect } from "react";
import { useNavigate } from "react-router";

export const Logout = ({ logOut }) => {
  let navigate = useNavigate();
  useEffect(() => {
    // End the server session, then clear local user data and go to login
    fetch("/v1/session", { method: "DELETE", credentials: "include" }).finally(
      () => {
        logOut();
        navigate("/login");
      },
    );
  }, []);
  return null;
};
