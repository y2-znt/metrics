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

export default async function({q, imports, data, account}, {enabled = false, extras = false} = {}) {
  try {
    const plugin = imports.metadata.plugins.promethee
    if (!q.promethee || !plugin.enabled(enabled, {extras}))
      return null
    const {user, sections} = plugin.inputs({data, account, q})
    const handle = user.trim().replace(/^@/, "")
    if (!/^[\w.-]+$/.test(handle) || /^\.{1,2}$/.test(handle))
      throw new Error("Invalid Promethee username")
    const {data: html} = await imports.axios.get(`https://www.promethee.io/${handle}`, {
      timeout: 10000, maxContentLength: 1024 * 1024, maxRedirects: 0,
    })
    const stats = parseProfile(html)
    if (!sections.some(key => stats[key]))
      throw new Error("Selected Promethee statistics unavailable")
    return {user: handle, sections, ...stats}
  }
  catch (error) {
    throw imports.format.error(error)
  }
}
