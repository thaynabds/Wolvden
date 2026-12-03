#!/usr/bin/env node
// Contador de testes do README, sem dependências (Node 18+).
//
//   node scripts/contar-testes.mjs              mostra a contagem
//   node scripts/contar-testes.mjs --atualizar  grava o selo no README.md (entre <!-- testes --> e <!-- /testes -->)
//   node scripts/contar-testes.mjs --verificar  falha se o número no README estiver velho (roda no CI)
//
// Conta os testes declarados no código: @Test/@ParameterizedTest/@RepeatedTest (Java), it/test (JS/TS),
// def test_ (Python) e [Fact]/[Theory]/[Test]/[TestMethod] (C#). Quem prova que passam é o CI.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IGNORAR = new Set(["node_modules", ".git", "target", "build", "dist", ".gradle", "bin", "obj", ".venv", "venv", "__pycache__", "coverage"]);

const REGRAS = [
  { nome: "Java", arquivo: /Tests?\.java$|IT\.java$/, teste: /^\s*@(Test|ParameterizedTest|RepeatedTest|TestFactory)\b/gm },
  { nome: "JS/TS", arquivo: /\.(test|spec)\.(m?[jt]sx?|cjs)$/, teste: /^\s*(it|test)(\.each\([^\n]*?\))?\(/gm },
  { nome: "Python", arquivo: /^test_.*\.py$|_test\.py$/, teste: /^\s*(async\s+)?def test_\w*\(/gm },
  { nome: "C#", arquivo: /Tests?\.cs$/, teste: /^\s*\[(Fact|Theory|Test|TestMethod)\b/gm },
];

function arquivos(dir, fora = []) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome) || nome.startsWith(".") || nome === "contar-testes.test.mjs") continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) arquivos(caminho, fora);
    else fora.push(caminho);
  }
  return fora;
}

export function contar(raiz = ROOT) {
  const porLinguagem = {};
  for (const f of arquivos(raiz)) {
    const nome = f.split(/[\\/]/).pop();
    for (const r of REGRAS) {
      if (!r.arquivo.test(nome)) continue;
      const n = (readFileSync(f, "utf8").match(r.teste) ?? []).length;
      if (n) porLinguagem[r.nome] = (porLinguagem[r.nome] ?? 0) + n;
    }
  }
  return { total: Object.values(porLinguagem).reduce((a, b) => a + b, 0), porLinguagem };
}

export const MARCA = /<!-- testes -->[\s\S]*?<!-- \/testes -->/;

export function selo(total, workflow = ".github/workflows/testes.yml") {
  return `<!-- testes -->[![Testes](https://img.shields.io/badge/testes-${total}%20automatizados-2e7d32)](${workflow})<!-- /testes -->`;
}

/** Troca o selo entre os marcadores; sem marcadores, põe logo abaixo do primeiro título. */
export function aplicar(readme, total) {
  const novo = selo(total);
  if (MARCA.test(readme)) return readme.replace(MARCA, novo);
  const linhas = readme.split("\n");
  const i = linhas.findIndex((l) => /^#\s/.test(l));
  linhas.splice(i < 0 ? 0 : i + 1, 0, "", novo);
  return linhas.join("\n");
}

function principal() {
  const modo = process.argv[2] ?? "";
  const { total, porLinguagem } = contar();
  console.log(`Testes: ${total} ${JSON.stringify(porLinguagem)}`);
  if (!modo) return;
  const caminho = join(ROOT, "README.md");
  if (!existsSync(caminho)) { console.error("README.md não encontrado"); process.exit(2); }
  const atual = readFileSync(caminho, "utf8");
  const novo = aplicar(atual, total);
  if (modo === "--atualizar") {
    if (novo !== atual) writeFileSync(caminho, novo);
    console.log("README atualizado.");
  } else if (modo === "--verificar") {
    if (novo !== atual) {
      console.error("Contador de testes do README desatualizado. Rode: node scripts/contar-testes.mjs --atualizar");
      process.exit(1);
    }
    console.log("CONTADOR_DE_TESTES_OK");
  } else {
    console.error(`Opção desconhecida: ${modo}`);
    process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal();
