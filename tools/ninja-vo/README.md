# קולות הסדרה "אגדות ההר"

מקליט מראש את כל השורות שבפרקים הארוכים (`ninja-journey/eps/*.js`) אל `ninja-journey/vo/`.
עובד רק על Mac: משתמש בקול כרמית של `say`, ב־AVFoundation וב־`afconvert`.

```bash
node tools/ninja-vo/collect.mjs /tmp/lines.json
python3 tools/ninja-vo/vo.py /tmp/lines.json
```

שורה שכבר יש לה הקלטה מדולגת. לכל דמות יש גובה, גוון, קצב והד משלה (CAST ב־`vo.py`).
שם כל קובץ הוא fnv1a של `who|text`, מחושב על יחידות UTF-16, בדיוק כמו בדפדפן.
