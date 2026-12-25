# Guia do Mundim

Pra quem vai mexer aqui, inclusive você daqui a seis meses. Primeiro o jeito do app, depois as receitas pra crescer sem quebrar.

## O jeito do Mundim

Cada amigo é um mundo pequeno. O app existe pra aproximar, nunca pra cobrar. Quando bater dúvida, estas regras decidem:

1. **Um oi conserta tudo, na hora.** Nada morre pra sempre e nenhum castigo fica acumulado.
2. **Sem culpa.** Saudade é o tom mais triste que existe. Nada de "atrasado", contagem vermelha, sequência perdida ou ranking de amigos.
3. **Sem dever de casa.** Figurinha que falta não tem número. O álbum dá uma pista de cada vez e pronto.
4. **O que é da pessoa fica com a pessoa.** Tudo mora no aparelho. Nada de conta, servidor, rastreador ou pedido escondido pra internet.
5. **Quem manda a mensagem é gente.** O app escreve uma ideia e abre o WhatsApp. Enviar é sempre com a pessoa.
6. **O gosto do amigo vem primeiro.** Novidade boa usa o que já foi contado sobre ele. Se serve igual pra todo mundo, provavelmente dá pra caprichar mais.

### Como a gente escreve

- Português do Brasil falado: "pra", "tá", "bora". Frase curta. Sem travessão.
- Nome da pessoa em vez de "contato" ou "usuário". Como não dá pra saber o gênero, a frase foge dele: "Bia tá com saudade", e não "Bia está cansada".
- Botão diz o que acontece: "Mandar um oi", "Guardar cápsula".
- Erro diz o que houve e o que fazer. Sem bronca e sem código.
- Fala do morador cabe num balãozinho: menos de 40 letras. Pedido dele, até 36.

| Em vez de | Escreva |
| --- | --- |
| Você está há 47 dias sem falar com Caio! | Faz um tempinho. Um oi abre o sol na hora. |
| Contato excluído com sucesso | Caio saiu da lista |
| Faltam 12 figurinhas | Tem risada que chega inteirinha numa ligação. |

### Como a gente desenha

- **Atmosfera:** fim de tarde que vira noite. Céu em camadas, nuvem fofa, luz quente saindo da janela. Tudo arredondado, nada pontudo.
- **Letra:** Fredoka nos títulos e botões, letra do aparelho no texto corrido.
- **Cores do app:** ficam no topo de `src/style.css`, com par claro e escuro. Use as variáveis (`--go`, `--ink`, `--soft`, `--sun`, `--guava`), nunca a cor solta.
- **Cor de fundo do planeta:** cada pessoa tem a sua e ela não muda.
- **Movimento:** devagar, com um quicadinho no fim. Quem pede menos movimento no aparelho recebe a cena parada e completa.
- **Som:** começa desligado, sempre.
- **Toque:** botão com pelo menos 44 pixels. Tudo que dá pra tocar no planeta também precisa funcionar pelo teclado ou por um botão comum.

### O humor do planeta

`freshness`, em `planeta/src/receita.js`, vai de 1 (acabaram de se falar) a 0 (faz muito tempo). Tudo no planeta olha pra ela.

| freshness | O que se vê |
| --- | --- |
| 0,8 ou mais | Jardim florido, morador contente |
| de 0,42 a 0,8 | Flores caindo um pouco, bate uma saudade |
| menos de 0,42 | Flores murchas, morador tristinho, só afazer sossegado |

O ritmo combinado com cada amigo é que diz o que é "muito tempo". Quem se fala uma vez por mês não murcha em uma semana.

## Mapa da casa

| Pasta | O que mora lá |
| --- | --- |
| `src/` | As telas e as regras. Um arquivo por assunto, cada um vira um nome global (`gostos.js` vira `Gostos`) |
| `planeta/src/` | Tudo que é 3D: planeta, casa, morador, bichos, enfeites |
| `test/` | Os testes. Rodam sem navegador |
| `ferramentas/` | A oficina de teste e o gerador da capa |
| `docs/` | Gerado. É o que vai pro ar. **Não edite aqui** |

O caminho de sempre:

```sh
npm install --prefix planeta   # só na primeira vez
node planeta/build.mjs         # se mexeu no 3D
node build.mjs                 # junta tudo em docs/
node --test                    # confere
```

Sem o `npm install`, o `node build.mjs` ainda monta a página, só que sem encolher. O planeta precisa dele.

### Testar vendo

```sh
node ferramentas/oficina.mjs
```

Abre uma cópia em `http://127.0.0.1:18950/`, com dados separados do app de verdade e visível só neste computador. Rode de novo depois de cada build. No console da página:

