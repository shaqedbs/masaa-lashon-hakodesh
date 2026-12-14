# מדריך העלאה ל-Cloudflare Pages + D1 — מסע בארץ לשון הקודש

מדריך מרוכז להעלאת האפליקציה לחשבון Cloudflare אחד (חינמי או בתשלום), ללא מידע אישי בקוד וללא חשיפת מפתחות API בדפדפן.

---

## שלב 1: חיבור GitHub ל-Cloudflare Pages
1. היכנסו ל-[Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. בחרו את הריפוזיטורי `shaqedbs/masaa-lashon-hakodesh` ואת הענף `main`.
3. הגדירו את נתוני הבנייה:
   - **Framework preset:** `Vite` (או `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. לחצו **Save and Deploy** (הפריסה הראשונה תיצור את הפרויקט; מיד לאחר מכן נחבר את מסד הנתונים והסודות).

---

## שלב 2: יצירת מסד הנתונים D1 והרצת המיגרציה
1. ב-Cloudflare Dashboard עברו ל-**Storage & Databases** → **D1 SQL Database** → **Create**.
2. קראו למסד הנתונים `masaa-lashon-hakodesh-db` (אזור מומלץ: Western Europe / EEUR).
3. העתיקו את ה-**Database ID** ועדכנו אותו ב-`wrangler.toml` בשורה `database_id = "..."` (או הגדירו את ה-Binding ישירות בממשק).
4. חברו את המסד לפרויקט Pages:
   - עברו ל-**Workers & Pages** → `masaa-lashon-hakodesh` → **Settings** → **Bindings** → **Add** → **D1 database**.
   - **Variable name:** `DB` (חובה בשם המדויק `DB`).
   - **D1 database:** `masaa-lashon-hakodesh-db`.
   - שמרו עבור **Production** (ואופציונלית גם עבור Preview).
5. הריצו את המיגרציה על המסד (דרך Wrangler במחשב או בקונסולת ה-SQL של D1 ב-Dashboard):
   ```bash
   npx wrangler d1 migrations apply masaa-lashon-hakodesh-db --remote
   ```
   *(חלופה ללא CLI: בלשונית **Console** של מסד ה-D1 בדשבורד, הדביקו והריצו את התוכן של `migrations/0001_init.sql`.)*

---

## שלב 3: הגדרת משתני סביבה וסודות (Environment Variables & Secrets)
בפרויקט Pages עברו ל-**Settings** → **Variables and Secrets** והוסיפו (במצב **Secret / Encrypted**) עבור Production:

| משתנה | חובה? | תיאור |
|---|---|---|
| `BOOTSTRAP_SECRET` | **חובה** | מחרוזת אקראית חזקה (למשל 32 תווים) המשמשת פעם אחת בלבד להקמת חשבון ה-`super_admin` הראשי. מומלץ למחוק או להחליף לאחר ההקמה. |
| `GEMINI_API_KEY` | **מומלץ** | מפתח Google Gemini API בצד השרת עבור ניתוח דפי עבודה באולפן (`/api/ulpan/analyze-worksheet`). אינו נחשף לעולם בדפדפן. |
| `RESEND_API_KEY` | אופציונלי | מפתח [Resend](https://resend.com/) לשליחת מיילי שחזור סיסמה לצוות. אם לא מוגדר — המנהל הראשי יכול להנפיק קישור שחזור חד-פעמי ישירות מלוח הניהול. |
| `RESEND_FROM_EMAIL` | אופציונלי | כתובת שולח מאומתת ב-Resend (למשל `no-reply@yourdomain.org`). |

לאחר שמירת ה-Bindings והסודות, בצעו **Retry deployment** (או דחפו commit) כדי שהפונקציות ייטענו עם המשתנים החדשים.

---

## שלב 4: כניסה ראשונית, הקמת 16 תלמידי הפיילוט וחשבון האולפן
1. **הקמת מנהל מערכת ראשי (`super_admin`):**
   - פתחו את כתובת האתר ב-Cloudflare Pages.
   - מכיוון שטבלת `users` ריקה, ייפתח אוטומטית מסך **"התקנה ראשונית — הקמת מנהל מערכת"**.
   - הזינו שם בית ספר, שם תצוגה, כתובת מייל, סיסמה חזקה (8+ תווים) ואת ה-`BOOTSTRAP_SECRET` שהגדרתם בשלב 3.
   - לאחר האישור תועברו מיד ללוח הניהול, ומסך ה-Bootstrap יינעל לצמיתות.
2. **הקמת הכיתות:**
   - היכנסו ללשונית **"ניהול כיתות, ייבוא וצוות"** בלוח המורה.
   - צרו את כיתות הפיילוט (למשל כיתה ב׳1 / ד׳1) עם מסלול מגדרי (`בנים` / `בנות` / `מעורב`) ו-**קוד כיתה** קצר וקליט.
3. **ייבוא מהיר של 16 תלמידי הפיילוט:**
   - באותה לשונית, בחרו את כיתת היעד והדביקו בתיבת הייבוא שורה לכל תלמיד בפורמט:
     ```text
     שם פרטי + אות, זכר, 4821
     שם פרטי + אות, נקבה, 7392
     ```
   - לחצו **"ייבא תלמידים לענן"** — כל קוד מוצפן אוטומטית ב-PBKDF2 (100,000 איטרציות + salt ייחודי) ונשמר ב-D1.
4. **הקמת חשבון מורת האולפן (וחשבונות מחנכים נוספים):**
   - בחלק **"ניהול צוות חינוכי והרשאות"** צרו משתמש חדש בתפקיד `teacher` → התמחות **"מורת אולפן"**, וסמנו את הכיתות המורשות לה.
   - מסרו למורת האולפן את פרטי ההתחברות (או הנפיקו עבורה קישור שחזור חד-פעמי בלחיצה על **"הנפק קישור שחזור"**).

---

## בדיקה מקומית (אופציונלי למפתחים)
```bash
npm run build
npx wrangler d1 migrations apply masaa-lashon-hakodesh-db --local
npx wrangler pages dev dist --d1 DB=masaa-lashon-hakodesh-db
```
