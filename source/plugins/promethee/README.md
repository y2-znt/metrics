<!--header-->
<table>
  <tr><td colspan="2"><a href="/README.md#-plugins">← Back to plugins index</a></td></tr>
  <tr><th colspan="2"><h3>🔥 Promethee</h3></th></tr>
  <tr><td colspan="2" align="center"><p>Display focus statistics from a public <a href="https://www.promethee.io">Promethee</a> profile.</p>
</td></tr>
  <tr>
    <th rowspan="3">Supported features<br><sub><a href="metadata.yml">→ Full specification</a></sub></th>
    <td><a href="/source/templates/classic/README.md"><code>📗 Classic template</code></a></td>
  </tr>
  <tr>
    <td><code>👤 Users</code></td>
  </tr>
  <tr>
    <td><i>No tokens are required for this plugin</i></td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="https://raw.githubusercontent.com/y2-znt/metrics/master/source/plugins/promethee/preview.png" alt=""></img>
      <img width="900" height="1" alt="">
    </td>
  </tr>
</table>
<!--/header-->

Reads the public profile summary without a token. The figures reflect the most recent snapshot published by Promethee. Unavailable fields are omitted. Changes to the public HTML may require parser updates.

## Options
<!--options-->
<table>
  <tr>
    <td align="center" nowrap="nowrap">Option</i></td><td align="center" nowrap="nowrap">Description</td>
  </tr>
  <tr>
    <td nowrap="nowrap"><h4><code>plugin_promethee</code></h4></td>
    <td rowspan="2"><p>Enable the Promethee plugin</p>
<img width="900" height="1" alt=""></td>
  </tr>
  <tr>
    <td nowrap="nowrap">✨ On <code>master</code>/<code>main</code><br>
<b>type:</b> <code>boolean</code>
<br>
<b>default:</b> no<br></td>
  </tr>
  <tr>
    <td nowrap="nowrap"><h4><code>plugin_promethee_user</code></h4></td>
    <td rowspan="2"><p>Public Promethee username, with or without @</p>
<img width="900" height="1" alt=""></td>
  </tr>
  <tr>
    <td nowrap="nowrap">⏯️ Cannot be preset<br>
✨ On <code>master</code>/<code>main</code><br>
<b>type:</b> <code>string</code>
<br>
<b>default:</b> <code>→ User login</code><br></td>
  </tr>
  <tr>
    <td nowrap="nowrap"><h4><code>plugin_promethee_sections</code></h4></td>
    <td rowspan="2"><p>Displayed profile sections</p>
<img width="900" height="1" alt=""></td>
  </tr>
  <tr>
    <td nowrap="nowrap">✨ On <code>master</code>/<code>main</code><br>
<b>type:</b> <code>array</code>
<i>(comma-separated)</i>
<br>
<b>default:</b> focus, sessions, streak, level, league, guild, followers<br>
<b>allowed values:</b><ul><li>focus</li><li>sessions</li><li>streak</li><li>level</li><li>league</li><li>guild</li><li>followers</li></ul></td>
  </tr>
  <tr>
    <td nowrap="nowrap"><h4><code>plugin_promethee_style</code></h4></td>
    <td rowspan="2"><p>Use the Classic Metrics layout or the dark Promethee profile layout</p>
<img width="900" height="1" alt=""></td>
  </tr>
  <tr>
    <td nowrap="nowrap">✨ On <code>master</code>/<code>main</code><br>
<b>type:</b> <code>string</code>
<br>
<b>default:</b> metrics<br>
<b>allowed values:</b><ul><li>metrics</li><li>promethee</li></ul></td>
  </tr>
</table>
<!--/options-->

## Example
<!--examples-->
```yaml
name: Public focus statistics
uses: y2-znt/metrics@master
with:
  filename: metrics.plugin.promethee.svg
  token: NOT_NEEDED
  base: ""
  plugin_promethee: yes
  plugin_promethee_user: y2_znt

```
<!--/examples-->

## Profile layout

Set `plugin_promethee_style: promethee` to use the dark profile layout. The default `metrics` style inherits the Classic template's colors and typography.

![Promethee profile layout](profile.png)
