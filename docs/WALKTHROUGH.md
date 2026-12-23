# Owner walkthrough script (3 to 5 minutes)

For the screen recording the PRD asks for. Spoken in plain language. Start with a fresh tab at
`http://localhost:8080/` (or press **Reset demo** in the footer first) so the numbers match this script.

Use **one browser tab** for the whole recording. The demo keeps its data in that tab, so a second tab opened by hand starts
empty. Open the owner view from the footer link **Owner view**. Each owner screen has a **View on site** or **View recipe** link
that opens the result in the same tab; use the browser's Back button to return.
In the demo the owner view stands in for the WordPress shop manager screen; the tasks and words are the same.
The steps below are checked automatically by `python tests/walkthrough.py`.

---

**Intro (15 s)**
"This is where you'll run the shop day to day. Five things: prices and stock, orders, invoices, trade accounts, recipes."

**1. Change a price and stock, then see it on the site (50 s)**

1. Footer, **Owner view**. **Products and stock** opens first.
2. "Each pack size has its own price. Stock is counted in 100g pouches, so a 300g pack takes three."
3. Change the **200g** price from 24.99 to **23.99**. Change stock from 14 to **20**.
4. Click **Save changes**. Point at the line "Saved at … The shop shows the new prices and stock now."
5. Click **View on site**, pick **200g**. "There's the new price, and the per-100g price updated itself."

**2. Open an order and read it (40 s)**

1. Back to the owner view, **Orders**. "Newest first. Trade orders are marked."
2. Click order **#1042**. Read out: customer, address, items, total, status.
3. "When it's posted, I click **Mark as completed**." (Optional: click it.)

**3. Create a PDF invoice from that order (30 s)**

1. In order #1042 click **Create PDF invoice**. The invoice opens.
2. "Print it or save it as a PDF from here." Click **Save as PDF**; in the print window choose **Save as PDF** as the destination.
   "In the real shop the invoice plugin makes the PDF and attaches it to the order email."
3. Click **Back to order**.

**4. Approve a waiting trade account (45 s)**

1. **Trade accounts**. The badge shows 1 waiting.
2. Open **Rise & Crumb Bakery**. "Business name, contact, what they'd buy and roughly how much."
3. Click **Approve**. "They get an email with a link to set a password."
4. **Emails** tab: show the approval email in the list. "Until you approve, they never see a trade price."
5. Optional: **Trade tiers** tab. "These are sample prices. Change a discount here and the calculator follows, no code."

**5. Edit a recipe's ingredient and photo (45 s)**

1. **Recipes**. The ube latte is open.
2. On the milk line (1 cup) change the unit from **cup** to **ml** and the amount to **240**. The preview beside it now reads "240 ml milk …".
3. Under **Photo** click **Choose file** and pick any JPG or PNG.
4. Click **Save recipe**, then **View recipe**. "New photo, new amount, and if I double the servings it scales the new amount."

**Close (15 s)**
"That's the everyday work. Anything you change shows on the site straight away."

---

Notes for the recorder

- Speak to the owner, not to developers. Avoid "plugin", "database", "session".
- The demo keeps changes only in the open tab. Do not close it between takes; press **Reset demo** to restart a take.
- Real-shop differences to mention only if asked: payments are switched off; emails are shown in a list, not sent.
