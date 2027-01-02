# Walk registration

People register and pay for a small walk at `/walks/`. The dates, places and registrations live in a private Google Sheet. `Code.gs` runs inside that sheet and connects it to the website and to Stripe, which takes the payment.

## Set up, once

1. In Google Drive, make a new Google Sheet called "Walk registration". Choose **Extensions > Apps Script**, replace what is there with `Code.gs`, and save.
2. In Stripe, start in a **sandbox** (practice payments). Create a **restricted key** with *Checkout Sessions: Write* and nothing else.
3. In Apps Script, open **Project Settings > Script properties** and add `STRIPE_KEY` with that key. Never put the key in this repository, an email or a chat.
4. Reload the sheet. Choose **Walks > Set up this sheet** and allow access.
5. In Apps Script choose **Deploy > New deployment > Web app**, run as **Me**, access **Anyone**. Copy the address that ends in `/exec`.
6. Put that address in `data-endpoint` on the `#dates` section of `walks/index.html`.
7. Register once with Stripe's practice card, 4242 4242 4242 4242. When it works, replace `STRIPE_KEY` with a live restricted key.

If `Code.gs` changes later: **Deploy > Manage deployments > Edit > New version**, so the address stays the same.

## Day to day

- **Open a walk:** set its status to `open` in the Walks tab. It shows on the site straight away. `draft` and `closed` walks never show.
- **Dates** are typed as `2027-12-31`. A walk leaves the site at the end of the day before.
- **Places:** an unpaid place is held for about half an hour, then freed.
- **Someone cancels:** refund them in Stripe, then change their status to `refunded`. Their place opens again.
- **Two days before:** write to everyone with the meeting place. The page and the confirmation email promise this, and nothing sends it for you.
- **Too few people:** an email arrives seven days before. Set the walk to `closed`, refund each payment in Stripe, and write to the guests.
