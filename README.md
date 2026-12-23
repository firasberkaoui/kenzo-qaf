# Kenzo Qaf — التقرير اليومي · Daily report

An installable web app that collects every operation in one place for Kenzo (Taif, Makkah, Jeddah), the main kitchen, the warehouse and Qaf café in Taif: notes and problems, guest complaints, staff mistakes, waste, 86 items, training needs, maintenance, the cashier's daily report, purchases and bills, the accountant's checks, HR decisions and Qaf staff drinks. Management reads one daily report per branch and gets a summary every morning.

تطبيق واحد يجمع كل العمليات: الملاحظات والمشاكل، الشكاوى، أخطاء الموظفين، الهدر، الأصناف المنتهية، التدريب، الصيانة، تقرير الكاشير اليومي، المشتريات والفواتير، مراجعة المحاسب، قرارات الموارد البشرية ومشروبات موظفي قاف. الإدارة تقرأ تقريراً يومياً لكل فرع وملخصاً كل صباح.

## How it is built

| Part | What it does | Cost |
| --- | --- | --- |
| `web/` | The app. Installs from its link to the Home Screen on iPhone and Android, and works on a weak connection. | Free on GitHub Pages |
| Firebase (your project) | Sign-in, the database, phone notifications. `firebase/firestore.rules` keeps each department private. | Free plan |
| `.github/workflows/daily.yml` | 23:17 reminder to cashiers and departments that haven't sent their report or quick notes; 08:23 summary to the main user, the CEO and the operations manager; every 15 minutes, a notification for each new message. | Free GitHub Actions |
| `scripts/daily.mjs` | The reminder, summary and message job. Claude writes the summary text if you add an Anthropic API key (optional, billed by Anthropic). | — |

Branches and departments:
- **Kenzo Taif, Kenzo Makkah, Kenzo Jeddah**: kitchen, service (with the cashiers) and accommodation each. Each branch has its own bank account and Foodics account.
- **Qaf Taif**: the café (one supervisor, several cashiers, its own bank and Foodics account) and its accommodation.
- **Main kitchen and warehouse**: shared by all branches. The warehouse sends every bill with its amount.

