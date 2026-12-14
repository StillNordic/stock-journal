<p align="center">
  <img src="build/icon.png" width="96" height="96" alt="Stock journal icon">
</p>

<h1 align="center">Stock journal</h1>

<p align="center">
  A private stock journal for your own computer.<br>
  Log your buys, sells, dividends and cash, and see your whole portfolio at a glance.<br>
  No account, no subscription, and your data never leaves your computer.
</p>

<p align="center">
  <a href="../../releases/latest/download/Stock-Journal-Setup.exe"><b>Download for Windows</b></a> ·
  <a href="../../releases/latest/download/Stock-Journal-mac-arm64.dmg"><b>Mac (Apple silicon)</b></a> ·
  <a href="../../releases/latest/download/Stock-Journal-mac-x64.dmg"><b>Mac (Intel)</b></a> ·
  <a href="../../releases/latest/download/Stock-Journal-linux-x64.AppImage"><b>Linux</b></a>
  <br>
  <a href="https://stillnordic.github.io/stock-journal/">Try it in your browser</a> ·
  <a href="../../releases/latest">All downloads</a>
</p>

<p align="center">
  <img src="docs/screenshot-dark.png" alt="Stock journal overview in dark mode" width="900">
</p>

## What it does

- **One clear overview.** Your total balance, what is in stocks and what is cash, and a chart of how it has grown over 1 month, 3 months, a year or all time.
- **Every trade in one journal.** Buys, sells and dividends with date, time, fees, currency, exchange rate and your own notes. Search and filter them.
- **Cash balance.** Log deposits and withdrawals to see what you have left to invest and your real gain on the money you put in.
- **Holdings.** Average cost, current value, unrealized and realized gains for each stock.
- **Year summary.** Gains, losses, dividends and fees per year, ready for your tax return.
- **Calculators.** How many shares you get for your money, target prices, position size, dividend yield and more.
- **Euro, dollar or krone.** Keep your journal in EUR, USD or NOK, show totals in any of them, and keep the exchange rate you used on each trade.
- **Dark or light mode**, or match your computer.
- **Your data, your files.** Import and export CSV, and back everything up as one file.
- **Starts empty with a short guide**, or open the example to look around first.

<p align="center">
  <img src="docs/screenshot-light.png" alt="Stock journal in light mode" width="900">
</p>

## Install

It takes about a minute. Pick your computer:

### Windows

1. Download **[Stock-Journal-Setup.exe](../../releases/latest/download/Stock-Journal-Setup.exe)** and open it.
2. Windows may show **"Windows protected your PC"** because the app isn't signed with a paid certificate.
   Click **More info**, then **Run anyway**.
3. Stock journal opens. It installs for your user only (no admin rights) and adds itself to the Start menu and desktop.

### Mac

1. Download the file for your Mac: **[Apple silicon](../../releases/latest/download/Stock-Journal-mac-arm64.dmg)** (M1 or newer) or **[Intel](../../releases/latest/download/Stock-Journal-mac-x64.dmg)**.
   Not sure? Apple menu > About This Mac: "Chip: Apple M…" means Apple silicon.
2. Open the file and drag **Stock journal** into **Applications**.
3. The first time you open it, macOS says it can't check the app for malicious software, because it isn't signed with a paid Apple certificate.
   Go to **System Settings > Privacy & Security**, scroll down and click **Open Anyway**.
   Or run this once in Terminal:
   ```
   xattr -dr com.apple.quarantine "/Applications/Stock journal.app"
   ```

### Linux

1. Download **[Stock-Journal-linux-x64.AppImage](../../releases/latest/download/Stock-Journal-linux-x64.AppImage)**.
2. Make it runnable and open it:
   ```
   chmod +x Stock-Journal-linux-x64.AppImage
   ./Stock-Journal-linux-x64.AppImage
   ```

### No install: use it in your browser

Open **[the web version](https://stillnordic.github.io/stock-journal/)**. It works the same, and saves your journal in that browser only.
Use **Back up** now and then to keep a copy as a file.

## Your data stays yours

- The desktop app saves your journal as `journal.json` in **Documents/Stock Journal**, as you work.
  It keeps a copy from each of the last 30 days you used it in the `backups` folder next to it.
- **Setup > Change folder** moves the journal, for example into a cloud drive folder so it is backed up for you.
  Use it on one computer at a time.
- **Back up** saves one file with the whole tracker and your data. It opens in any browser, even offline,
  and **Restore from backup** brings it back.
- There is no account, no analytics and no server. The only thing the app loads from the internet is its font
  (from Google Fonts). Without internet it uses your computer's own font.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer.

```
git clone https://github.com/StillNordic/stock-journal.git
cd stock-journal
npm install
npm start
```

- `app/index.html` is the whole interface: HTML, CSS and JavaScript in one file, with no build step.
  Press Ctrl+R (Cmd+R on Mac) in the app window after editing it.
- `main.js` opens the window and reads and writes the journal folder. `preload.js` lists what the page may ask the app to do.
- `npm run dist` builds an installer for the computer you are on, into `dist`.

Issues and pull requests are welcome.

## Making a release

1. Change `version` in `package.json`, for example to `1.3.0`, and commit.
2. Tag it and push the tag:
   ```
   git tag v1.3.0
   git push origin v1.3.0
   ```
3. GitHub Actions builds the Windows, Mac and Linux versions and publishes them as a release.
   The download links above always point to the newest release.

The web version is published to GitHub Pages from `app/` on every push to `main`.

## Good to know

Stock journal is a record-keeping tool, not financial advice. Its numbers are only as good as what you enter,
and the year summary is a help for your tax return, not a replacement for your tax authority's rules.

## License

[MIT](LICENSE)
