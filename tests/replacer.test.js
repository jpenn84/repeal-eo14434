"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  replaceText,
  replaceTextWithCount,
  isGovHostname,
} = require("../replacer.js");

test("replaces Super Intelligence with Artificial Intelligence preserving case", () => {
  assert.equal(
    replaceText("Executive Order on Super Intelligence"),
    "Executive Order on Artificial Intelligence"
  );
  assert.equal(
    replaceText("ERA OF SUPER INTELLIGENCE"),
    "ERA OF ARTIFICIAL INTELLIGENCE"
  );
  assert.equal(
    replaceText("using super intelligence tools"),
    "using artificial intelligence tools"
  );
  assert.equal(
    replaceText("Super intelligence research"),
    "Artificial intelligence research"
  );
});

test("adjusts indefinite article a -> an before Super Intelligence", () => {
  assert.equal(
    replaceText("Building a Super Intelligence policy"),
    "Building an Artificial Intelligence policy"
  );
  assert.equal(
    replaceText("A Super Intelligence framework"),
    "An Artificial Intelligence framework"
  );
  assert.equal(
    replaceText("A SUPER INTELLIGENCE INITIATIVE"),
    "AN ARTIFICIAL INTELLIGENCE INITIATIVE"
  );
  assert.equal(
    replaceText("a super intelligence system"),
    "an artificial intelligence system"
  );
});

test("replaces standalone uppercase SI with AI", () => {
  assert.equal(
    replaceText("Federal SI strategy and SI-powered systems"),
    "Federal AI strategy and AI-powered systems"
  );
  assert.equal(
    replaceText("Understanding SI's role in an SI system"),
    "Understanding AI's role in an AI system"
  );
  assert.equal(
    replaceText("Super Intelligence (SI) Risk Management"),
    "Artificial Intelligence (AI) Risk Management"
  );
});

test("does not replace lowercase/mixed-case si or SI inside other words", () => {
  assert.equal(
    replaceText("Si necesita ayuda en usa.gov, visite el sitio."),
    "Si necesita ayuda en usa.gov, visite el sitio."
  );
  assert.equal(
    replaceText("Silicon (Si) semiconductors"),
    "Silicon (Si) semiconductors"
  );
  assert.equal(
    replaceText("ANSI, OSINT, FISMA, CSI, SITE, SINGLE"),
    "ANSI, OSINT, FISMA, CSI, SITE, SINGLE"
  );
});

test("preserves International System of Units (SI) references", () => {
  assert.equal(
    replaceText("NIST maintains the International System of Units (SI)."),
    "NIST maintains the International System of Units (SI)."
  );
  assert.equal(
    replaceText("The seven SI base units and SI derived units use SI prefixes."),
    "The seven SI base units and SI derived units use SI prefixes."
  );
  assert.equal(
    replaceText("Convert measurements to SI Units using the SI brochure."),
    "Convert measurements to SI Units using the SI brochure."
  );
});

test("returns accurate replacement counts", () => {
  const result = replaceTextWithCount(
    "A Super Intelligence (SI) policy for federal SI systems."
  );
  assert.equal(
    result.text,
    "An Artificial Intelligence (AI) policy for federal AI systems."
  );
  assert.equal(result.count, 3);

  const unchanged = replaceTextWithCount("Nothing to change here.");
  assert.equal(unchanged.text, "Nothing to change here.");
  assert.equal(unchanged.count, 0);
});

test("matches only .gov hostnames", () => {
  assert.equal(isGovHostname("whitehouse.gov"), true);
  assert.equal(isGovHostname("www.nist.gov"), true);
  assert.equal(isGovHostname("ai.gov"), true);
  assert.equal(isGovHostname("WHITEHOUSE.GOV"), true);
  assert.equal(isGovHostname("whitehouse.gov."), true);

  assert.equal(isGovHostname("gov.uk"), false);
  assert.equal(isGovHostname("www.service.gov.uk"), false);
  assert.equal(isGovHostname("mygov.com"), false);
  assert.equal(isGovHostname("gov.example.com"), false);
  assert.equal(isGovHostname(""), false);
});
