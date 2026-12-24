## Edit a season

1. Finish any current game, close Hoop Land, and let Steam finish syncing.
2. Choose a populated slot, then a league. If only one slot has saves, the editor preselects it. **Save folder** lets you choose a different Season Saves folder or a slot inside it.
3. Pick **My player**, search by name, tag, jersey number or team, or use the team and position filters. Free agents are in the team filter. If present, draft, retired and Hall of Fame entries with player attributes also appear.
4. Drag a rating bar, or type the exact current and potential values on the save’s 0–20 scale. **Reach potential** raises lower ratings to their potential. **Max all** sets both columns to 20 for this player. **Reset attributes** restores the last saved ratings for this player.
5. Use **Profile**, **Appearance**, **Development**, **Skills**, **Tendencies** or **Contract** to edit other fields. Pick a uniform above the tabs to edit its accessories. Changing skin tone updates limb colors that matched the previous skin tone. The average is the arithmetic mean of current attributes.
6. Use **Teams** for names, colors, team condition and front office values. Use **League** for career currency, fans, season options, gameplay and simulation sliders.
7. Check **Review & save** and choose **Back up & save**. Edits to multiple players stay pending together within one league. Always load the edited slot in Hoop Land to confirm the result.

**Before the college season** — Open the college league to jump to your career player. Players who appear only in a showcase are available under **Players**. Use the team filter to pick a showcase roster or search for the player by name. Edits go to the existing showcase record and matching fields in the save summary. Once the player joins a college, the regular roster takes priority.

**Ctrl+F** focuses search. **Ctrl+S** opens review. **Ctrl+Z** and **Ctrl+Y** undo and redo edits outside text and numeric inputs. The arrow buttons also undo and redo changes.

## Change nationality

Under **Players → Profile → Identity**, open **Nationality** and choose a country. The same dropdown is available in **Add free agent**. The flag beside the player’s name updates immediately.

Hoop Land 1.20.3 has 111 countries and territories with flags and 2,600 city entries. New free agents and nationality changes use the hometown if it matches a city in that country. Otherwise the editor keeps a valid location in that country or uses its largest listed city. Hometown text stays as entered. Editing just the hometown moves the location only for a matching city.

If a player's saved location is missing or points to a different country, **Profile → Identity** offers **Repair flag**. Review the proposed location, then use **Review & save → Back up & save**. Other players are left alone.

On Linux systems with iso-codes, the second group offers additional country codes without game flags. Those codes leave the map location unchanged. New free agents use only countries with supported locations. Imported names and alternate codes marked **as saved** are preserved until you choose a replacement.

## Add a pro free agent

1. Open the slot’s **PRO** league. In **Players**, click **Add free agent** below the roster filters.
2. Enter a name and optional tag. Choose a nationality and position, then set jersey number, age, height in inches and weight in pounds. The preview converts height to feet and inches. Use 100 for jersey 00.
3. Choose **Add & edit**. The editor selects the new player under **Free agents**. Each new player starts with ratings of 10 and potential ratings of 15, no skills and no contract or career history. Use the regular tabs to customize the player. You can add multiple players before saving.
4. Select **Review & save → Back up & save**. The editor assigns unique pro IDs and creates a blank stat line for the current season. Check the free agent list in Hoop Land after loading the slot. Signings are handled by the game.

## Give a player skills

Open **Players → Skills → Add skills**. Search by name or three-letter code and select one or more skills. **Equip now** is on by default. Turn it off to add the selected skills without equipping them.

New skills start at level 1 with 0 XP. A skill marked **Unlock** already has a level 0 entry. Unlocking it keeps the existing XP. Skills already at level 1 or above appear on the player's skill cards, where you can edit their XP, level and equipped status.

Check the cards before saving. The × on a new card cancels that addition. Undo reverses the last edit, including a group of additions. Use **Review & save → Back up & save** to write the changes. The editor supports the levels seen in these saves, up to 2 in college and 3 in the pro league. Hoop Land may enforce additional skill point, category and attribute requirements when you load or advance a career.

## Recovery

Open **Backups** from the slot screen or use the history icon in the editor. Each entry is an exact copy of one league file. Restoring replaces the entire selected league, including its progress. The editor copies the current file first if it exists. Restore the matching date for both leagues if you need to roll both back.

The default backup folder is `%LOCALAPPDATA%\HoopLandEditor\backups` on Windows or `~/.local/share/HoopLandEditor/backups/`, grouped by save directory, slot and league. Use **Open backup folder** to find the files. Backups accumulate until you manually remove them. Keep the original filenames for verification.

The editor checks for changes since opening, validates edits and verifies a backup before atomic replacement. If it reports a conflict, reopen the league. The editor leaves Steam metadata, box scores, historic games, game backup files and other leagues alone. Matching fields in the slot summary and all-star copies are synchronized when their previous values agree.

## Compatibility

Tested on copies of the 1.20.3 saves from Steam. The editor reads game artwork from the installed Unity bundle using a version-specific offset index. It caches art locally for updates and falls back to a simplified preview if art is unavailable. The static preview approximates shading, body proportions, headwear and uniform details. For standard pro teams, the display can infer a missing city from the abbreviation.

Values are stored as raw save units. The game may recalculate some fields or impose additional progression, contract or roster rules. The editor does not simulate those rules. It does not change team assignments, rebuild schedules, update historical statistics or edit a suspended game. Avoid changing a league during a game in progress.

For another installation, the launcher accepts `--saves "/path/to/Season Saves"`, `--game "/path/to/Hoop Land"`, and `--storage "/path/to/editor-data"`. The application never needs a network connection.
