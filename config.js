/* ==========================================================================
   HPSA SITE SETTINGS  -  this is the one file you edit for most changes.
   Only change the text between the quote marks. Keep the commas and quotes.
   ========================================================================== */

window.HPSA = {

  /* ---- Names ---------------------------------------------------------- */
  siteName: "HPSA",
  fullName: "Hendon Park Sports Association",

  /* ---- COUNTDOWN (top of the home page) -------------------------------
     You can change the countdown as many times as you like. List every
     event you want, and the site always counts down to the NEXT one that
     hasn't happened yet. When one passes, it moves to the next on its own.

     Date format:  "YYYY-MM-DD HH:MM"  in 24-hour time, Toronto time.
     Example: "2027-05-03 18:30"  means May 3, 2027 at 6:30 PM.

     EASIER OPTION: keep the list in a Google Sheet instead (columns named
     Label and Date), publish that tab as CSV, and paste the link in
     sheetUrl below. Then you never have to touch this file for countdowns.
     If sheetUrl has a link, it is used instead of the list below.         */
  countdown: {
    sheetUrl: "",
    events: [
      { label: "Final Payment Due", date: "2027-02-28 23:59" }   // end of day, Toronto time
    ],
    afterMessage: "Final payment is now due. Pick your division below for the latest standings."
  },

  /* ---- LEAGUE SCHEDULE -------------------------------------------------
     Paste the published CSV link of the combined "Site Schedule" tab here
     (see HOW-TO-UPDATE.md, section 6). One tab feeds the Schedule page,
     every division page and every team page. While this is empty, the
     per-division scheduleUrl links below (or sample data) are used.        */
  scheduleUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRD_CCRnVBBfNP5mGxBJGKMsEACf19ULHiqohT89BAuP685WaeoqSgL9bv_Eok_KN8bfPDMXTxXSANX/pub?gid=270377199&single=true&output=csv",

  /* What the schedule shows. Set any of these to true to bring it back:
       date   : the day and date of each game, e.g. "Monday May 4" (off: just "Monday")
       week   : "Week 1" headings
       status : labels such as Forfeit or Rain Out                           */
  scheduleDisplay: { date: true, week: false, status: false },

  // How many game nights (or weeks) to show at a time on division and league schedules. 0 = show every game.
  schedulePageSize: 4,
  autoRefreshMinutes: 5,          // live-data pages reload themselves this often while someone is viewing them (0 = never)

  /* ---- PLAYOFFS --------------------------------------------------------
     Paste the published CSV link of the "playoffs" tab here
     (see HOW-TO-UPDATE.md, section 7). While it is empty the page shows
     a sample bracket.                                                     */
  playoffsUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRD_CCRnVBBfNP5mGxBJGKMsEACf19ULHiqohT89BAuP685WaeoqSgL9bv_Eok_KN8bfPDMXTxXSANX/pub?gid=473245405&single=true&output=csv",

  /* ---- CONTACT PAGE ----------------------------------------------------
     formUrl : the link of a Google Form (see HOW-TO-UPDATE.md, section 8).
               It is shown on the Contact page.
     email   : optional. Shown as a link under the form. Use a league
               address (not a personal one), because it is public.
     intro   : optional sentence above the form.
     While both are empty, the page says "coming soon".                    */
  contact: {
    formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSdiMmIYXGIyiukfIhnJG7OhAqaAYfCUVB3Z7JRj8GQUYJlpxA/viewform",
    email: "",
    intro: "Questions about the league, scores, schedules or joining a team? Send us a message and we will get back to you."
  },

  /* ---- HISTORY PAGE ----------------------------------------------------
     historyUrl : published CSV of the History tab (columns: Year, Division,
                  Champion; optional Runner-up, Notes). Until it is set, the
                  page shows the champions 2012 to 2025 built into the site. */
  historyUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTnZ-8nPF5-1kXSap1prBGp2YpKFoNqxl_99ClnpN5Kuy_YeLnhlfiMn_caPw9pL5FyAfVZlavu7-Zn/pub?gid=1364802130&single=true&output=csv",

  /* ---- DIVISIONS -------------------------------------------------------
     For each division, paste the "Publish to web" CSV link of the
     standings tab and the leaders tab (File > Share > Publish to web >
     choose the tab > Comma-separated values (.csv)).
     While a link is empty, the site shows SAMPLE data so you can see
     the layout.

     scheduleUrl is the published CSV of that division's schedule tab
     (columns: Date, Home Team, Away Team, Home Score, Away Score, Status).
     It feeds the Schedule page, the division page and every team page.    */
  divisions: {
    monday: {
      name: "Monday",
      aliases: ["Division 5"],
      scheduleUrl: "",
      standingsUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vST4tdwmHnIc2vsD2i8rw3ezjpMmjXbHuSQIzMPrZ9FNstdFRRxJ94D2b3r5RaoOufs1PiL9bZOqups/pub?gid=1161560956&single=true&output=csv",
      leadersUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vST4tdwmHnIc2vsD2i8rw3ezjpMmjXbHuSQIzMPrZ9FNstdFRRxJ94D2b3r5RaoOufs1PiL9bZOqups/pub?gid=2014465808&single=true&output=csv"
    },
    tuesday: {
      name: "Tuesday",
      aliases: ["Division 3"],
      scheduleUrl: "",
      standingsUrl: "",
      leadersUrl: ""
    },
    wednesday: {
      name: "Wednesday",
      aliases: ["Division 4"],
      scheduleUrl: "",
      standingsUrl: "",
      leadersUrl: ""
    }
  },

  /* ---- TEAM PAGES -------------------------------------------------------
     A team listed here gets its own page (click the team name in the
     standings): season totals plus a page for every game.
     The key is the team name in lowercase with dashes instead of spaces.

       seasonUrl : the published CSV of the team's season totals tab.
       gamesUrl  : the published CSV of ONE combined tab with a row for every
                   player in every game (see HOW-TO-UPDATE.md, section 4).
                   Leave it empty until that tab exists.                      */
  // Optional extras for any team (add inside the team's block, with commas):
  //   rosterUrl: "published link of the team's Roster tab (columns: Player Name, #, Position)",
  //   playoffSeasonUrl: "published link of the team's Playoff master stats tab",
  //   playoffGamesUrl: "published link of the team's All Playoff Games tab",
  teams: {
    "globo-gym-purple-cobras": {
      name: "Globo Gym Purple Cobras",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjNZnxVqpb9HJbDiQSDGT_nzoWD6q58R7FSRsMRmdx1zetfIDk3Qvz_DpeuRPicxsYx0MaETacrzrO/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjNZnxVqpb9HJbDiQSDGT_nzoWD6q58R7FSRsMRmdx1zetfIDk3Qvz_DpeuRPicxsYx0MaETacrzrO/pub?gid=217381119&single=true&output=csv",
      playoffSeasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjNZnxVqpb9HJbDiQSDGT_nzoWD6q58R7FSRsMRmdx1zetfIDk3Qvz_DpeuRPicxsYx0MaETacrzrO/pub?gid=338023727&single=true&output=csv",
      playoffGamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjNZnxVqpb9HJbDiQSDGT_nzoWD6q58R7FSRsMRmdx1zetfIDk3Qvz_DpeuRPicxsYx0MaETacrzrO/pub?gid=267048505&single=true&output=csv"
    },
    "crew": {
      name: "Crew",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRok8fnPsReQCVvcvDoHyjTMHN8idZ2VnHasc8s_ilxbnnyogQ2HHPgleiKpnRzFYzjbl_o44ta32aw/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRok8fnPsReQCVvcvDoHyjTMHN8idZ2VnHasc8s_ilxbnnyogQ2HHPgleiKpnRzFYzjbl_o44ta32aw/pub?gid=217381119&single=true&output=csv"
    },
    "dodgers": {
      name: "Dodgers",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT9GQqmqABE5e4xVWXueCN5Umzl49AEMqh_2gYr5mCrKBzEOEcoEj4_xltsZYUZrbkR4YxeF7BMqcmX/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT9GQqmqABE5e4xVWXueCN5Umzl49AEMqh_2gYr5mCrKBzEOEcoEj4_xltsZYUZrbkR4YxeF7BMqcmX/pub?gid=217381119&single=true&output=csv"
    },
    "vendetta": {
      name: "Vendetta",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQwIGjtfGKsf5aXUDS1rb0v3xR7f9Ch8qR-mI3PNkRT4pt5D1A3-8NZkmHefHnMtOKFy1gQSNQagn81/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQwIGjtfGKsf5aXUDS1rb0v3xR7f9Ch8qR-mI3PNkRT4pt5D1A3-8NZkmHefHnMtOKFy1gQSNQagn81/pub?gid=217381119&single=true&output=csv"
    },
    "shift-disturbers": {
      name: "Shift Disturbers",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS6bp6OYqzmCHp57lzJp652qBX_uCvwu8C4UolhVDMiMZQ8IslmxbahNDqUcTxcvJ4-lT_Rp-0AV8cC/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS6bp6OYqzmCHp57lzJp652qBX_uCvwu8C4UolhVDMiMZQ8IslmxbahNDqUcTxcvJ4-lT_Rp-0AV8cC/pub?gid=217381119&single=true&output=csv"
    },
    "rosies-degenerates": {
      name: "Rosie's Degenerates",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRc4Q2SkDOFv517kImPHbX8g-2VtNKshAr-c917r48l7k5M8chZ2av_4VoHx2jfvGanFuWRkPC0EoeX/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRc4Q2SkDOFv517kImPHbX8g-2VtNKshAr-c917r48l7k5M8chZ2av_4VoHx2jfvGanFuWRkPC0EoeX/pub?gid=217381119&single=true&output=csv"
    },
    "gugger": {
      name: "Gugger",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjEvJ9Lu7Rsl2pcCseDjLeVDarI-vzusqJtM_b9ON8dMJZ5iiwI6NLb7sGUMYhAD6_1YMzuWsik4j7/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjEvJ9Lu7Rsl2pcCseDjLeVDarI-vzusqJtM_b9ON8dMJZ5iiwI6NLb7sGUMYhAD6_1YMzuWsik4j7/pub?gid=217381119&single=true&output=csv"
    },
    "face-melters": {
      name: "Face Melters",
      division: "monday",
      seasonUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQBdGNr51lnkCF8wLdFWdR0C-S-tbH1apm3BjFRsOXu_ArLDvjVYWKZn1aasRBSWwRmXW3yq5O6HgeW/pub?gid=0&single=true&output=csv",
      gamesUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQBdGNr51lnkCF8wLdFWdR0C-S-tbH1apm3BjFRsOXu_ArLDvjVYWKZn1aasRBSWwRmXW3yq5O6HgeW/pub?gid=217381119&single=true&output=csv"
    }
  },

  /* In the leaders table, these stats rank lowest-first when sorted
     (so the first click on ERA shows the best, i.e. lowest, ERA).         */
  lowerIsBetter: ["ERA", "WHIP"],

  /* How many leaders to show before "Show all". */
  leadersToShow: 10,

  /* ---- TEAM LOGOS ------------------------------------------------------
     To add a logo: upload an image into the "logos" folder, named after
     the team in lowercase with dashes instead of spaces, e.g.
         Globo Gym Purple Cobras  ->  logos/globo-gym-purple-cobras.png
         Rosie's Degenerates      ->  logos/rosies-degenerates.png
         nWo                      ->  logos/nwo.png
     .png, .jpg and .webp all work. A team with no logo gets a coloured
     badge with its initials.
     If a file name doesn't follow that pattern, list it here instead:     */
  logos: {
    // "Team Name": "logos/some-other-file-name.png"
  },
  logoExtensions: ["png", "jpg", "webp"],

  /* ---- MENU ------------------------------------------------------------ */
  nav: [
    { label: "Divisions", children: [
      { label: "Monday",    href: "monday.html", division: "monday" },
      { label: "Tuesday",   href: "tuesday.html", division: "tuesday" },
      { label: "Wednesday", href: "wednesday.html", division: "wednesday" }
    ]},
    { label: "Schedule",             href: "schedule.html" },
    { label: "Playoffs",             href: "playoffs.html" },
    { label: "Rules and Resources", children: [
      { label: "Rules and Documents", href: "rules.html" },
      { label: "Fields",              href: "fields.html" }
    ]},
    { label: "Community Businesses", href: "businesses.html" },
    { label: "Free Agency",          href: "free-agency.html" },
    { label: "HPSA History",         href: "history.html" },
    { label: "Contact Us",           href: "contact.html" }
  ]
};
