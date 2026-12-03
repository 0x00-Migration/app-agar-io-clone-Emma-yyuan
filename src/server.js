// Backend entry of the Agar.io clone for Dopame OS.
//
// The game server is upstream's src/server/server.js with patches/ applied, bundled
// with config.js and its npm dependencies (express, socket.io, sat) into
// ./vendor/agar-server.mjs by `bun scripts/build.mjs`. It listens on PORT, which the
// Dopame runtime turns into the app's private socket; the page connects to it with
// Socket.IO on the same origin.
import "./vendor/agar-server.mjs";