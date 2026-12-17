import { publicProfile } from "./public-profile.mjs"
import { readFile } from "node:fs/promises"
import { JSDOM } from "jsdom"

// Read only the public summary. Never execute scripts or load page resources.
export function parseProfile(html) {
  const page = JSDOM.fragment(html)
  const items = [...page.querySelectorAll("main li")].map(node => node.textContent.trim())
  const field = pattern => items.find(text => pattern.test(text))?.match(pattern)?.[1]
  const stats = {
    focus: field(/^((?:[\d,]+h\s*)?(?:\d+m)?) of focus$/i),
    sessions: field(/^([\d,]+) sessions?$/i),
    streak: field(/^([\d,]+)-day streak$/i),
    level: field(/^Level ([\d,]+)$/i),
    league: field(/^(.+?) league(?:,|$)/i),
    rank: field(/league, #([\d,]+ of [\d,]+)$/i),
    followers: field(/^([\d,]+) followers?$/i),
    guild: [...page.querySelectorAll("main p")].map(node => node.textContent.trim().match(/^Guild:\s*(.+)$/)?.[1]).find(Boolean),
  }
  if (!Object.values(stats).some(Boolean))
    throw new Error("No public Promethee statistics found")
  return stats
}

// The public share image encodes focus intensity in Monday-first columns.
// Approximate the five colors with a tolerance for JPEG compression.
const colors = [[42, 42, 42], [95, 52, 33], [151, 68, 36], [202, 81, 52], [221, 93, 58]]

async function activity(url, {axios, sharp}) {
  try {
    const {data, headers} = await axios.get(`${url}/og.png`, {
      responseType: "arraybuffer", timeout: 5000, maxContentLength: 2 * 1024 * 1024, maxRedirects: 0,
    })
    const image = sharp(data, {limitInputPixels: 1200 * 630})
    const {width, height} = await image.metadata()
    if (width !== 1200 || height !== 630)
      return null
    const pixels = await image.removeAlpha().toColourspace("srgb").raw().toBuffer()
    // Stop at the snapshot weekday, including inactive days but excluding future cells.
    const weekday = new Date(headers.date ?? Date.now()).getUTCDay() || 7
    const end = 12 * 7 + weekday
    const levels = []
    for (let day = end - 14; day < end; day++) {
      const x = 526 + 16 * Math.floor(day / 7)
      const y = 98 + 16 * (day % 7)
      const offset = (y * width + x) * 3
      const level = colors.findIndex(rgb => rgb.every((value, i) => Math.abs(pixels[offset + i] - value) <= 10))
      if (level < 0)
        return null
      levels.push(level)
    }
    return levels
  }
  catch {
    // The optional chart must never prevent publication of the profile summary.
    return null
  }
}

export default async function({q, imports, data, account}, {enabled = false, extras = false} = {}) {
  try {
    const plugin = imports.metadata.plugins.promethee
    if (!q.promethee || !plugin.enabled(enabled, {extras}))
      return null
    const {user, sections} = plugin.inputs({data, account, q})
    const handle = user.trim().replace(/^@/, "")
    if (!/^[\w.-]+$/.test(handle) || /^\.{1,2}$/.test(handle))
      throw new Error("Invalid Promethee username")
    const url = `https://www.promethee.io/${handle}`
    const {data: html} = await imports.axios.get(url, {
      timeout: 10000, maxContentLength: 1024 * 1024, maxRedirects: 0,
    })
    const stats = parseProfile(html)
    if (!sections.some(key => stats[key]))
      throw new Error("Selected Promethee statistics unavailable")
    const guild = sections.includes("guild") && stats.guild
    const streak = sections.includes("streak") && stats.streak
    if (guild || streak)
      Object.assign(stats, await publicProfile(url, guild, imports).catch(() => ({})))
    if (streak && !stats.activity)
      stats.activity = await activity(url, imports)
    if (sections.includes("league") && stats.league) {
      const league = stats.league.toLowerCase()
      if (["bronze", "silver", "gold", "platinum", "diamond", "legend"].includes(league)) {
        const badge = await readFile(new URL(`./leagues/${league}.png`, import.meta.url)).catch(() => null)
        if (badge)
          stats.badge = `data:image/png;base64,${badge.toString("base64")}`
      }
    }
    return {user: handle, sections, ...stats}
  }
  catch (error) {
    throw imports.format.error(error)
  }
}
