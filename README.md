# Mundim

![Planetinhas coloridos no céu do fim da tarde](docs/capa.jpg)

Cada amigo é um mundim: um planetinha com casa, jardim e alguém morando nele, feito do que a pessoa gosta. Vocês conversam, ele floresce. Passa muito tempo, as flores murcham e o morador sente saudade. Um oi conserta tudo na hora.

**Abrir:** https://gabsferreira.github.io/da-um-oi/ (dá pra instalar no celular e funciona sem internet)

## O que ele faz
- Lembra há quanto tempo vocês não se falam, no ritmo que você combinou com cada pessoa.
- Sugere a mensagem, com assunto tirado dos gostos dela, e abre o WhatsApp.
- Guarda aniversários, ideias de presente, histórias e lembretes, e exporta tudo pro seu calendário.
- Os dados ficam só no aparelho de quem usa. Sem conta, sem servidor, sem anúncio.

## Mexer no código
Precisa só de Node. O app é uma página única, sem framework; o planeta é Three.js.

| Quero | Faço |
| --- | --- |
| Mudar telas e regras | edito `src/` e rodo `node build.mjs` |
| Mudar o planeta | edito `planeta/src/` e rodo `node planeta/build.mjs && node build.mjs` (na primeira vez, `npm install` dentro de `planeta/`) |
| Testar | `node --test` |

- `src/logic.js`: datas, lembretes, mensagens, calendário. `src/app.js`: as telas.
- `src/gostos.js`: cada gosto e o cantinho que ele vira. `planeta/src/cantinhos.js`: o desenho de cada cantinho.
- `docs/` é gerado: é o que o GitHub Pages publica.
- O que mudou em cada versão: [DIARIO.md](DIARIO.md).
