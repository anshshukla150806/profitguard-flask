# Profit Guider - Stock, Sales and Profit-Loss Management System

A web app for small shopkeepers: stock with expiry batches, billing with percentage/fixed discounts,
profit and loss after discount, expiry write-offs, demand prediction and reports, plus:
- **Customer udhaar (credit)** with a due date per bill, part payments, overdue alerts and a ready-made WhatsApp/UPI reminder
- **Supplier dues** (what you owe suppliers and by when)
- **Expenses** (rent, electricity, salary) so net profit is real
- **Credit control:** overdue customers are blocked from new udhaar; optional credit limit per customer; write off bad debt as a loss
- **Returns** from any bill (stock and profit corrected), **decimal quantities** (0.5 kg), **Backup** (JSON) and **Export CSV** buttons
- **Stock count** (shelf vs system, shortage recorded as loss), **barcode / search box** in billing, **WhatsApp bill sharing**, **customer history**
- **Staff login:** `cashier` / `1111` can only bill (no profit, stock editing, reports or money screens). Login as `owner` / `1234` for everything
- **Supplier reorder message** (from the predicted-demand list), **Change PIN** (owner can also reset the cashier PIN), **bills with shop name, address, GSTIN and GST included**, **day-summary WhatsApp message**, **profit-by-product chart**
- **Payment modes** on every bill (Cash / UPI / Credit) and a **daily cash closing** (cash you should have vs counted)

**Stack:** HTML + CSS + JavaScript (frontend) | Python Flask (backend) | SQLite (database, file `shop.db`)

## Quickest way to run (Windows)
Extract the zip, open the `profit-guider` folder and **double-click `run.bat`**. It installs Flask, starts the app and opens the browser.
(Mac/Linux: run `sh run.sh`.) Login: owner / 1234.

## Run in VS Code
1. Install Python 3.9+ from python.org (tick "Add Python to PATH").
2. In VS Code: File > Open Folder > select the `profit-guider` folder.
3. Open the terminal (Ctrl + `) and run:
       pip install -r requirements.txt
       python app.py
   (On Mac/Linux use `python3`.)
4. Open http://127.0.0.1:5000 in your browser.
5. Login: **owner** / **1234**

## Where is my data stored?
In `shop.db` (SQLite), created next to `app.py` on first run. Every bill, stock change and write-off is saved
there automatically, so data stays after you close the browser or stop the server.
Tables: users, products, batches, sales, sale_items, losses, parties (customers and suppliers), entries (credit given/received, bought/paid), expenses, meta.
To look inside: install the "SQLite Viewer" extension in VS Code and open `shop.db`.
To start fresh: stop the server and delete `shop.db` (demo data is loaded again on next login).

## Project files
```
profit-guider/
  app.py              Flask server, login, SQLite tables, save/load API
  requirements.txt    Python dependency (Flask)
  run.bat / run.sh    One-click start (Windows / Mac-Linux)
  .gitignore
  static/
    index.html        Page shell
    css/style.css     All styling (light + dark theme)
    js/app.js         Business logic (billing, discount, FIFO, prediction, reports)
  docs/
    FEATURES.md       List of unique features
  shop.db             Created on first run (your data)
```

## Notes for viva
- Passwords/PINs are stored hashed (werkzeug). Change the default PIN by editing `init_db()` before first run.
- Saving is one database transaction, so a save either fully happens or not at all.
- Demand prediction = units sold in the last 7 days (moving average); reorder = predicted + alert level - stock.

## Money tab - how to use
1. Money > Customers > add a customer (name, phone). Save your shop name and UPI ID at the bottom (used in reminders).
2. Billing: choose **Credit (Udhaar)**, pick the customer and the due date (default 15 days), generate the bill. The amount is added to their balance.
3. When they pay, Money > Record an entry > "Received payment". Payments clear the oldest bills first.
4. Overdue customers appear on Home. Press **Remind** to open a WhatsApp message with the amount and UPI details.
5. Money > Suppliers works the same way for what you owe. Money > Cash closing gives the end-of-day cash tally.
Note: reminders are sent by you (WhatsApp opens with the text filled in); automatic SMS needs a paid service.

## Change the look (UI)
- **Colors:** open `static/css/style.css`, edit the variables at the top (`--pri` main color, `--bg` background, `--card`, `--ink` text, `--good`/`--bad`). Dark-mode colors are right below.
- **Font / sizes:** `body{...}` and `.btn`, `.card`, `nav button` in the same file.
- **Tabs, screens, text:** `static/js/app.js` (search for `function home`, `function bill`, `function stock`, `function money`, `function rep`, `function smart`).
- **Page title / fonts link:** `static/index.html`.
- After editing, save and refresh the browser (Ctrl + F5). The server does not need a restart for CSS/JS changes.
