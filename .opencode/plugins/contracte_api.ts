import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

import { Plugin } from "@opencode/plugin"

type Ruta = {
  metode: string
  cami: string
  funcio: string
  fitxer: string
  linia: number
}

type Crida = {
  metode: string
  cami: string
  fitxer: string
  linia: number
}

const IGNORATS = new Set([
  ".git",
  ".opencode",
  ".pytest_cache",
  ".venv",
  "__pycache__",
  "dist",
  "node_modules",
])

const DECORADOR =
  /^\s*@(?:app|bp|blueprint)\.(route|get|post|put|patch|delete)\(\s*["']([^"']+)["'](.*)$/
const FUNCIO = /^\s*(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/
const CONSTANT =
  /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*["'`](\/api[^"'`]*)["'`]/g
const CRIDA = /\b(fetch|peticio)\s*\(/g

async function fitxers(dir: string, extensions: string[]): Promise<string[]> {
  let entrades
  try {
    entrades = await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }

  const resultat: string[] = []
  for (const entrada of entrades) {
    if (IGNORATS.has(entrada.name)) continue

    const complet = path.join(dir, entrada.name)
    if (entrada.isDirectory()) {
      resultat.push(...(await fitxers(complet, extensions)))
    } else if (extensions.some((ext) => entrada.name.endsWith(ext))) {
      resultat.push(complet)
    }
  }
  return resultat
}

function normalitzarCami(cami: string): string {
  let net = cami.split("?")[0]
  net = net.replace(/<[^>]+>/g, ":id")
  net = net.replace(/\$\{[^}]+\}/g, ":id")
  net = net.replace(/\/+/g, "/")
  if (net.length > 1 && net.endsWith("/")) net = net.slice(0, -1)
  return net
}

function metodesDeResta(resta: string): string[] {
  const coincidencia = /methods\s*=\s*\[([^\]]*)\]/.exec(resta)
  if (!coincidencia) return ["GET"]

  return coincidencia[1]
    .replace(/["'\s]/g, "")
    .split(",")
    .filter(Boolean)
    .map((metode) => metode.toUpperCase())
}

async function buscarRutes(arrel: string): Promise<Ruta[]> {
  const rutes: Ruta[] = []

  for (const fitxer of await fitxers(arrel, [".py"])) {
    const linies = (await readFile(fitxer, "utf8")).split("\n")

    for (let i = 0; i < linies.length; i++) {
      const coincidencia = DECORADOR.exec(linies[i])
      if (!coincidencia) continue

      const [, decorador, cami, resta] = coincidencia
      const metodes =
        decorador === "route" ? metodesDeResta(resta) : [decorador.toUpperCase()]

      let funcio = "?"
      for (let j = i + 1; j < Math.min(i + 8, linies.length); j++) {
        const definicio = FUNCIO.exec(linies[j])
        if (definicio) {
          funcio = definicio[1]
          break
        }
      }

      for (const metode of metodes) {
        rutes.push({
          metode,
          cami: normalitzarCami(cami),
          funcio,
          fitxer: path.relative(arrel, fitxer),
          linia: i + 1,
        })
      }
    }
  }

  return rutes.sort(
    (a, b) => a.cami.localeCompare(b.cami) || a.metode.localeCompare(b.metode),
  )
}

function tancaCrida(text: string, obertura: number): number {
  let profunditat = 0
  let cometa: string | null = null

  for (let i = obertura; i < text.length; i++) {
    const ch = text[i]
    if (cometa) {
      if (ch === "\\") {
        i++
        continue
      }
      if (ch === cometa) cometa = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      cometa = ch
      continue
    }
    if (ch === "(") profunditat++
    else if (ch === ")") {
      profunditat--
      if (profunditat === 0) return i
    }
  }
  return text.length
}

function primerArgument(text: string): string {
  let profunditat = 0
  let cometa: string | null = null

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (cometa) {
      if (ch === "\\") {
        i++
        continue
      }
      if (ch === cometa) cometa = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      cometa = ch
      continue
    }
    if (ch === "(" || ch === "[" || ch === "{") profunditat++
    else if (ch === ")" || ch === "]" || ch === "}") profunditat--
    else if (ch === "," && profunditat === 0) return text.slice(0, i).trim()
  }
  return text.trim()
}

function resoldreText(
  text: string,
  constants: Map<string, string>,
): string | undefined {
  const net = text.trim()
  if (constants.has(net)) return constants.get(net)

  if (net.startsWith("`") && net.endsWith("`")) {
    return net
      .slice(1, -1)
      .replace(/\$\{([^}]+)\}/g, (_, expressio) => {
        const nom = String(expressio).trim()
        return constants.get(nom) ?? ":id"
      })
  }

  if (
    (net.startsWith('"') && net.endsWith('"')) ||
    (net.startsWith("'") && net.endsWith("'"))
  ) {
    return net.slice(1, -1)
  }

  if (net.includes("+")) {
    const parts = net.split("+").map((part) => part.trim())
    const resolt: string[] = []
    for (const part of parts) {
      const valor = resoldreText(part, constants)
      resolt.push(valor ?? ":id")
    }
    return resolt.join("")
  }

  return undefined
}

async function buscarCrides(arrel: string): Promise<Crida[]> {
  const crides: Crida[] = []
  const dirFrontend = path.join(arrel, "frontend")

  for (const fitxer of await fitxers(dirFrontend, [".js", ".jsx", ".ts", ".tsx"])) {
    const text = await readFile(fitxer, "utf8")
    const constants = new Map<string, string>()

    CONSTANT.lastIndex = 0
    let constant
    while ((constant = CONSTANT.exec(text)) !== null) {
      constants.set(constant[1], constant[2])
    }

    CRIDA.lastIndex = 0
    let crida
    while ((crida = CRIDA.exec(text)) !== null) {
      const obertura = crida.index + crida[0].length - 1
      const tancament = tancaCrida(text, obertura)
      const args = text.slice(obertura + 1, tancament)
      const url = resoldreText(primerArgument(args), constants)
      if (!url || !url.startsWith("/api")) continue

      const coincidenciaMetode = /\bmethod\s*:\s*["']([A-Za-z]+)["']/.exec(args)
      const metode = coincidenciaMetode ? coincidenciaMetode[1].toUpperCase() : "GET"

      crides.push({
        metode,
        cami: normalitzarCami(url),
        fitxer: path.relative(arrel, fitxer),
        linia: text.slice(0, crida.index).split("\n").length,
      })
    }
  }

  return crides
}

export default Plugin.define({
  id: "contracte-api",
  async setup(ctx) {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "contracte_api",
        description:
          "Comprova que les rutes de l'API Flask i les crides del frontend coincideixen",
        input: {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
        execute: async () => {
          const arrel = ctx.location.directory
          const rutes = await buscarRutes(arrel)
          const crides = await buscarCrides(arrel)

          const clausRutes = new Set(rutes.map((r) => `${r.metode} ${r.cami}`))
          const clausCrides = new Set(crides.map((c) => `${c.metode} ${c.cami}`))
          const desajustos = [...clausCrides]
            .filter((crida) => !clausRutes.has(crida))
            .sort()
          const noUsades = [...clausRutes]
            .filter((ruta) => !clausCrides.has(ruta))
            .sort()

          const linies = [
            "Contracte API",
            "",
            `Rutes al backend: ${clausRutes.size}`,
            `Crides al frontend: ${clausCrides.size}`,
            "",
            "Desajustos (crides del frontend sense ruta al backend):",
            ...(desajustos.length > 0
              ? desajustos.map((desajust) => `- ${desajust}`)
              : ["- Cap"]),
            "",
            "Rutes del backend que el frontend no usa:",
            ...(noUsades.length > 0
              ? noUsades.map((ruta) => `- ${ruta}`)
              : ["- Cap"]),
          ]

          return { content: linies.join("\n") }
        },
      })
    })
  },
})