Who sees what (the main user chooses each person's role, department or branch in **Team**):
- **Cashier** (a service department or Qaf): sends the cashier daily report after every shift and purchases.
- **Supervisor / head chef / head of department**: their department's notes, reports, purchases and penalties. A supervisor confirms (signs) the cashier reports.
- **Branch manager**: everything in his branch, including the branch daily report and the cashier reports, which he confirms.
- **Executive chef**: every kitchen.
- **Operations manager, CEO**: everything, read and reply.
- **Accountant**: the money only: cashier reports, purchases and bills of every branch, the finance page per branch, and his own reports (daily check of a branch against Foodics and the bank, delivery-app checks). Marks each one checked.
- **Procurement officer**: every purchase and bill, and the notes (to see what runs out).
- **HR**: penalties and decisions of every department, records each of her decisions, and Qaf staff drinks.
- **Main user** (the email in the rules): everything, sets the team, sends messages, and can give anyone extra departments to read in **Team → Can also read** (notes, reports and purchases; never penalties).
- Whoever logged a note marks it solved, with what was done, the root cause and how to stop it happening again. Others only reply.

## Money · المال
- **Cashier daily report** (التقرير اليومي للكاشير): the paper Daily Report in the app: 1. sales (cash A, Mada, Visa, Mastercard B, the delivery apps C, net sales per Foodics, orders); 2. operations and service (86 list, cancelled and returned orders, lost and found, maintenance, waiting list and time, peak hour, complaints, compliments, order errors, kitchen delays, accidents); 3. operational notes. One per cashier per shift; the supervisor or branch manager confirms it, the accountant checks it.
- **Branch daily report** (التقرير اليومي): management and branch managers open **Daily report**, choose a branch and a day, and read it laid out like the paper form, with the other departments' end-of-day reports, notes, purchases, drinks and decisions. **Save as PDF or print** gives the paper copy.
- **Purchase** (مشتريات): what it was bought for (kitchen, service, maintenance, café, accommodation, warehouse, other), each item on its own line, the exact total, how it was paid, and the bill (required).
- **Finance**: per branch, per day: Foodics against actual, the difference, orders, average check, bills. The accountant's reports are listed under it.
- **Qaf staff drinks**: one free drink a day per employee: name, drink, price. A second drink is flagged. Weekly and monthly totals per employee, downloadable for Excel.
- Whoever sent a cashier report or purchase can cancel it until the accountant has checked it.

## Quick notes in rush time · ملاحظة سريعة وقت الزحمة
- Anyone who logs notes taps the orange **Quick note** button (on every page that isn't a form), takes a photo and records up to a minute of voice, and saves. It takes a few seconds.
- Management sees it at once, marked "details to come", with the photo and the voice.
- After the rush, the head opens it from **Notes to finish** on Home, listens back, chooses what happened and writes the details. The note keeps the time it was saved and shows when it was written.
- Order accuracy shows as a percentage when the service report has the Foodics order count; without it, the app shows how many order mistakes there were.
- Voice recording needs the microphone: on iPhone and Android the app asks the first time. If it is refused, the head can choose a recording from the phone instead.

## Setup · الإعداد

### A. Firebase (about 10 minutes, easier on a computer)
1. Open https://console.firebase.google.com → **Create a project** → name it `kenzo-qaf` → Google Analytics off → **Create**.
2. **Build → Authentication → Get started → Email/Password → Enable → Save**.
3. **Build → Firestore Database → Create database** → pick a location close to Saudi Arabia → **Production mode** → **Create**.
4. **Firestore Database → Rules**: delete what is there, paste `firebase/firestore.rules`, replace `main-user@example.com` with the main user's email (lower case) → **Publish**.
5. **Project settings (⚙) → General → Your apps → Web (</>)** → nickname `Kenzo Qaf` → **Register app**. Copy the `firebaseConfig` values into `web/firebase-config.js`.
6. **Project settings → Cloud Messaging → Web configuration → Web Push certificates → Generate key pair**. Copy the key into `VAPID_KEY` in `web/firebase-config.js`.
7. **Authentication → Settings → Authorized domains → Add domain**: `firasberkaoui.github.io`.

The values in steps 5 and 6 are not secret; the rules protect the data.

### B. GitHub
8. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
9. Every change to `web/` publishes the app to **https://firasberkaoui.github.io/kenzo-qaf/**.

### C. Reminders and the morning summary
- The schedule in `.github/workflows/daily.yml` starts paused. Once the steps below are done, remove the `#` in front of `schedule:` and its three `cron` lines.
10. Firebase **Project settings → Service accounts → Generate new private key**. A `.json` file downloads. Keep it private: it opens the whole database.
11. GitHub repository **Settings → Secrets and variables → Actions → New repository secret**: name `FIREBASE_SERVICE_ACCOUNT`, value = the whole content of that file.
12. Optional: secret `ANTHROPIC_API_KEY` so Claude writes the summary text (billed separately by Anthropic). Without it, the summary is still written, from the numbers.
13. Test it: **Actions → Reminders and daily summary → Run workflow**.

### D. Start using it
14. Open the app link on your phone → **New account** with the main user's email → **Send confirmation link** → open the email and tap the link → back in the app tap **I've confirmed it**.
15. iPhone: Safari → **Share → Add to Home Screen**, open the app from the icon, tap **Turn on** for notifications. Android: tap **Install**.
16. Send the link to each person. They create an account; you open **Team**, choose their role (and the department, or the branch for a branch manager), and tap **Save**.
17. Language: each person picks عربي, English or both in the menu. The app starts in the phone's language.

## Data
- Each department's notes are in `depts/<department>/notes`, photos (shrunk to about 200 KB) in `depts/<department>/photos`, voice notes (up to about a minute) in `depts/<department>/voice`.
- Cashier reports are in `depts/<department>/money` (files in `mfiles`), purchases in `depts/<department>/buys` (bills in `bfiles`; older purchases stay in `money`), penalties and HR decisions in `depts/<department>/staff`, Qaf staff drinks in `depts/qaf/drinks`, the accountant's reports in `fin`.
- Messages are in `messages` (read only by the main user), with each person's copy in `users/<person>/inbox` and attachments in `messages/<message>/files`. People are in `users`, morning summaries in `summaries`.
- The app keeps the last 7 days live and reads older days only when someone picks an older period (up to 100 days back), so the free plan's daily reads last.
- Departments: `kt-k`, `kt-s`, `kt-a` Kenzo Taif kitchen, service, accommodation; `km-k`, `km-s`, `km-a` Makkah; `kj-k`, `kj-s`, `kj-a` Jeddah; `qaf`, `qaf-a` Qaf café and accommodation; `ck` main kitchen; `wh` warehouse. To open a new branch, add it to `BRANCHES` and `DEPTS` near the top of `web/app.js`, to `DEPTS` in `scripts/daily.mjs`, and to `branchOf`, `kitchen` and `salesDept` in `firebase/firestore.rules` (then paste the rules in Firebase again).
- The menu list for the plate picker is the `MENU` line at the top of `web/app.js`.

## Notes
- iPhone shows notifications only for apps added to the Home Screen (iOS 16.4 or later), after the person taps **Turn on**.
- GitHub pauses schedules in public repositories after 60 days without activity; the daily job adds an empty commit on the 1st of each month to prevent that.
