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
  assert.doesNotMatch(html, /Level 130|Olympe|Followers|Sessions/)
})

test("skips disabled profiles and rejects invalid handles", async () => {
  assert.equal(await run({}), null)
  await assert.rejects(run({promethee: true, "promethee.user": "../test"}), /Invalid Promethee/)
})

test("handles partial profiles and rejects missing summaries", () => {
  const profile = parseProfile("<main><ul><li>1 session</li><li>0-day streak</li></ul></main>")
  assert.equal(profile.streak, "0")
  assert.equal(profile.sessions, "1")
  assert.equal(profile.guild, undefined)
  assert.throws(() => parseProfile("<main>Not found</main>"), /No public/)
})

test("uses Metrics by default and supports the Promethee profile layout", async () => {
  for (const style of ["metrics", "promethee"]) {
    const q = {promethee: true, "promethee.sections": "focus, league"}
    if (style === "promethee")
      q["promethee.style"] = style
    const promethee = await run(q)
    assert.equal(promethee.style, style)
    const html = await ejs.renderFile("source/templates/classic/partials/promethee.ejs", {plugins: {promethee}})
    assert.equal(html.includes("promethee-profile"), style === "promethee")
    assert.match(html, /754h 49m/)
    assert.match(html, /392 of 454/)
    assert.doesNotMatch(html, /Level 130|Olympe|Followers|Sessions/)
  }
})
