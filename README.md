# Pocket Money

เว็บแดชบอร์ดรายรับรายจ่ายแบบ static ไม่มี backend ข้อมูลเก็บใน `localStorage` ของ browser บนอุปกรณ์นั้น

## เปิดใช้งานบนคอมพิวเตอร์

ต้องมี Python 3 ติดตั้งแล้ว เปิด PowerShell ในโฟลเดอร์นี้และรัน:

```powershell
python -m http.server 8000
```

จากนั้นเปิด http://localhost:8000 ใน browser การเปิดผ่าน HTTP server ช่วยให้ service worker ทำงานสำหรับทดสอบออฟไลน์ได้

## ติดตั้งบน iPhone/iPad

นำไฟล์ทั้งหมดในโฟลเดอร์นี้ขึ้น hosting ที่ให้บริการผ่าน HTTPS ก่อน (เช่น GitHub Pages หรือ Cloudflare Pages) จากนั้นเปิด URL ด้วย Safari → Share → Add to Home Screen → Add แล้วเปิดจากไอคอน

ข้อมูลใน Safari กับไอคอน Home Screen อาจแยกกัน และ localStorage ไม่ได้ sync ข้ามอุปกรณ์ ยังไม่ได้ทดสอบติดตั้งบน iPhone จริง

## ไฟล์หลัก

- `index.html` — โครงสร้าง Dashboard และฟอร์มเพิ่มธุรกรรม
- `style.css` — รูปแบบ responsive รวม safe-area สำหรับ iPhone
- `app.js` — สรุปยอด กราฟ ตัวกรอง และจัดเก็บรายการใน localStorage
- `manifest.webmanifest`, `sw.js`, ไฟล์ PNG — ข้อมูลติดตั้งและ offline cache ของ PWA
