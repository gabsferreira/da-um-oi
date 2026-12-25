const test = require('node:test');
const assert = require('node:assert/strict');
const Guarda = require('../src/guarda.js');
const Oi = require('../src/logic.js');

test('junta título, texto e link sem repetir', () => {
  assert.equal(Guarda.join({ title: 'Caneca de gato', text: 'Caneca de gato https://loja.com/caneca' }), 'Caneca de gato https://loja.com/caneca');
  assert.equal(Guarda.join({ title: 'Caneca', text: 'Olha essa Caneca azul', link: 'https://loja.com/a' }), 'Olha essa Caneca azul https://loja.com/a');
  assert.equal(Guarda.join({ title: 'Olha essa caneca azul', text: 'caneca' }), 'Olha essa caneca azul');
  assert.equal(Guarda.join({ text: 'https://loja.com/a', link: 'https://loja.com/a' }), 'https://loja.com/a');
  assert.equal(Guarda.join({ title: null, text: '  linha um\n\nlinha dois ' }), 'linha um linha dois');
  assert.equal(Guarda.join({}), '');
});

test('lê o endereço que chega do celular, e só ele', () => {
  assert.equal(Guarda.from('?titulo=Caneca&texto=https%3A%2F%2Floja.com%2Fa%3Fcor%3Dazul'), 'Caneca https://loja.com/a?cor=azul');
  assert.equal(Guarda.from('?texto=oi+oi'), 'oi oi'); assert.equal(Guarda.from('?texto='), '');
  assert.equal(Guarda.from(''), null); assert.equal(Guarda.from('?a=1'), null);
});

test('limpa rastreador do link e deixa o resto igual', () => {
  assert.equal(Guarda.tidy('https://loja.com/p?utm_source=x&cor=azul&fbclid=123'), 'https://loja.com/p?cor=azul');
  assert.equal(Guarda.tidy('https://youtu.be/abc?si=zzz'), 'https://youtu.be/abc');
  assert.equal(Guarda.tidy('https://loja.com/p?q=a%20b'), 'https://loja.com/p?q=a%20b', 'sem rastreador, nem encosta');
  const big = `https://loja.com/p?x=${'a'.repeat(300)}`; assert.equal(Guarda.tidy(big, 200), 'https://loja.com/p');
  assert.equal(Guarda.tidy(`https://loja.com/${'a'.repeat(300)}`, 200), '', 'link que não cabe fica de fora, nunca pela metade');
});

test('cabe no campo sem quebrar o link, e a limpeza dos dados não corta nada', () => {
  const link = 'https://loja.com/caneca-de-gatinho-azul', long = `${'Caneca linda de gatinho '.repeat(60)}${link}`, out = Guarda.fit(long, 'gift');
  assert.ok(out.length <= Guarda.MAX.gift && out.endsWith(` ${link}`) && out.includes('…'), out);
  assert.equal(Oi.cleanPerson({ name: 'A', gifts: [{ text: out }] }).gifts[0].text, out);
  assert.equal(Guarda.fit('Caneca https://loja.com/a', 'gift'), 'Caneca https://loja.com/a');
  const note = Guarda.fit('x '.repeat(900), 'note'); assert.ok(note.length <= 1000); assert.equal(Oi.cleanPerson({ name: 'A', notes: [{ text: note, date: '2026-01-01' }] }).notes[0].text, note);
  assert.equal(Guarda.fit('cerâmica, café https://loja.com/a', 'like'), 'cerâmica, café'); assert.equal(Guarda.fit('https://loja.com/a', 'like'), '');
});

test('adivinha a pessoa só quando não tem dúvida', () => {
  const people = [{ id: 'a', name: 'Bia Souza' }, { id: 'b', name: 'Téo' }, { id: 'c', name: 'Bia Lima' }, { id: 'd', name: 'Jô' }];
  assert.equal(Guarda.who('o teo ia amar isso', people), 'b'); assert.equal(Guarda.who('pra Bia', people), null);
  assert.equal(Guarda.who('teorema', people), null); assert.equal(Guarda.who('jo', people), null, 'nome de duas letras confunde');
  assert.equal(Guarda.who('https://teo.com/teo', people), null, 'nome dentro do link não vale');
});

test('adivinha o que é', () => {
  assert.equal(Guarda.kind('Caneca https://loja.com/a'), 'gift'); assert.equal(Guarda.kind(''), 'gift');
  assert.equal(Guarda.kind('ama pistache'), 'like'); assert.equal(Guarda.kind('A Bia gosta muito de vinil'), 'like'); assert.equal(Guarda.kind('Alergia a camarão'), 'note'); assert.equal(Guarda.kind('amanhã tem prova'), 'note');
  assert.equal(Guarda.fit('Bia adora pão de queijo, vinil', 'like'), 'pão de queijo, vinil'); assert.equal(Guarda.fit('ama pistache', 'like'), 'pistache'); assert.equal(Guarda.fit('amarelo', 'like'), 'amarelo');
});

test('link comprido de loja cabe inteiro, e aparece com o nome da coisa', () => {
  const link = `https://loja.com/caneca-de-gatinho-azul?cor=${'a'.repeat(400)}`;
  assert.equal(Oi.cleanPerson({ name: 'A', gifts: [{ text: Guarda.fit(link, 'gift') }] }).gifts[0].text, link);
  const says = { 'https://www.amazon.com.br/Caneca-Cer%C3%A2mica-Gatinho-350ml/dp/B0C1234XYZ/ref=sr_1_1': 'Caneca cerâmica gatinho (amazon.com.br)', 'https://produto.mercadolivre.com.br/MLB-1234567890-caneca-de-gatinho-_JM': 'Caneca de gatinho (produto.mercadolivre.com.br)', 'https://shopee.com.br/Kit-Argila-Para-Modelar-i.123456.987654': 'Kit argila para modelar (shopee.com.br)',
    'https://youtu.be/abc': 'youtu.be', 'https://www.instagram.com/p/C1abcDef/': 'instagram.com', 'https://loja.com/%E0%A4%A': 'loja.com', 'https://loja.com/produtos/': 'loja.com' };
  for (const [url, name] of Object.entries(says)) assert.equal(Guarda.label(url, true), name);
  assert.equal(Guarda.label(link, false), 'loja.com', 'no meio de um texto, só o site');
});
