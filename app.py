"""Profit Guider - Stock, Sales and Profit-Loss Management System (Flask + SQLite).
Run:  python app.py   then open http://127.0.0.1:5000
All data is stored permanently in the file shop.db next to this script."""
import os, sqlite3, json
from flask import Flask, request, jsonify, session, send_from_directory
from werkzeug.security import generate_password_hash, check_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "shop.db")
app = Flask(__name__, static_folder=os.path.join(BASE, "static"), static_url_path="/static")
app.secret_key = os.environ.get("SECRET_KEY", "profit-guider-dev-key-change-me")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, pin_hash TEXT NOT NULL, role TEXT DEFAULT 'owner');
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, cost REAL NOT NULL, price REAL NOT NULL, min_level INTEGER NOT NULL DEFAULT 0, barcode TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS batches(id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, qty INTEGER NOT NULL, expiry TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sales(id INTEGER PRIMARY KEY, sale_date TEXT NOT NULL, subtotal REAL, discount REAL, total REAL, profit REAL, mode TEXT DEFAULT 'cash', party_id INTEGER);
CREATE TABLE IF NOT EXISTS sale_items(id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE, product_id INTEGER, name TEXT, qty INTEGER, price REAL, cost REAL);
CREATE TABLE IF NOT EXISTS losses(id INTEGER PRIMARY KEY AUTOINCREMENT, loss_date TEXT, name TEXT, qty INTEGER, cost REAL, reason TEXT);
CREATE TABLE IF NOT EXISTS parties(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT, credit_limit REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY, party_id INTEGER NOT NULL REFERENCES parties(id) ON DELETE CASCADE, type TEXT NOT NULL, amount REAL NOT NULL, entry_date TEXT, due_date TEXT, note TEXT, mode TEXT, sale_id INTEGER);
CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY, exp_date TEXT, note TEXT, amount REAL NOT NULL, mode TEXT);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
"""

def _sale(d, s):
    d.update(json.loads(s["extra"] or "{}"))   # returns / original total
    return d

def db():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys=ON")
    return c

def init_db():
    with db() as c:
        c.executescript(SCHEMA)
        for tbl, col in (("sales", "mode TEXT DEFAULT 'cash'"), ("sales", "party_id INTEGER"), ("sales", "extra TEXT"), ("parties", "credit_limit REAL DEFAULT 0"), ("users", "role TEXT DEFAULT 'owner'"), ("products", "barcode TEXT DEFAULT ''")):   # upgrade an older shop.db
            try: c.execute("ALTER TABLE " + tbl + " ADD COLUMN " + col)
            except sqlite3.OperationalError: pass
        if not c.execute("SELECT 1 FROM users").fetchone():
            c.execute("INSERT INTO users(username,pin_hash) VALUES(?,?)", ("owner", generate_password_hash("1234")))
        if not c.execute("SELECT 1 FROM users WHERE username='cashier'").fetchone():
            c.execute("INSERT INTO users(username,pin_hash,role) VALUES(?,?,?)", ("cashier", generate_password_hash("1111"), "cashier"))

def need_login():
    return None if session.get("user") else (jsonify(error="login required"), 401)

@app.get("/")
def home():
    return send_from_directory(app.static_folder, "index.html")

@app.post("/api/login")
def login():
    j = request.get_json(force=True, silent=True) or {}
    with db() as c:
        u = c.execute("SELECT * FROM users WHERE username=?", (str(j.get("username", "")),)).fetchone()
    if u and check_password_hash(u["pin_hash"], str(j.get("pin", ""))):
        session["user"] = u["username"]
        session["role"] = u["role"] or "owner"
        return jsonify(user=u["username"], role=u["role"] or "owner")
    return jsonify(error="wrong username or PIN"), 401

@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)

@app.get("/api/me")
def me():
    return jsonify(user=session.get("user"), role=session.get("role", "owner"))

@app.post("/api/change_pin")
def change_pin():
    bad = need_login()
    if bad: return bad
    j = request.get_json(force=True, silent=True) or {}
    new = str(j.get("new", ""))
    if len(new) < 4:
        return jsonify(error="New PIN must be at least 4 characters"), 400
    target = session["user"]
    with db() as c:
        if j.get("target") == "cashier" and session.get("role") == "owner":
            target = "cashier"          # the owner may reset the cashier's PIN
        else:
            u = c.execute("SELECT * FROM users WHERE username=?", (target,)).fetchone()
            if not u or not check_password_hash(u["pin_hash"], str(j.get("old", ""))):
                return jsonify(error="Current PIN is wrong"), 403
        c.execute("UPDATE users SET pin_hash=? WHERE username=?", (generate_password_hash(new), target))
    return jsonify(ok=True)

@app.get("/api/state")
def get_state():
    bad = need_login()
    if bad: return bad
    with db() as c:
        seeded = c.execute("SELECT v FROM meta WHERE k='seeded'").fetchone() is not None
        products = []
        for p in c.execute("SELECT * FROM products ORDER BY id"):
            b = [{"q": r["qty"], "exp": r["expiry"]} for r in c.execute("SELECT qty,expiry FROM batches WHERE product_id=? ORDER BY id", (p["id"],))]
            products.append({"id": p["id"], "name": p["name"], "cost": p["cost"], "price": p["price"], "min": p["min_level"], "barcode": p["barcode"] or "", "qty": 0, "batches": b})
        sales = []
        for s in c.execute("SELECT * FROM sales ORDER BY id"):
            items = [{"pid": r["product_id"], "name": r["name"], "qty": r["qty"], "price": r["price"], "cost": r["cost"]}
                     for r in c.execute("SELECT * FROM sale_items WHERE sale_id=? ORDER BY id", (s["id"],))]
            sales.append(_sale({"id": s["id"], "date": s["sale_date"], "items": items, "sub": s["subtotal"], "disc": s["discount"], "total": s["total"], "profit": s["profit"], "mode": s["mode"] or "cash", "pid": s["party_id"]}, s))
        losses = [{"date": r["loss_date"], "name": r["name"], "qty": r["qty"], "cost": r["cost"], "reason": r["reason"]} for r in c.execute("SELECT * FROM losses ORDER BY id")]
        parties = [{"id": r["id"], "kind": r["kind"], "name": r["name"], "phone": r["phone"] or "", "limit": r["credit_limit"] or 0} for r in c.execute("SELECT * FROM parties ORDER BY id")]
        entries = [{"id": r["id"], "pid": r["party_id"], "type": r["type"], "amount": r["amount"], "date": r["entry_date"], "due": r["due_date"] or "", "note": r["note"] or "", "mode": r["mode"], "saleId": r["sale_id"]} for r in c.execute("SELECT * FROM entries ORDER BY id")]
        expenses = [{"id": r["id"], "date": r["exp_date"], "note": r["note"], "amount": r["amount"], "mode": r["mode"]} for r in c.execute("SELECT * FROM expenses ORDER BY id")]
        st = c.execute("SELECT v FROM meta WHERE k='settings'").fetchone()
    return jsonify(seeded=seeded, products=products, sales=sales, losses=losses, parties=parties, entries=entries, expenses=expenses, settings=json.loads(st["v"]) if st else {})

@app.post("/api/state")
def save_state():
    """Saves the whole shop state in ONE transaction (all-or-nothing)."""
    bad = need_login()
    if bad: return bad
    j = request.get_json(force=True, silent=True) or {}
    try:
        with db() as c:
            for t in ("batches", "sale_items", "sales", "losses", "entries", "parties", "expenses", "products"):
                c.execute(f"DELETE FROM {t}")
            for p in j.get("products", []):
                c.execute("INSERT INTO products(id,name,cost,price,min_level,barcode) VALUES(?,?,?,?,?,?)",
                          (int(p["id"]), str(p["name"]), float(p["cost"]), float(p["price"]), int(p.get("min", 0)), str(p.get("barcode", ""))))
                for b in p.get("batches", []):
                    c.execute("INSERT INTO batches(product_id,qty,expiry) VALUES(?,?,?)", (int(p["id"]), float(b["q"]), str(b.get("exp", ""))))
            for s in j.get("sales", []):
                c.execute("INSERT INTO sales(id,sale_date,subtotal,discount,total,profit,mode,party_id,extra) VALUES(?,?,?,?,?,?,?,?,?)",
                          (int(s["id"]), str(s["date"]), float(s["sub"]), float(s["disc"]), float(s["total"]), float(s["profit"]), str(s.get("mode") or "cash"), s.get("pid"), json.dumps({k: s[k] for k in ("rets", "total0") if s.get(k) is not None})))
                for i in s.get("items", []):
                    c.execute("INSERT INTO sale_items(sale_id,product_id,name,qty,price,cost) VALUES(?,?,?,?,?,?)",
                              (int(s["id"]), i.get("pid"), str(i["name"]), float(i["qty"]), float(i["price"]), float(i["cost"])))
            for l in j.get("losses", []):
                c.execute("INSERT INTO losses(loss_date,name,qty,cost,reason) VALUES(?,?,?,?,?)",
                          (str(l["date"]), str(l["name"]), float(l["qty"]), float(l["cost"]), str(l.get("reason", ""))))
            for p in j.get("parties", []):
                c.execute("INSERT INTO parties(id,kind,name,phone,credit_limit) VALUES(?,?,?,?,?)", (int(p["id"]), str(p["kind"]), str(p["name"]), str(p.get("phone", "")), float(p.get("limit") or 0)))
            for e in j.get("entries", []):
                c.execute("INSERT INTO entries(id,party_id,type,amount,entry_date,due_date,note,mode,sale_id) VALUES(?,?,?,?,?,?,?,?,?)",
                          (int(e["id"]), int(e["pid"]), str(e["type"]), float(e["amount"]), str(e.get("date", "")), str(e.get("due", "")), str(e.get("note", "")), str(e.get("mode", "")), e.get("saleId")))
            for x in j.get("expenses", []):
                c.execute("INSERT INTO expenses(id,exp_date,note,amount,mode) VALUES(?,?,?,?,?)", (int(x["id"]), str(x["date"]), str(x["note"]), float(x["amount"]), str(x.get("mode", "cash"))))
            c.execute("INSERT OR REPLACE INTO meta(k,v) VALUES('settings',?)", (json.dumps(j.get("settings", {})),))
            c.execute("INSERT OR REPLACE INTO meta(k,v) VALUES('seeded','1')")
    except (KeyError, ValueError, TypeError) as e:
        return jsonify(error="bad data: %s" % e), 400
    return jsonify(ok=True)

init_db()
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
