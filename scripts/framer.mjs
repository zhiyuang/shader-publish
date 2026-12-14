import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname } from "node:path"

const [input, output, title, ...values] = process.argv.slice(2)
const [min, max, initial] = values.map(Number)
if (!title || values.length !== 3 || !values.every(v => v.trim() && Number.isFinite(Number(v))) ||
    !(min < max && min <= initial && initial <= max))
    throw Error("Usage: node framer.mjs input.glsl Output.tsx label min max default")
const body = readFileSync(input, "utf8")
const code = body.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, " ")
if (!/\bvoid\s+main\s*\(/.test(code) || !/\boutColor\b/.test(code) ||
    /#\s*version|\buniform\b|\bout\s+vec4\s+outColor\b/.test(code))
    throw Error("Expected a GLSL ES 3 main writing outColor without version, uniform or output declarations")
const template = readFileSync(new URL("../assets/framer.tsx", import.meta.url), "utf8")
const slots = { body: "`" + body.replace(/[\\`$]/g, c => "\\" + c) + "`", title: JSON.stringify(title), min, max, initial }
mkdirSync(dirname(output), {recursive:true})
writeFileSync(output, template.replace(/__(body|title|min|max|initial)__/g, (_, k) => slots[k]), {flag:"wx"})
