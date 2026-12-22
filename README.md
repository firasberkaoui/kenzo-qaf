# Kenzo Qaf — التقرير اليومي · Daily report

An installable web app for Kenzo (Taif, Makkah, main kitchen) and Qaf café.
Heads of department log problems during the shift (wrong plate, request not followed, allergy, wasted or free order, with photos) and send the end-of-day report. Cashiers send a cash report at the end of each shift. Everyone sends purchases with a photo of the bill. Heads log staff penalties for HR. The accountant sees the money, HR sees the penalties, and the main user can message anyone. Management sees every department, solves each note, reads the analysis and gets a summary every morning.

تطبيق يُثبَّت على الجوال من رابط. رؤساء الأقسام يسجلون الملاحظات وتقرير نهاية اليوم، والإدارة ترى كل الأقسام والتحليل وملخص كل صباح.

## How it is built

| Part | What it does | Cost |
| --- | --- | --- |
| `web/` | The app. Installs from its link to the Home Screen on iPhone and Android, and works on a weak connection. | Free on GitHub Pages |
| Firebase (your project) | Sign-in, the database, phone notifications. `firebase/firestore.rules` keeps each department private. | Free plan |
| `.github/workflows/daily.yml` | 23:17 reminder to departments that haven't sent their report, cash report or quick notes; 08:23 summary to the main user and the CEO; every 15 minutes, a notification for each new message. | Free GitHub Actions |
| `scripts/daily.mjs` | The reminder, summary and message job. Claude writes the summary text if you add an Anthropic API key (optional, billed by Anthropic). | — |

Who sees what (the main user chooses each person's role in **Team**):
- **Head of department**: their own department's notes, reports, purchases and penalties, and management's replies. A service head can also send cash reports.
- **Cashier** (Kenzo Taif service, Kenzo Makkah service or Qaf): sends a cash report at the end of each shift, and purchases. Sees their department's cash reports and purchases. Several cashiers per department is fine.
- **Accountant**: only the money: every department's cash reports and purchases, totals per day and department, and marks each one checked.
- **HR**: only the staff penalties of every department, and marks each one recorded.
- **CEO or management**: everything, read and solve. Can't change the team.
- **Main user** (the email in the rules): everything, approves people, and sends messages to anyone or a group with text, photos, PDFs or a voice note. He sees who has read each message.

## Money · المال
- **Cash report** (تقرير الكاشير): the sales summary from the paper Daily Report: cash (A), Mada, Visa, Mastercard (B), the delivery apps (C), net sales per Foodics and the order count. The app adds up A+B+C and the difference; a difference needs a reason. Photos or PDFs (the Foodics report, the card machine slip) can be attached. One per cashier per shift; the app adds up the day for each branch.
- **Purchase** (مشتريات): anything bought outside the usual suppliers: what, where, the exact amount, how it was paid, and a photo or PDF of the bill (required).
- Whoever sent a cash report or purchase can cancel it until the accountant has checked it.
- The end-of-day report is now operations and waste only. Sales come from the cash reports, and staff mistakes are logged as penalties.

## Quick notes in rush time · ملاحظة سريعة وقت الزحمة
- A head taps **Quick note** on Home, takes a photo and records up to a minute of voice, and saves. It takes a few seconds.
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
16. Send the link to each person. They create an account; you open **Team**, choose their role (and department for heads and cashiers), and tap **Save**.
17. Language: each person picks عربي, English or both in the menu. The app starts in the phone's language.

## Data
- Each department's notes are in `depts/<department>/notes`, photos (shrunk to about 200 KB) in `depts/<department>/photos`, voice notes (up to about a minute) in `depts/<department>/voice`.
- Cash reports and purchases are in `depts/<department>/money`, their photos and PDFs (PDFs up to 600 KB) in `depts/<department>/mfiles`, penalties in `depts/<department>/staff`.
- Messages are in `messages` (read only by the main user), with each person's copy in `users/<person>/inbox` and attachments in `messages/<message>/files`. People are in `users`, morning summaries in `summaries`.
- The app shows the last 35 days of notes to management (45 days of money and penalties) and the last 14 to heads and cashiers. Older data stays in the database and in the summaries.
- Departments: `kt-k` Kenzo Taif kitchen, `kt-s` Kenzo Taif service, `km-k` Kenzo Makkah kitchen, `km-s` Kenzo Makkah service, `ck` main kitchen, `qaf` Qaf café. To add one, edit `DEPTS` in `web/app.js` and `scripts/daily.mjs`.
- The menu list for the plate picker is the `MENU` line at the top of `web/app.js`.

## Notes
- iPhone shows notifications only for apps added to the Home Screen (iOS 16.4 or later), after the person taps **Turn on**.
- GitHub pauses schedules in public repositories after 60 days without activity; the daily job adds an empty commit on the 1st of each month to prevent that.
