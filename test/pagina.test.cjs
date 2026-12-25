const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
// Uma etiqueta de script fechada antes da hora derruba o app inteiro, e os testes de cada módulo nem percebem.
test('nenhum pedaço de código vaza pra tela', () => {
  for (const file of ['src/index.html', 'docs/index.html']) {
    const page = fs.readFileSync(`${__dirname}/../${file}`, 'utf8'), seen = page.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, '');
    assert.equal((page.match(/<script\b/g) || []).length, (page.match(/<\/script>/g) || []).length, file);
    assert.doesNotMatch(seen, /module\.exports|=>|\/\*[A-Z]+\*\/(?!<)/, file);
  }
});

test('tela que quebra explica o que houve, em vez de ficar em branco', () => {
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/app.js'), 'utf8');
  assert.match(app, /html = null; \}\n\s+main\.innerHTML = html \?\? viewOops\(\);/);
});
