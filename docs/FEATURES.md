# Profit Guider - Unique Features

## What makes it different from a basic billing app
1. **Real profit, not just sales.** Profit is calculated after discount, minus expiry write-offs, bad-debt write-offs and expenses (rent, electricity, salary), so the net profit shown is the true figure.
2. **Expiry-aware stock (FIFO batches).** Every product holds multiple batches with expiry dates. Billing always sells the earliest-expiring batch first, expired batches are never sold, and "expiring in N days - sell first or offer a discount" alerts appear on Home.
3. **Udhaar (credit) management built for Indian shops.** Due date per bill, part payments that clear the oldest bill first, overdue alerts, optional credit limit per customer, and automatic blocking of new credit for overdue customers.
4. **One-tap WhatsApp + UPI reminders.** Overdue customers get a pre-filled WhatsApp message with the amount and a UPI payment link. Bills and the day summary can also be shared on WhatsApp.
5. **Supplier dues + auto reorder message.** Tracks what you owe suppliers and by when, and generates a reorder message from predicted demand.
6. **Demand prediction.** Predicted demand = units sold in the last 7 days (moving average). Reorder quantity = predicted + alert level - current stock. Slow-moving stock (no sales in 30 days) is flagged.
7. **Stock count (shelf vs system).** Enter what is physically on the shelf; any shortage is recorded as a loss.
8. **Returns from any bill.** Stock and profit are corrected automatically.
9. **Daily cash closing.** Cash you should have (cash sales + cash received - cash expenses) vs cash you counted.
10. **Payment modes on every bill.** Cash / UPI / Credit.
11. **Two roles.** Owner sees everything; cashier can only bill (no profit, stock editing, reports or money screens). Owner can reset the cashier PIN.
12. **GST bills.** Shop name, address and GSTIN on the bill, printable.
13. **Decimal quantities** (0.5 kg) and **barcode/search** in billing.
14. **Customer history** and a **profit-by-product chart**.
15. **Backup (JSON) and Export (CSV)** buttons.
16. **Works offline on one PC.** No cloud, no paid service: Flask + SQLite, data in a single `shop.db` file.
17. **Light and dark theme**, mobile friendly layout, large touch-friendly buttons.

18. **Smart tab:** today's to-do list, smart discount for expiring stock (never below cost), daily break-even target, busiest weekday chart, ABC analysis by profit, and top customers.

## Technical points (for viva)
- PINs are hashed (werkzeug), never stored as plain text.
- The whole state is saved in ONE database transaction: a save fully happens or not at all.
- Old `shop.db` files are auto-upgraded (missing columns are added on startup).
- Frontend and backend are separate: the browser talks to the server through a small JSON API (`/api/login`, `/api/state`, `/api/change_pin`).
