const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const gamesFile = path.join(__dirname, "games.json");

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const games = JSON.parse(fs.readFileSync(gamesFile, "utf8"));

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="pt">
  <head>
    <meta charset="utf-8">
    <title>${title}</title>
  </head>
  <body>
    <nav>
      <a href="/">Início</a> ·
      <a href="/jogos">Jogos</a> ·
    </nav>
    <h1>${title}</h1>
    ${body}
  </body>
</html>`;
}

