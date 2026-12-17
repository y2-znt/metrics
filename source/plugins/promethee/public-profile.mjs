// Use the same public responses as the profile page, without stored credentials.
export function focusLevels(rows, now = new Date()) {
  const history = new Map(rows.filter(r => Number.isFinite(r?.focus_seconds) && r.focus_seconds >= 0)
    .map(r => [r.day, r.focus_seconds]))
  if (!history.size)
    return null
  return Array.from({length: 14}, (_, i) => {
    const day = new Date(now.getTime() - (13 - i) * 86400000).toISOString().slice(0, 10)
    const seconds = history.get(day) ?? 0
    return seconds === 0 ? 0 : seconds < 3600 ? 1 : seconds < 7200 ? 2 : seconds < 18000 ? 3 : 4
  })
}

export async function publicProfile(url, guild, {puppeteer, axios, sharp}) {
  const result = {}
  if (!puppeteer || process.env.METRICS_MOCKED)
    return result
  const browser = await puppeteer.launch()
  try {
    const page = await browser.newPage()
    const response = name => page.waitForResponse(r => r.status() === 200 && r.request().method() === "POST"
      && new URL(r.url()).pathname === `/rest/v1/rpc/${name}`, {timeout: 10000})
    const [profile, history] = await Promise.all([
      response("get_user_profile_by_id").catch(() => null),
      response("get_public_focus_history").catch(() => null),
      page.goto(url, {waitUntil: "domcontentloaded", timeout: 12000}),
    ])
    if (history)
      result.activity = focusLevels(await history.json())
    if (profile && guild) {
      const [user] = await profile.json()
      const src = user?.primary_guild_image_url
      if (user?.primary_guild_name === guild && src) {
        const image = new URL(src)
        if (image.origin === "https://auth.promethee.io" && image.pathname.startsWith("/storage/v1/object/public/avatars/")) {
          const {data} = await axios.get(image.href, {responseType: "arraybuffer", timeout: 5000, maxContentLength: 2097152, maxRedirects: 0})
          const icon = await sharp(data, {limitInputPixels: 4194304}).resize(64, 64).png().toBuffer()
          result.guildIcon = `data:image/png;base64,${icon.toString("base64")}`
        }
      }
    }
  }
  catch {
    console.debug("Promethee public details unavailable")
  }
  finally {
    await browser.close()
  }
  return result
}
