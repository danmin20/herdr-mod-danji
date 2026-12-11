# Installing without the script

Use this on Windows, or anywhere `scripts/danji.sh` can't run. It follows Herdr's own steps for
adding someone else's mod.

1. **Find Herdr's home folder.** The last line of `herdr-app --help` prints it, for example
   `Home: ~/.config/herdr-app`.
2. **Download the latest release.** Get "Source code (zip)" from
   https://github.com/danmin20/herdr-mod-danji/releases/latest and unpack it somewhere temporary.
3. **Check for name clashes.** Look in the home folder's `mods/` for folders named `danji`,
   `assistant` or `face-editor`.
   - If one is another mod, stop and tell the person.
   - If they are an older Danji, move them into a backup folder first, such as
     `backups/danji-apartment-<date>/mods/`.
   - Keep `assistant/sprites/face.json` and `assistant/sprites/look.json` if they exist, and copy
     them into the new `assistant/sprites/` afterwards.
4. **Copy the mods.** Copy the release's `mods/danji`, `mods/assistant` and `mods/face-editor`
   into the home folder's `mods/`. Leave out `README.md`, `RECIPE.md`, `preview.png` and the rest.
5. **Check each mod:**
   - `herdr-app check <home>/mods/danji`
   - `herdr-app check <home>/mods/assistant`
   - `herdr-app check <home>/mods/face-editor`
6. **Add Danji to a layout.** Follow `layouts.md`.
