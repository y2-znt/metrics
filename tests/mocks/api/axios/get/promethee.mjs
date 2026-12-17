export default function({url}) {
  if (url.startsWith("https://www.promethee.io/"))
    return {status: 200, data: `<main><ul>
      <li>Level 130</li><li>754h 49m of focus</li><li>196 sessions</li>
      <li>40-day streak</li><li>Legend league, #392 of 454</li><li>176 followers</li>
    </ul><p>Guild: Olympe</p></main>`}
}
