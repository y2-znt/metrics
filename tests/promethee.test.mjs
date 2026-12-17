import { focusLevels } from "../source/plugins/promethee/public-profile.mjs"
import sharp from "sharp"
import assert from "node:assert/strict"
import test from "node:test"
import ejs from "ejs"
import metadata from "../source/app/metrics/metadata.mjs"
import plugin, {parseProfile} from "../source/plugins/promethee/index.mjs"
import mock from "./mocks/api/axios/get/promethee.mjs"

const url = "https://www.promethee.io/y2_znt"
const imports = {
  metadata: await metadata({log: false}),
  axios: {get: requested => {
    assert.equal(requested, url)
    return mock({url})
  }},
  format: {error: error => error},
}
const run = q => plugin({imports, q, account: "user", data: {user: {login: "y2_znt"}}}, {enabled: true})

test("reads the public summary and filters rendered sections", async () => {
  const promethee = await run({promethee: true, "promethee.user": "@y2_znt", "promethee.sections": "focus, league"})
  assert.equal(promethee.focus, "754h 49m")
  assert.equal(promethee.rank, "392 of 454")
  assert.equal(promethee.streak, "40")
  const html = await ejs.renderFile("source/templates/classic/partials/promethee.ejs", {plugins: {promethee}})
  assert.match(html, /754h 49m/)
  assert.match(html, /Legend/)
  assert.doesNotMatch(html, /Level 130|Olympe|followers|sessions/i)
})

test("skips disabled profiles and rejects invalid handles", async () => {
  assert.equal(await run({}), null)
  for (const handle of ["../test", ".", ".."])
    await assert.rejects(run({promethee: true, "promethee.user": handle}), /Invalid Promethee/)
})

test("handles partial profiles and rejects missing summaries", () => {
  const profile = parseProfile("<main><ul><li>1 session</li><li>0-day streak</li></ul></main>")
  assert.equal(profile.streak, "0")
  assert.equal(profile.sessions, "1")
  assert.equal(profile.guild, undefined)
  assert.throws(() => parseProfile("<main>Not found</main>"), /No public/)
})

test("rejects a profile missing all requested fields", async () => {
  const partial = {...imports, axios: {get: () => ({data: "<main><li>1 session</li></main>"})}}
  const q = {promethee: true, "promethee.user": "y2_znt", "promethee.sections": "league"}
  await assert.rejects(plugin({q, imports: partial, data: {}, account: "user"}, {enabled: true}), /unavailable/)
})

async function withActivity(image) {
  const axios = {get: requested => {
    if (requested === url)
      return mock({url})
    assert.equal(requested, `${url}/og.png`)
    return {data: image, headers: {date: "Thu, 17 Dec 2026 19:00:00 GMT"}}
  }}
  const q = {promethee: true, "promethee.user": "y2_znt", "promethee.sections": "streak"}
  return plugin({q, account: "user", data: {}, imports: {...imports, sharp, axios}}, {enabled: true})
}

test("renders two weeks in order and keeps inactive days at the end", async () => {
  const pixels = Buffer.alloc(1200 * 630 * 3, 42)
  // Friday two weeks ago, then Monday of the current week.
  pixels.set([221, 93, 58], (162 * 1200 + 686) * 3)
  pixels.set([151, 68, 36], (98 * 1200 + 718) * 3)
  const image = await sharp(pixels, {raw: {width: 1200, height: 630, channels: 3}}).png().toBuffer()
  const promethee = await withActivity(image)
  assert.deepEqual(promethee.activity, [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0])
  const html = await ejs.renderFile("source/templates/classic/partials/promethee.ejs", {plugins: {promethee}})
  assert.equal(html.match(/<circle /g).length, 14)
})

test("keeps the streak without dots if the image is unreadable or the palette changes", async () => {
  const unknown = await sharp({create: {width: 1200, height: 630, channels: 3, background: "blue"}}).png().toBuffer()
  for (const image of [Buffer.from("unavailable"), unknown]) {
    const promethee = await withActivity(image)
    assert.equal(promethee.activity, null)
    const html = await ejs.renderFile("source/templates/classic/partials/promethee.ejs", {plugins: {promethee}})
    assert.match(html, /40-day streak/)
    assert.doesNotMatch(html, /<circle /)
  }
})

test("uses a distinct embedded badge for each known league and a trophy otherwise", async () => {
  const badges = new Set()
  for (const league of ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Legend", "Unknown"]) {
    const axios = {get: () => ({data: mock({url}).data.replace("Legend", league)})}
    const q = {promethee: true, "promethee.user": "y2_znt", "promethee.sections": "league"}
    const promethee = await plugin({q, account: "user", data: {}, imports: {...imports, axios}}, {enabled: true})
    const html = await ejs.renderFile("source/templates/classic/partials/promethee.ejs", {plugins: {promethee}})
    if (league === "Unknown") {
      assert.doesNotMatch(html, /<img /)
      assert.match(html, /Unknown league/)
    }
    else {
      assert.match(html, /<img src="data:image\/png;base64,iVBOR/)
      badges.add(promethee.badge)
    }
  }
  assert.equal(badges.size, 6)
})

test("uses 14 UTC dates in chronological order and preserves missing days", () => {
  const now = new Date("2026-12-17T19:00:00Z")
  const rows = [
    {day: "2026-12-17", focus_seconds: 7521},
    {day: "2026-12-16", focus_seconds: 30898},
    {day: "2026-12-04", focus_seconds: 3600},
    {day: "2026-12-03", focus_seconds: 300},
  ]
  assert.deepEqual(focusLevels(rows, now), [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 3])
  assert.equal(focusLevels([], now), null)
})
