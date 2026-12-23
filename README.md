# Dá um Oi (protótipo)

- Abrir: dois cliques em `docs/index.html`, ou https://gabsferreira.github.io/da-um-oi/.
- Mudar: edite os arquivos em `src/` e rode `node build.mjs`.
- Mudar o planeta: edite `planeta/src/` e rode `node planeta/build.mjs && node build.mjs` (na primeira vez, `npm install` dentro de `planeta/`).
- Testar: `node --test`.

`src/logic.js` tem as regras (datas, lembretes, mensagens, calendário). `src/app.js` tem as telas.
Os dados ficam só no navegador de quem usa.
