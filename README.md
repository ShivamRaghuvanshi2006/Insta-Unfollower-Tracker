# Insta Unfollower Tracker

A local-only web tool that compares your own official Instagram data export to show:

- People you follow who **don't follow you back**
- People who follow you that **you don't follow back**
- **Mutual** followers

No login, cookies, scraping, or uploads. Your files never leave the browser tab: the app reads them with the File API and makes no network requests.

**Try it:** open `index.html` in a modern browser (double-click it), or serve the folder with any static server.

## How to get your export

1. In Instagram, open **Accounts Center → Your information and permissions → Download your information**.
2. Select **Followers and following** and choose **JSON** as the format.
3. Request the download and unzip it when it arrives.
4. In this app, choose:
   - `followers_1.json` (and any other `followers_*.json` files) in **Followers**
   - `following.json` in **Following**

The tool accepts Instagram's known JSON shapes (`[...]` for followers, `{"relationships_following":[...]}` for following), matches usernames case-insensitively, and lists each username once.

## Features

- File pickers for the official exports
- Filter, copy, and CSV export for the selected result
- CSV cells are quoted and spreadsheet formula prefixes are neutralized
- Clear error messages for invalid JSON or unrecognized exports
- No persistence: closing or refreshing the tab clears loaded data

## Run and test

There is no build step.

```bash
npm test
```

Open `index.html` directly, or run `python -m http.server 8080` and visit `http://localhost:8080`.

GitHub Actions runs the tests on pushes and pull requests.

## Project layout

```text
index.html         Page markup
styles.css         Interface styles
logic.js           Pure export parsing/comparison (usable in Node and browser)
app.js             File loading, rendering, CSV download
tests/             Node test suite
```

## Limitations and responsible use

- This is an independent tool and is **not affiliated with Instagram or Meta**.
- Instagram can change its export format. If parsing fails, check that you selected **JSON** and that the file contains `followers_1.json` or `following.json`.
- Follower lists are a snapshot from when Instagram generated your export; live counts may differ.
- Only use exports from your own account. Do not use this project to scrape, automate interactions, or access anyone else's account.
- Earlier versions of this repository bundled a large third-party script that ran inside Instagram's web session. That approach has been removed in favor of this privacy-first local comparison.

## License

MIT License. See [LICENSE](LICENSE) for details.
