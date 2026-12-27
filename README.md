# Nightglass

I wanted to see my wallpaper behind the file list without making my code hard to read. So in Nightglass the left panel can be see-through, and the editor stays solid.

Variables are clay, keywords are blue, and comments are in italics. There are five versions, including a light one and one without italics. The see-through panel is optional and needs one more extension (steps below).

<!-- screenshots start -->

![Nightglass Dark, with the wallpaper showing through the left panel](images/nightglass-dark.webp)

<!-- screenshots end -->

## Themes

| Theme | Background | Good for |
| --- | --- | --- |
| **Nightglass Dark** | Soft gray | Everyday coding |
| **Nightglass Dark No Italics** | Soft gray | The same colors as Dark, with upright text |
| **Nightglass Black** | Pure black | The strongest contrast |
| **Nightglass Eye Comfort** | Warm brown-black, with less blue | Coding with the lights out |
| **Nightglass Light** | Pale gray-white | Bright rooms |

<!-- screenshots start -->

### Nightglass Black

![Nightglass Black, with the wallpaper showing through the left panel](images/nightglass-black.webp)

<!-- screenshots end -->

## Install

1. In VS Code, open the Extensions view with `Cmd+Shift+X` (`Ctrl+Shift+X` on Windows and Linux).
2. Search for **Nightglass** and click **Install**.

You can also download `nightglass-theme.vsix` from the [latest release](https://github.com/Yared-betsega/nightglass-theme/releases/latest), then run **Extensions: Install from VSIX...** from the Command Palette.

## Choose a theme

1. Press `Cmd+K`, then `Cmd+T` (`Ctrl+K`, then `Ctrl+T` on Windows and Linux).
2. Pick one of the Nightglass themes.

That's all you need. The left panel is solid unless you turn on the see-through effect below.

## Turn on the see-through panel

VS Code themes can't make a window transparent on their own, so this part uses a separate extension, [Vibrancy Continued](https://marketplace.visualstudio.com/items?itemName=illixion.vscode-vibrancy-continued). It's optional, and has only been tested with Nightglass on macOS.

> **Before you start:** Vibrancy works by changing VS Code's own files. You'll need to turn it on again after each VS Code update.

1. Install **Vibrancy Continued** from the Extensions view.

2. Copy the Nightglass panel styles to your home folder. In Terminal, run:

   ```sh
   cp ~/.vscode/extensions/*nightglass-theme-*/see_through_left_panel.css ~/nightglass.css
   ```

3. Press `Cmd+Shift+P`, run **Preferences: Open User Settings (JSON)**, and add these lines. Replace `YOUR_NAME` with your Mac user name.

   ```json
   "vscode_vibrancy.theme": "Dark (Only Subbar)",
   "vscode_vibrancy.imports": ["/Users/YOUR_NAME/nightglass.css"],
   "vscode_vibrancy.disableColorCustomizations": true
   ```

4. Press `Cmd+Shift+P` and run **Reload Vibrancy**. If it suggests a different color theme, choose no.

5. Restart VS Code when it asks.

The left panel, icon strip and title bar are now see-through, and your code stays on a solid background. You can switch between the Nightglass themes freely.

### Make it clearer or more solid

Open `nightglass.css`. Near the top, each theme has a line like this:

```css
background: rgba(26, 26, 26, 0.35) !important;
```

Change the last number: `0` is completely clear and `1` is solid. Then run **Reload Vibrancy** and restart.

## Turn off the see-through panel

1. Press `Cmd+Shift+P` and run **Disable Vibrancy**.
2. Restart VS Code.

Uninstalling Vibrancy Continued and restarting works too. Clicking **Disable** in the Extensions view may not be enough, because the changes to VS Code's files can stay in place.

Your Nightglass theme keeps working, with a solid left panel.

## If something looks wrong

- **The panel isn't see-through in full screen.** macOS shows nothing behind a full-screen window. Hold `Option` and click the green button to fill the screen without entering full screen.
- **The effect disappeared after an update.** Run **Reload Vibrancy** and restart.
- **The code area is see-through too.** Check that `vscode_vibrancy.theme` is set to `Dark (Only Subbar)`, then run **Reload Vibrancy** and restart.
- **The panel looks almost black.** It shows a blurred view of whatever is behind the window, so a dark window or wallpaper makes it look solid. Hide your other apps with `Cmd+Option+H` to check.
- **The panel is still solid.** Check that the path in `vscode_vibrancy.imports` is correct, then run **Reload Vibrancy** and restart.

## License

Nightglass is available under the [MIT License](https://github.com/Yared-betsega/nightglass-theme/blob/main/LICENSE).

<!-- screenshots start -->

---

*Screenshots show VS Code over a sample wallpaper. The blur on your screen depends on what's behind the window.*

<!-- screenshots end -->