- `window.__force = 'pipa'` faz o morador escolher sempre esse afazer. Os nomes estão em `planeta/src/rotina.js`.
- `Oi.today = () => '2027-06-24'` e depois trocar de tela mostra o app em outro dia. É assim que se vê uma festa antes da hora.

Antes de publicar, olhe em 320 e 390 de largura, no computador, no claro e no escuro, com o céu vazio, com uma pessoa só e com um nome bem comprido.

## Receitas

Os testes reclamam se faltar um pedaço na maioria delas, então dá pra ir seguindo o que eles pedem.

### Um gosto novo

1. `src/gostos.js`, em `LIST`: chave, figurinha, nome do lugar, palavras que ativam e pelo menos dois assuntos. **A ordem importa:** ganha o primeiro que combina com o texto.
2. No mesmo arquivo, em `GIFTS`: ideias de presente desse gosto.
3. `planeta/src/cantinhos.js`: o desenho do lugar, num raio de 0,28, com uma coisa que se mexe.
4. `src/vontades.js`, em `TASTE`: dois pedidos que o morador faz.
5. `src/gazeta.js`, em `ADS`: um classificado.
6. `src/carta.js`, em `NEWS`: duas novidades pra cartinha da semana.
7. `planeta/src/rotina.js`, se combinar: a chave em `fan` dos afazeres e em `SUITS`, que diz a hora em que ele chama mais.

### Um afazer do morador

1. `planeta/src/rotina.js`: entra em `CHORES` (quintal) ou `ROOM` (casa) com horas, gesto, figurinha, lugar e texto. `calm: true` se também serve pra dia de saudade.
2. `planeta/src/ator.js`: o gesto, se for novo. `held` é o instante congelado pra quem pede menos movimento, então escolha um que conte a história sozinho.
3. `planeta/src/afazeres.js`: o que ele segura (`TOOLS`) ou o que aparece em volta (`createStage`). Sombra e fumacinha da casa ficam em `serao.js`.
4. `planeta/src/falas.js`: o que ele diz no meio do afazer.

### Um bicho novo

`src/bichos.js` em `KINDS` (nome, cor de fábrica, apelidos pra busca), `planeta/src/bichinhos.js` em `PETS` (o corpo) e `MOVES` (rabo, asa, o que mexe sozinho), `planeta/src/falas.js` (o que ele faz) `src/gazeta.js` em `PETS` (o que ele apronta no jornal) e `src/carta.js` em `PETS` (duas frases sobre ele na cartinha).

### Uma festa do ano

1. `src/festas.js`: entra em `ALL`, na conta de datas em `of` e nos votos em `WISHES`.
2. `planeta/src/enfeites.js`: o quintal enfeitado e o chapéu do morador.
3. `src/vontades.js` em `FEAST` e `planeta/src/falas.js` em `DECOR`.
4. `src/carta.js`, em `FEAST`: três jeitos de contar a festa na cartinha, pra não chegar a mesma frase de todo mundo.
5. `src/album.js`: a figurinha, na página `festas`.
6. `src/postal.js` e `src/turma.js`, em `FEASTS`: a frase do postal de uma pessoa e a do postal da turma.
7. Se for festa de mandar cartinha, `src/correio.js` em `KINDS`. As outras não precisam.

### Uma cidade

`src/fuso.js`, em `REGIONS`: `[chave, nomes que a busca acha, 'em Lugar', fuso]`. O fuso é o nome oficial, tipo `Europe/Lisbon`. O aparelho cuida do horário de verão.

### Uma figurinha do álbum

`src/album.js`: em `PAGES`, `[chave, nome, pista, história]`, e o desenho em `ART`, num quadrado de 64 por 64 com as cores e ajudantes que já estão lá. As de segredo são coladas com `discover('chave')` no `src/app.js`, na hora em que a coisa acontece. A pista convida, não cobra.

### Uma carona de festa

`src/carona.js`, em `of`: qual desenho passa em qual data (`treno` na semana do Natal, `balao` nas outras festas). O desenho fica em `RIDES`, no `src/app.js`. O presente sempre sai do que já foi anotado: nada é inventado. Se não tem nada, vai um abraço.

### Uma pergunta do terreninho

`src/terreno.js`, em `ASKS`: a chave, o ícone, o nome, a pergunta (começa com minúscula, porque entra no meio da frase), os cantinhos que já respondem (`kinds`), os palpites (`picks`) e o começo de frase pra resposta que o Mundim não conhece (`pre`): "feijoada" vira "comer feijoada". Um teste confere se cada palpite responde mesmo a pergunta.

### O postal da turma

`src/turma.js`: `ROWS` diz quantos planetas vão em cada fileira, `SKIES` tem os quatro céus e `ALWAYS` as frases de todo dia. Os testes conferem que ninguém encosta no vizinho, no carimbo ou nas nuvens. A moldura, o carimbo e as nuvens são os mesmos do `src/postal.js`.

