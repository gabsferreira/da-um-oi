const test = require('node:test');
const assert = require('node:assert/strict');
const Contatos = require('../src/contatos.js');
const vcf = (...rows) => ['BEGIN:VCARD', 'VERSION:3.0', ...rows, 'END:VCARD', ''].join('\r\n');

test('lê contato do iPhone: celular na frente, ano escondido e nome com vírgula', () => {
  const [a, b] = Contatos.read(vcf('PRODID:-//Apple Inc.//iPhone OS 18.0//EN', 'N:Teste;Duda;;;', 'FN:Duda Teste', 'item1.TEL;type=HOME;type=VOICE:(11) 3333-4444', 'item1.X-ABLabel:casa', 'TEL;type=CELL;type=VOICE;type=pref:(11) 99999-0000', 'BDAY;X-APPLE-OMIT-YEAR=1604;value=date:1604-02-29')
    + vcf('N:Inventada;Ana;;;', 'FN:Ana Inventada\\, vizinha', 'TEL;type=CELL;waid=5511988887777:+55 11 98888-7777', 'BDAY;value=date:1990-05-12'));
  assert.deepEqual(a, { name: 'Ana Inventada, vizinha', phone: '+5511988887777', birthday: { d: 12, m: 5, y: 1990 } });
  assert.deepEqual(b, { name: 'Duda Teste', phone: '(11) 99999-0000', birthday: { d: 29, m: 2, y: null } });
});

test('lê contato do Android e o jeito antigo com letras codificadas', () => {
  const old = ['BEGIN:VCARD', 'VERSION:2.1', 'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=4A=6F=C3=A3=6F;=5A=C3=A9;;;', 'FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=5A=C3=A9=20=', '=4A=6F=C3=A3=6F', 'TEL;CELL;PREF:11977776666', 'BDAY:--0314', 'END:VCARD'].join('\n');
  assert.deepEqual(Contatos.read(old), [{ name: 'Zé João', phone: '11977776666', birthday: { d: 14, m: 3, y: null } }]);
  assert.deepEqual(Contatos.read(vcf('FN:Lia', 'BDAY:19881130T000000Z'))[0].birthday, { d: 30, m: 11, y: 1988 });
  assert.deepEqual(Contatos.read(vcf('FN:Lia', 'BDAY:--12-24'))[0].birthday, { d: 24, m: 12, y: null });
  assert.equal(Contatos.read(vcf('N:Solta;Bel;Maria;;'))[0].name, 'Bel Maria Solta');
  assert.equal(Contatos.read(vcf('FN:Tel', 'TEL;VALUE=uri:tel:+55-11-96666-5555'))[0].phone, '+55-11-96666-5555');
});

test('pula foto, número solto e data que não existe', () => {
  const list = Contatos.read(vcf('FN:Foto Grande', 'PHOTO;ENCODING=b;TYPE=JPEG:/9j/4AAQSkZJRg', ' ABCDEF:GHIJ', ' BDAY:1990-01-01', 'TEL:123', 'BDAY:1990-13-40') + vcf('FN:+55 11 90000-0000', 'TEL:+5511900000000') + vcf('FN:alguem@exemplo.test') + vcf('TEL:11900001111'));
  assert.deepEqual(list, [{ name: 'Foto Grande', phone: '', birthday: null }]);
  assert.deepEqual(Contatos.read('qualquer outra coisa'), []);
});

test('linha dobrada no meio do nome volta a ser uma só, e contato repetido vira um', () => {
  const list = Contatos.read(vcf('FN:Nome bem compri', ' do de Teste') + vcf('FN:Zeca', 'TEL:11955554444') + vcf('FN:zéca', 'BDAY:2001-07-08'));
  assert.deepEqual(list, [{ name: 'Nome bem comprido de Teste', phone: '', birthday: null }, { name: 'Zeca', phone: '11955554444', birthday: { d: 8, m: 7, y: 2001 } }]);
});

test('quem já está no céu só ganha o que faltava', () => {
  const people = [{ id: 'a', name: 'Zé', phone: '(11) 95555-4444', birthday: null }, { id: 'b', name: 'Bia Teste', phone: '', birthday: { d: 1, m: 1, y: null } }];
  const list = Contatos.meet([{ name: 'Bia Teste', phone: '11911112222', birthday: { d: 2, m: 2, y: null } }, { name: 'José da Feira', phone: '+55 11 95555 4444', birthday: { d: 3, m: 3, y: 1980 } }, { name: 'Nova', phone: '', birthday: null }], people);
  assert.deepEqual(list.map(c => [c.known, c.gains]), [['b', ['número']], ['a', ['aniversário']], [null, []]]);
});

test('arquivo em alfabeto antigo não quebra os acentos', () => {
  const text = vcf('FN:João'), old = Uint8Array.from([...text].map(c => c.charCodeAt(0)));
  assert.equal(Contatos.read(Contatos.decode(old))[0].name, 'João');
  assert.equal(Contatos.read(Contatos.decode(new TextEncoder().encode(text)))[0].name, 'João');
});
