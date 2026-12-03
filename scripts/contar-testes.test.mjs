// Testes do contador do README (node --test scripts/contar-testes.test.mjs).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { aplicar, contar, MARCA, selo } from "./contar-testes.mjs";

test("conta testes de Java, JS, Python e C# e ignora node_modules", () => {
  const d = mkdtempSync(join(tmpdir(), "contar-"));
  mkdirSync(join(d, "src/test"), { recursive: true });
  mkdirSync(join(d, "node_modules/x"), { recursive: true });
  writeFileSync(join(d, "src/test/ContaTest.java"), "class A {\n  @Test\n  void a() {}\n  @ParameterizedTest\n  void b() {}\n}\n");
  writeFileSync(join(d, "a.test.mjs"), "test('x', () => {});\nit('y', () => {});\n");
  writeFileSync(join(d, "test_a.py"), "def test_um():\n    pass\n");
  writeFileSync(join(d, "ContaTests.cs"), "  [Fact]\n  public void A() {}\n");
  writeFileSync(join(d, "node_modules/x/b.test.js"), "test('nao conta', () => {});\n");
  const c = contar(d);
  assert.deepEqual(c.porLinguagem, { Java: 2, "JS/TS": 2, Python: 1, "C#": 1 });
  assert.equal(c.total, 6);
});

test("põe o selo abaixo do título e depois só troca o número", () => {
  const primeiro = aplicar("# Projeto\n\nTexto.\n", 3);
  assert.match(primeiro, /^# Projeto\n\n<!-- testes -->.*testes-3%20automatizados.*<!-- \/testes -->\n\nTexto\./);
  const depois = aplicar(primeiro, 5);
  assert.equal((depois.match(MARCA) ?? []).length, 1);
  assert.ok(depois.includes("testes-5%20automatizados") && !depois.includes("testes-3%20"));
});

test("selo aponta para o fluxo de testes", () => {
  assert.ok(selo(1).includes("(.github/workflows/testes.yml)"));
});
