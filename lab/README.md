# lab/ — بيئة مختبر محلية معزولة

كل حاجة هنا بتشتغل على جهازك بس. مفيش حاجة منشورة على الإنترنت، والشبكة `labnet` معرّفة بـ`internal: true`
يعني الحاويات مش بتقدر تخرج للإنترنت.

## التشغيل

```bash
cd lab
docker compose up -d
docker compose ps
```

| الهدف | العنوان | الغرض |
|---|---|---|
| OWASP Juice Shop | http://127.0.0.1:3001 | تطبيق ويب حديث فيه ثغرات مقصودة (OWASP Top 10) |
| Metasploitable 2 | شبكة المختبر الداخلية | خدمات قديمة (ftp/telnet/smb) لتدريب المسح والتوثيق |
| cors-target | http://127.0.0.1:8081 | هدف صغير لاختبار CORS وPrivate Network Access |

IP الميتاسبلويتابل جوه الشبكة:

```bash
docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' lab-meta
```

## جدول: الأداة ← الهدف ← الأمر ← النتيجة المتوقعة

| الأداة | الهدف | الأمر (داخل الشبكة المعزولة) | النتيجة المتوقعة |
|---|---|---|---|
| Nmap | Metasploitable | `nmap -sV -p- <ip>` | بورتات 21/22/23/80/139/445 مفتوحة بإصدارات قديمة |
| Nmap | أهداف المختبر | `nmap -sT -p 3001,8081 127.0.0.1` | البورتات المنشورة على loopback بس |
| Wireshark | الموقع المحلي | فلتر `http.content_type contains "attachment"` | الحزمة اللي فيها `Content-Disposition: attachment` |
| Burp Suite | الموقع المحلي | اعتراض `POST /api/ingest` ثم Repeater | تعديل حقل بصمة ومشاهدة أثره على الداشبورد |
| OWASP ZAP | Juice Shop | `zap.bat -cmd -quickurl http://127.0.0.1:3001 -quickout r.html` | تنبيهات XSS وترويسات ناقصة |
| OWASP ZAP | الموقع المحلي | `zap.bat -cmd -quickurl http://127.0.0.1:3000 -quickout r.html` | نتائج أقل — للمقارنة |
| Chrome DevTools | الموقع المحلي | Network → Payload على `/api/ingest` | كل الحقول اللي المتصفح بعتها |
| Playwright | الموقع المحلي | سكربت يفتح `/device` ويطبع طول بصمة canvas | البصمة مش ثابتة 100% بين تشغيلين |
| MobSF | APK تجريبي | `docker run -it --rm -p 8000:8000 opensecurity/mobile-security-framework-mobsf` | قايمة صلاحيات وendpoints |
| JADX | APK تجريبي | `jadx -d out/ sample.apk` | كود Java مقروء وendpoints |
| VirusTotal | ملف اختبار التنزيل | رفع الملف بعد حساب SHA-256 | نسبة كشف 0% لملف نصي عادي |
| Docker | كل الأهداف | `docker compose ps` / `docker network inspect lab_labnet` | الحاويات شغالة والشبكة `internal: true` |
| VirtualBox | Metasploitable | `VBoxManage modifyvm "Metasploitable2" --nic1 hostonly` | شبكة host-only معزولة |
| Metasploitable | نفسه | `curl -s http://<ip>/` | صفحة الخدمة الافتراضية وإصدارها |
| Juice Shop | نفسه | `curl -s "http://127.0.0.1:3001/rest/products/search?q=' OR 1=1--"` | نتيجة استعلام مكسور (هدف تدريب مقصود) |
| Any.Run | عيّنة تدريبية | رفع العيّنة ومشاهدة Process tree | سلوك موثّق + IOCs |

## سيناريو شبكة كامل بأمر واحد

```bash
bash lab/network-scenario.sh          # يشغّل المختبر + ينفّذ التمارين + يكتب تقرير
bash lab/network-scenario.sh --down   # نفس الحاجة ويقفل المختبر في الآخر
```

السكربت بيعمل بالترتيب: يشغّل الحاويات → يجيب عناوين الأهداف → Nmap -sV على بورتات الخدمات القديمة →
بانرات الخدمات (HTTP وFTP) → التقاط حزم بـtshark لو موجود → اختبار CORS وPNA على الهدف المحلي →
يكتب كل المخرجات الحقيقية في `lab/reports/<التاريخ-الوقت>/REPORT.md` (ومعاه `capture.pcapng` لو الالتقاط اشتغل).

كل الأوامر جوه السكربت موجّهة لأهداف المختبر بس. لو أداة مش متسطّبة، السكربت بيسجل إن الخطوة اتجاهلت
ويكمّل — مش بيوقف.

## اختبار CORS وPrivate Network Access

```bash
# مسموح: أصل من 127.0.0.1:3000
curl -s -i -H "Origin: http://127.0.0.1:3000" http://127.0.0.1:8081/private

# مرفوض: أصل تاني — لاحظ Access-Control-Allow-Origin: null والحالة 403
curl -s -i -H "Origin: http://evil.example" http://127.0.0.1:8081/private
```

## الحدود

- كل الأوامر دي على أهداف المختبر بس.
- مفيش مسح للشبكة الحقيقية ولا لأجهزة تانية.
- أي استخدام على هدف مش بتاعك بدون تصريح مكتوب مخالف للقانون المصري 175/2018.

## الإيقاف

```bash
docker compose down -v
```
