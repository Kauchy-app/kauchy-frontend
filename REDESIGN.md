# Kauchy frontend redesign (Dec 2026)

A visual and UX redesign of the existing pages. **No API endpoints, request
bodies or data shapes were changed.** Every backend path the app called before
is still called the same way.

## How to use it

1. Copy this folder over your project (or diff it against your repo first).
2. Make sure your usual `.env.local` has `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL`.
3. `npm install` (no new dependencies were added) and then `npm run dev`.

`tailwind.config.js` was removed on purpose. Tailwind v4 never loaded it, so its
animations and shadows silently did nothing. They now live in `src/app/globals.css`.

## Design system

- **Palette from the logo.** Royal indigo (#1A00AC) and marigold (#FFDB5C) replace the
  old generic blue (#1c6ef2). Tailwind's `blue-*` and `amber-*` scales are remapped
  in `globals.css`, so every existing utility picks up the brand automatically.
- **Type.** Inter for body text, Bricolage Grotesque for headings (both via `next/font`).
- **Motion kit** in `src/components/ui/motion.tsx`: FadeIn, Stagger, Pressable,
  CountUp, Badge, Skeleton, EmptyState. Page fade on navigation (`src/app/template.tsx`).
  Everything respects the phone's "reduce motion" setting.
- **Global toasts** restyled with motion (`src/context/ToastContext.tsx`), and browser
  `alert()` pop-ups on orders and the storefront were replaced with toasts.
- Added the missing `public/placeholder.svg` (10 files referenced it, but it did not exist).

## Flow changes

| Area | What changed |
| --- | --- |
| Navigation | One shared nav list (`src/lib/nav.ts`). Desktop rail and mobile tab bar now match. Mobile: Feed, Market, Create (vendors) or Search, Messages, Me. Wallet balance chip, alerts and cart live in the mobile top bar. |
| Me hub (`/account`) | Wallet card with top-up, orders and cart counts, links to saved posts, notifications, inventory, Kauch Studio, requests and profile. |
| Marketplace | The category filter was defined but never shown. It now appears as sticky chips with the search. The hero now describes real Kauchy features instead of generic stock promotions ("50% off", "fast shipping"). Skeleton loading and an empty state that points to Requests. |
| Cart → checkout | Items grouped by vendor (checkout creates one order per vendor). Wallet balance is checked before paying. If short, "Top up ₦X" sends you to the wallet with the amount pre-filled and a "Back to cart" button after Paystack. Animated success and failure sheets. |
| Wallet | Animated balance card, money in/out totals, quick top-up amounts, bottom-sheet forms. |
| Orders | Filter by all/buying/selling. Each order shows a progress timeline (placed → vendor accepts → QR handover → completed). The QR or scanner panel sits where it's needed. Reject asks for confirmation inline. Disputes are a bottom sheet. On mobile, the list and the detail are separate screens. |
| Feed | Branded loading skeleton and empty state, glass action buttons with tap animations, a double-tap heart burst with confetti, and amber prices on the product strip. "Add to cart" flies a marker to the cart icon, and the cart badge updates right away (it didn't before). |
| Sign-up | Progress bar across the 5 steps, animated step transitions, buyer/vendor picker as cards, password strength meter, branded side panel. |
| Requests | Fixed a bug where the page rendered a second copy of the navigation. Logged-out users now get the sign-in prompt instead of a hidden button. |
| Waitlist | Rebranded from "Upstart" to Kauchy. The broken logo image is fixed. |
| Inventory | Stats row, stock badges (sold out, low stock), skeletons and empty state. |
| Notifications, Search, Saved, Chat, Storefront | Typed icons, animated removal, search suggestions, skeletons, chat bubble and composer polish. |

## Things to check with real data

- **Order statuses.** The timeline treats `pending` as "waiting for vendor",
  `completed`/`successful` as done, and `expired`/`rejected`/`cancelled`/`failed`/`refunded`
  as failed. Any other status counts as "accepted". Adjust `isDone`/`isFailed` in
  `src/app/orders/page.tsx` if your backend uses other names.
- **Wallet withdrawal still isn't connected to the backend.** It only records a
  transaction in the browser, the same as before. Connect it once a withdrawal endpoint exists.
- **Waitlist.** The "2,000+ students already joined" line was removed because it was
  hard-coded. Add it back if you have a real number.

## Navigation pass

- **Back button + page title** on mobile inner pages (Cart, Wallet, Orders, Notifications, Saved, Edit profile, Inventory, Requests, Storefront, Kauch). Goes back in history, or to the parent tab if opened directly. Map lives in `src/lib/nav.ts` (`INNER_PAGES`).
- **Unread badges on tabs**: Messages shows unread message notifications; Me shows the other unread notifications.
- **Tap the active tab to jump to the top** of the page.
- **Desktop sidebar stays expanded with labels** on wide screens (xl, 1280px+); collapses to icons with hover-expand below that.
- **Quick jump** (`src/components/QuickJump.tsx`): Ctrl/⌘ K or `/` opens a menu to jump to any page or search the market. Also a "Jump to…" button in the sidebar.
- **First-visit welcome guide** (`src/components/WelcomeGuide.tsx`): 3 short slides, shown once (localStorage `kauchy_welcome_seen`).
- **Feed swipe hint**: "Swipe up for more" shows until the user swipes once (localStorage `kauchy_swiped`).

## Footer

- Rebuilt `src/components/Footer.tsx`: removed the old "Upstart" branding and the dead `#` links.
- Request call-to-action band, logo and tagline, and three link columns that use real app routes (Explore, Your account, Sell on Kauchy). Also a "Back to top" button and the current year.
- Terms, Privacy, social links and the contact email are set at the top of the file (`LEGAL_LINKS`, `SOCIAL_LINKS`, `CONTACT_EMAIL`). Any entry left empty is hidden, so no dead links show.
- On the marketplace it now spans the full width (it was inside the padded content wrapper).

## Wording: not campus-only

Kauchy is for anyone, not only students on campus, so the copy was rewritten across the footer, hero banner, welcome guide, sign-up, requests, search, marketplace, inventory, waitlist, the login prompt and the SEO keywords. The optional University field in sign-up and the institute label on product cards are unchanged, because they come from backend data.

## Fonts are bundled

Inter and Bricolage Grotesque are now loaded with `next/font/local` from `src/fonts/` (SIL OFL licences included). The build no longer downloads anything from Google Fonts, so it works offline or on a flaky network.

## Sign-in side panel

The stock/AI picture (`public/signup-side-panel.png`, now removed) was replaced by `src/components/SignupShowcase.tsx`. The new panel is built in code from Kauchy's own UI: a Kauch post with a price and "Shop this Kauch", plus small "Paid from wallet", "Chat with vendor" and "Scan to collect" cards. These float gently and stop moving if the user has turned on reduced motion in their device settings. The panel stays at screen height, and the feature list is hidden on short screens.

## Sign-up errors

`/auth/users/` (Djoser) returns 400 with field errors such as `{"password": [...]}` from Django's password validators. The page used to show only email/username errors and "Signup failed" for everything else. It now shows the first error for any field, and checks before submitting that the password has at least 8 characters and isn't all numbers.

## Christmas touch (auto-off)

`src/lib/season.ts` turns everything festive off after 6 Jan 2027, 23:59 WAT. You can change the end date with `NEXT_PUBLIC_FESTIVE_UNTIL`, or set it to `off`. While it's on:
- The marketplace hero shows a "Christmas on Kauchy" slide first, with its own scene (`ChristmasScene.tsx`): red and green backdrop, twinkling lights, a tree with a glowing star, gifts and snowy ground. Its "Shop Christmas" button selects the Christmas category.
- A **Christmas** category chip appears in the marketplace, and vendors can pick "🎄 Christmas & gifts" when adding or editing a product in Inventory. It's stored as `category: "christmas"`. The backend's category is a free text field, so no backend change is needed.
- If any vendor has listed Christmas items, the Spotlight row shows them as "Christmas picks". Otherwise it stays the normal Spotlight.
- Light snowfall appears on the hero and the waitlist page, and a confetti burst plays after a successful checkout. Both are skipped when the user has reduced motion turned on.

After the window closes, a product that is already tagged Christmas keeps its category. The edit form still shows that option, so saving the product won't change its category by accident.

## Pre-launch gate

Until the launch time in `src/lib/launch.ts` (20 Dec 2026, 5 PM WAT, overridable with `NEXT_PUBLIC_LAUNCH_AT`), `src/middleware.ts` sends every page except `/waitlist` to `/waitlist`.

Early users get in through a private link: `https://www.kauchy.com/early-access?code=<code>`. It sets a 30-day cookie and sends them to the home page. Codes live in the server-only environment variable `EARLY_ACCESS_CODES`, as a comma-separated list. Removing a code locks out everyone who used it. `PRELAUNCH_GATE=off` turns the gate off. At launch time the gate opens on its own, so no deploy is needed.