### Uma ideia da estrelinha

`src/estrela.js`, em `IDEAS`: `[chave, ícone, título, como fazer, frases]`. As frases recebem o nome da pessoa e só dizem o que o próprio gesto torna verdade, porque vão com a sua assinatura. A ordem do baralho se arruma sozinha.

### Um potinho

`src/potinhos.js`, em `KINDS`: a chave, o ícone, quais conversas contam (`of`), em quantos dias ele chega no fundinho (`span`) e as frases. A cor fica em `INKS`, no `src/app.js`. Todo potinho enche de uma vez e nunca seca: ele convida, não dá nota.

### Um nome de mundim

`src/batismo.js`: `OF` dá um sobrenome de lugar pra cada gosto ("do Café", "da Lua") e `LAND` tem os começos ("Vila", "Serra"). Criou um gosto novo? Ele precisa de um sobrenome aqui, e o teste avisa se faltar. O nome fica em `world`, na pessoa, e é opcional.

### Uma linha de "Tudo que dá pra fazer"

`src/mapa.js`, em `PARTS`: chave, emoji, nome, uma frase curta e o destino. O destino pode ser uma tela (`#/ano`), uma tela com um ponto pra piscar (`#/pessoas|.topics`), um botão do app (`act:gang`) ou a página da pessoa (`@/casa` pra uma tela dela, `@.pots` pra um pedaço). Se a coisa só existe às vezes, diga do que ela precisa (`3d`, `correio` ou `turma`) e a linha some quando não dá. O nome é o mesmo que a coisa tem quando você chega lá, e diz o que ela faz. O teste confere se o destino existe. Fez uma tela nova? Ela merece uma linha aqui.

### Uma gaveta

Coisa que se usa de vez em quando não fica aberta na página: vai numa gaveta. `fold('chave', html, 'resumo', aberta)` no `src/app.js` transforma uma `<section>` com `<h2>` em gaveta. O resumo conta o que tem dentro sem precisar abrir. A última parte só vale quando a coisa pede atenção agora. Atalho novo no Hoje entra em `Gaveta.outings`, dizendo a partir de quantos amigos faz sentido.

### Uma tela nova

No `src/app.js`: o endereço em `PAGES`, a função que desenha a tela, a escolha dela onde o `main` é montado, a aba que fica acesa e o `document.title`. Botão usa `data-act="nome"` e o nome entra em `actions`. Um teste avisa se tiver botão sem ação ou ação repetida.

Arquivo novo em `src/` precisa de duas linhas: a marca `/*NOME*/` em `src/index.html` e a troca dela em `build.mjs`. Em `planeta/src/` basta importar.

## Cuidados

- **Não troque estes nomes**, mesmo que ainda digam "da-um-oi": a chave `da-um-oi` do armazenamento, o `@da-um-oi` do calendário, o começo `da-um-oi-` das cópias offline e o nome do arquivo de cópia. São eles que mantêm os amigos já salvos no celular, os lembretes já exportados e as cópias antigas funcionando.
- **Campo novo na ficha** é sempre opcional e passa por `cleanPerson`, em `src/logic.js`. Cópia antiga abre no app novo.
- **Texto que alguém digitou** passa por `esc()` antes de virar tela. Convite e cópia vêm de fora: tudo que chega é conferido campo por campo.
- **O fundo do planeta é transparente.** Brilho e poça de luz não podem escrever na transparência, senão aparece uma mancha no céu.
- **Repositório público:** nada de nome, telefone ou foto de amigo de verdade em teste, exemplo ou captura.

## Ícone e capa

- **Ícone:** o desenho é `src/icone.svg`. Mudou? Exporte de novo `icon-180.png`, `icon-192.png` e `icon-512.png` em `src/`, sem fundo transparente e com folga nas bordas, porque o Android recorta em círculo.
- **Capa** (a imagem que aparece quando alguém manda o link), feita com planetas de verdade:
  1. `node ferramentas/oficina.mjs` e abra o endereço que ele mostrar.
  2. No console da página, carregue o gerador e chame:

     ```js
     const s = document.createElement('script'); s.src = 'capa-oficina.js'; s.onload = () => __capa().then(console.log); document.head.append(s);
     ```
  3. A imagem cai na pasta que aparece no terminal, em `imagens/capa.jpg`. Copie pra `src/capa.jpg` e rode `node build.mjs`.

## Publicar

`docs/` no ramo `main` é o que está no ar. Cada versão publicada ganha uma marca (`v36`, `v37`) e uma entrada no topo do [DIARIO.md](DIARIO.md): o que mudou, por quê e como foi conferido, inclusive o que **não** deu pra conferir. O celular pega a versão nova na próxima vez que abrir com internet.
