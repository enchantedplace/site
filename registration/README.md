# Walk registration

People register for a small walk at `/gatherings/walks/` and pay by card or Interac e-transfer. The dates, places and registrations live in a private Google Sheet. `Code.gs` runs inside that sheet and connects it to the website and to Stripe, which takes the payment.

## Set up, once

1. In Google Drive, make a new Google Sheet called "Walk registration". Choose **Extensions > Apps Script**, replace what is there with `Code.gs`, and save.
2. Card payments (skip 2, 3 and 7 to start with e-transfer only; the card choice then stays hidden). In Stripe, start in a **sandbox** (practice payments). Create a **restricted key** with *Checkout Sessions: Write* and nothing else.
3. In Apps Script, open **Project Settings > Script properties** and add `STRIPE_KEY` with that key. Never put the key in this repository, an email or a chat.
4. Reload the sheet. Choose **Walks > Set up this sheet** and allow access.
5. In Apps Script choose **Deploy > New deployment > Web app**, run as **Me**, access **Anyone**. Copy the address that ends in `/exec`.
6. Put that address in `data-endpoint` on the `#dates` section of `gatherings/walks/index.html`.
7. Register once with Stripe's practice card, 4242 4242 4242 4242. When it works, replace `STRIPE_KEY` with a live restricted key.

If `Code.gs` changes later: **Deploy > Manage deployments > Edit > New version**, so the address stays the same.

## Day to day

- **Show a walk:** set its status to `listed` in the Walks tab to show its letter without registration, or `open` to take registrations. `draft` and `closed` walks never show.
- **An e-transfer arrives:** match the code in its message, then set that registration to `paid`. The confirmation email goes out within ten minutes. If one is two days late, you get a reminder; the place stays held until you set it to `expired`.
- **Dates** are typed as `2027-12-31`. A walk leaves the site at the end of the day before.
- **Card payments:** an unpaid place is held for about half an hour, then freed.
- **Someone cancels:** refund them in Stripe or by e-transfer, then change their status to `refunded`. Their place opens again.
- **Two days before:** write to everyone with the meeting place. The page and the confirmation email promise this, and nothing sends it for you.
- **Too few people:** an email arrives seven days before. Set the walk to `closed`, refund each guest, and write to them.
