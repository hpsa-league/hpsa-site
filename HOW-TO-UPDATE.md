# How to update the HPSA website

You do not need to know how to code. Almost everything is one of these three jobs.

## 1. Show your real standings and leaders

The site reads your Google Sheet charts. Right now it shows **sample data** until you add your links.

1. Open the workbook. Choose **File > Share > Publish to web**.
2. In the first box pick **one tab** (for example, Monday Standings). Do not pick "Entire document".
3. In the second box pick **Comma-separated values (.csv)**, then click **Publish**.
4. Copy the link.
5. Open `config.js`. Under `divisions`, paste the link between the quote marks:

   ```
   monday: {
     name: "Monday",
     label: "Division 5",
     standingsUrl: "PASTE THE STANDINGS LINK HERE",
     leadersUrl: "PASTE THE LEADERS LINK HERE"
   },
   ```
6. Repeat for Tuesday and Wednesday.

The first row of each tab must be the column headings (for example Pos, Team, W, L, T, D, Pct, Strk). The site shows whatever columns your tab has, in the same order, and visitors can click any heading to sort.

When someone enters a score in the form, your formulas update the tab and the site follows within a few minutes.

## 2. Change the countdown

Open `config.js` and find `countdown`. Add, change or remove lines in the list:

```
{ label: "Opening Day",    date: "2027-05-03 18:30" },
{ label: "Playoffs Begin", date: "2027-09-07 18:30" }
```

- Use 24-hour Toronto time: `YYYY-MM-DD HH:MM`.
- The site always counts down to the next date that has not passed yet, so you can add the whole season at once.
- Keep a comma after every line except the last.

**Easier option:** keep the countdown list in its own Google Sheet tab with two columns named `Label` and `Date`, publish that tab as CSV, and paste the link into `sheetUrl`. Then you never need to open `config.js` for countdowns.

## 3. Add or change team logos

1. Make the file name the team name in lowercase with dashes instead of spaces, and remove apostrophes:
   - Globo Gym Purple Cobras becomes `globo-gym-purple-cobras.png`
   - Rosie's Degenerates becomes `rosies-degenerates.png`
   - nWo becomes `nwo.png`
2. Upload it into the `logos` folder. `.png`, `.jpg` and `.webp` all work. Square images look best.
3. A team with no logo shows a coloured badge with its initials, so nothing breaks while you collect them.

If a team name changes, rename its logo file to match, or add a line under `logos` in `config.js` that points the new name to the old file.

## Changing the menu or page text

- **Menu names and links:** `config.js`, under `nav`.
- **Colours:** the top of `styles.css`. `--blue`, `--red` and `--navy` control the whole site.
- **Page wording:** open the page's `.html` file (for example `rules.html`) and edit the text between the tags. Pages marked "coming soon" are ready to be built out.

## Publishing changes (GitHub Pages)

1. Open the repository on github.com and click the file you want to change.
2. Click the pencil icon, make the change, then click **Commit changes**.
3. Wait one to two minutes, then refresh the site.

To upload a logo: open the `logos` folder, click **Add file > Upload files**, then **Commit changes**.

GitHub keeps every earlier version, so any change can be undone from the file's **History**.

## If something looks wrong

| What you see | Most likely cause |
| --- | --- |
| "Can't be shown right now" under standings | The tab is no longer published, or the link in `config.js` was pasted wrong. Publish again and re-paste. |
| Standings show sample teams | The link in `config.js` is still empty. |
| A column is missing or in the wrong place | The column heading was renamed or moved in the sheet. |
| A logo does not appear | The file name does not match the team name. Check spelling, dashes and the extension. |
| The whole page is blank | A quote mark or comma was deleted in `config.js`. Use **History** on GitHub to go back one version. |
| Numbers are a few minutes old | Published sheets can lag a little. This is normal. |

## Keep a backup

Download the whole repository as a zip from GitHub (**Code > Download ZIP**) once in a while and keep it in your shared league folder.


## Rules, documents and fields pages

- **Rules and Resources** is a drop-down menu with **Rules and Documents** and **Fields**.
- **Rules and Documents** (`rules.html`) lists the league documents as buttons. Each document is its own page: `rules-condensed.html` (Condensed Rules), `rules-variations.html` (Variations From Softball Canada) and `rules-league.html` (League Specific Rules).
- **To change the wording** (about twice a year): on GitHub open the page's file, click the pencil icon, change the words between the tags (leave the `<` `>` parts alone), and commit. Or send the new text to Claude and upload the changed file. When you change the date, change it in the page heading, the "Revised" line and the button on `rules.html`.
- **To add a document:** copy one of the pages, change the text, and add a new `<li>` button to `rules.html`.
- **Fields** (`fields.html`) shows each diamond's address, a map and a directions link. To change an address, edit it in the file (in both the address line and the map and directions links).
