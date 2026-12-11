import { describe, expect, it } from "vitest";
import {
  matchScore,
  matchesQuery,
  singularize,
  tokens,
} from "../../src/core/matching.js";

describe("singularize", () => {
  it("quita plurales comunes", () => {
    expect(singularize("paltas")).toBe("palta");
    expect(singularize("huevos")).toBe("huevo");
    expect(singularize("bebidas")).toBe("bebida");
    expect(singularize("lapices")).toBe("lapiz");
  });

  it("no rompe palabras cortas ni no-plurales", () => {
    expect(singularize("gas")).toBe("gas");
    expect(singularize("mes")).toBe("mes");
    expect(singularize("arroz")).toBe("arroz");
    expect(singularize("queso")).toBe("queso");
  });
});

describe("tokens", () => {
  it("normaliza, quita stopwords y singulariza", () => {
    expect(tokens("Leche de las Vacas")).toEqual(["leche", "vaca"]);
    expect(tokens("café")).toEqual(["cafe"]);
  });
});

describe("matchScore / matchesQuery", () => {
  it("matchea ignorando tildes y plurales", () => {
    expect(matchesQuery("cafe", "Café de grano")).toBe(true);
    expect(matchesQuery("huevos", "Huevo blanco docena")).toBe(true);
    expect(matchesQuery("leche descremada", "Leche Descremada 1L")).toBe(true);
  });

  it("resuelve sinónimos y regionalismos chilenos", () => {
    expect(matchesQuery("palta", "Aguacate Hass unidad")).toBe(true);
    expect(matchesQuery("bebida", "Gaseosa Coca-Cola 1.5L")).toBe(true);
    expect(matchesQuery("frutilla", "Fresas en malla 250 g")).toBe(true);
    expect(matchesQuery("confort", "Papel Higiénico doble hoja")).toBe(true);
  });

  it("exige cubrir todos los tokens de la query", () => {
    // "leche" cubre, pero "almendras" no aparece => no matchea al 100%.
    expect(matchesQuery("leche almendras", "Leche entera 1L")).toBe(false);
    expect(matchScore("leche almendras", "Leche entera 1L")).toBeCloseTo(0.5);
  });

  it("no confunde substrings peligrosos", () => {
    // "agua" NO debe matchear "aguacate".
    expect(matchesQuery("agua", "Aguacate Hass")).toBe(false);
    // "leche" NO debe matchear "lechuga".
    expect(matchesQuery("leche", "Lechuga costina")).toBe(false);
  });

  it("empareja plurales en -ces con su singular en -ce o en -z (#27)", () => {
    expect(matchScore("dulces", "Dulce de Leche Colun 1 kg")).toBe(1);
    expect(matchScore("dulce de leche", "Dulces de leche surtidos")).toBe(1);
    expect(matchScore("galletas dulces", "Galletas Dulce Costa")).toBe(1);
    expect(matchScore("nueces", "Nuez mariposa 200 g")).toBe(1);
    expect(matchScore("lapices", "Lápiz grafito")).toBe(1);
    expect(matchScore("arroz", "Arroz grado 2")).toBe(1);
  });

  it("mantiene los sinónimos que terminan en -z", () => {
    expect(matchesQuery("choclo", "Maíz dulce en conserva")).toBe(true);
    expect(matchesQuery("maiz", "Choclo congelado")).toBe(true);
    // "maiz" NO debe matchear "maicena".
    expect(matchesQuery("maiz", "Maicena 200 g")).toBe(false);
  });

  it("acepta parcial con umbral menor para queries largas", () => {
    expect(matchesQuery("yogurt griego natural", "Yogurt Griego", 0.6)).toBe(true);
  });
});
