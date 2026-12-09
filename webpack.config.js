/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import path from "node:path";
import url from "url";

const __dirname = url.fileURLToPath(new URL(".", import.meta.url));

// `npm run build` produces a minified production bundle; `npm run build:dev` keeps source maps
export default (env, argv) => ({
  context: path.join(__dirname, "/src/client"),
  entry: "./main.js",
  devtool: argv.mode === "production" ? false : "eval-source-map",
  output: {
    filename: "[name].js",
    path: path.resolve(__dirname, "public/js"),
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        // Babel picks dev or prod JSX transforms from its env name
        use: { loader: "babel-loader", options: { envName: argv.mode } },
      },
      {
        test: /\.css$/i,
        include: path.resolve(__dirname, "src"),
        use: ["style-loader", "css-loader", "postcss-loader"],
      },
    ],
  },
});
