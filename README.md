# Pocket Money

เว็บแดชบอร์ดรายรับรายจ่ายแบบ static ไม่มี backend ข้อมูลเก็บใน `localStorage` ของ browser บนอุปกรณ์นั้น

เวอร์ชันแอป: **1.1.0**

เปิดใช้งานได้ที่ [Pocket Money](https://bcomebacksaleapp-web.github.io/pocket-money/) และใช้ปุ่ม ◐ มุมขวาบนเพื่อสลับระหว่างสไตล์ใหม่กับสไตล์ดั้งเดิม

## สำรองและกู้คืนข้อมูล

กด **สำรอง JSON** เพื่อดาวน์โหลดรายการทั้งหมดเป็นไฟล์ `pocket-money-backup-วันที่.json` เก็บไฟล์นี้ไว้ในที่ปลอดภัย เมื่อต้องการกู้คืน ให้กด **กู้คืน** แล้วเลือกไฟล์ JSON ที่สำรองไว้ การกู้คืนจะแทนที่รายการที่อยู่ใน browser ปัจจุบัน

ปุ่ม ⚙ เปิดหน้ากรอก Firebase Web App config และเก็บค่าไว้ใน browser นี้ การเชื่อมต่อบัญชีและซิงก์ข้อมูลบน Cloud ต้องตั้งค่า Firebase Authentication และ Firestore ต่อก่อน

## เปิดใช้งานบนคอมพิวเตอร์

ต้องมี Python 3 ติดตั้งแล้ว เปิด PowerShell ในโฟลเดอร์นี้และรัน:

```powershell
python -m http.server 8000
```

จากนั้นเปิด http://localhost:8000 ใน browser การเปิดผ่าน HTTP server ช่วยให้ service worker ทำงานสำหรับทดสอบออฟไลน์ได้

## ติดตั้งบน iPhone/iPad

เปิด URL ด้านบนด้วย Safari → Share → Add to Home Screen → Add แล้วเปิดจากไอคอน

ข้อมูลใน Safari กับไอคอน Home Screen อาจแยกกัน และ localStorage ไม่ได้ sync ข้ามอุปกรณ์ ยังไม่ได้ทดสอบติดตั้งบน iPhone จริง

## ไฟล์หลัก

- `index.html` — โครงสร้าง Dashboard และฟอร์มเพิ่มธุรกรรม
- `style.css`, `style-original.css` — รูปแบบ responsive และสไตล์ดั้งเดิมสำหรับสลับกลับ
- `app.js` — สรุปยอด กราฟ ตัวกรอง และจัดเก็บรายการใน localStorage
- `manifest.webmanifest`, `sw.js`, ไฟล์ PNG — ข้อมูลติดตั้งและ offline cache ของ PWA
