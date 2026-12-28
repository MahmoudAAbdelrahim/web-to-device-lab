#!/usr/bin/env bash
# سيناريو شبكة كامل على أهداف المختبر المحلية.
# بيشغّل المختبر، ينفّذ التمارين (Nmap + فحص الخدمات + التقاط حزم لو tshark موجود)،
# ويكتب كل المخرجات الحقيقية في تقرير واحد.
#
# الاستخدام:
#   bash lab/network-scenario.sh            # يشغّل المختبر وينفّذ التمارين
#   bash lab/network-scenario.sh --down     # يقفل المختبر في الآخر
#
# كل الأوامر موجّهة لأهداف المختبر بس (شبكة Docker المعزولة internal: true).
# مفيش أي هدف خارجي، ومفيش مسح للشبكة الحقيقية.

set -uo pipefail

cd "$(dirname "$0")"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="reports/$STAMP"
mkdir -p "$OUT"
REPORT="$OUT/REPORT.md"
DOWN=0
[ "${1:-}" = "--down" ] && DOWN=1

log() { printf '%s\n' "$*" | tee -a "$REPORT"; }
run() { # run <title> <command...>
  local title="$1"; shift
  log ""
  log "### $title"
  log '```'
  log "\$ $*"
  if command -v "$1" >/dev/null 2>&1; then
    "$@" 2>&1 | tee -a "$REPORT" | sed 's/^/  /'
  else
    log "  (الأداة '$1' مش متسطّبة على الجهاز — الخطوة دي اتجاهلت. سطّبها من دليل الأدوات: /dashboard/tools)"
  fi
  log '```'
}

log "# تقرير سيناريو الشبكة — المختبر المحلي"
log ""
log "- الوقت: $(date '+%Y-%m-%d %H:%M:%S %Z')"
log "- الجهاز: $(uname -srm 2>/dev/null || echo unknown)"
log "- النطاق: أهداف المختبر المعزولة بس (docker compose في lab/)"
log ""

log "## ١. تشغيل المختبر"
log '```'
docker compose up -d 2>&1 | tee -a "$REPORT"
log '```'

sleep 6

META_IP="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' lab-meta 2>/dev/null || true)"
JUICE_IP="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' lab-juice 2>/dev/null || true)"
CORS_IP="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' lab-cors 2>/dev/null || true)"

log ""
log "## ٢. عناوين الأهداف"
log '```'
log "lab-meta  (Metasploitable): ${META_IP:-غير متاح}"
log "lab-juice (Juice Shop)    : ${JUICE_IP:-غير متاح}"
log "lab-cors  (CORS/PNA)      : ${CORS_IP:-غير متاح}"
log '```'

if [ -z "$META_IP" ]; then
  log ""
  log "> الهدف الأساسي مش شغال — باقي الخطوات هتتخطى. شوف مخرجات docker compose فوق."
else
  log ""
  log "## ٣. المسح (Network Security) — Nmap"
  run "بورتات الخدمات القديمة" nmap -sV -Pn -p 21,22,23,25,80,139,445,3306,5432 "$META_IP"

  log ""
  log "## ٤. الوصول للخدمات — بانرات حقيقية"
  run "صفحة الويب الافتراضية" curl -s -i --max-time 8 "http://$META_IP/"
  run "بانر FTP" bash -c "exec 3<>/dev/tcp/$META_IP/21; head -c 200 <&3; exec 3<&-"

  log ""
  log "## ٥. التقاط حزم (Browser/Network) — tshark"
  if command -v tshark >/dev/null 2>&1; then
    IFACE="$(tshark -D 2>/dev/null | grep -i -m1 'docker\|bridge' | cut -d. -f1 | tr -d ' ' || true)"
    if [ -n "${IFACE:-}" ]; then
      log '```'
      log "\$ tshark -i $IFACE -a duration:8 -f \"host $META_IP\" -w $OUT/capture.pcapng"
      ( curl -s --max-time 5 "http://$META_IP/" >/dev/null & tshark -i "$IFACE" -a duration:8 -f "host $META_IP" -w "$OUT/capture.pcapng" >/dev/null 2>&1 ) || true
      tshark -r "$OUT/capture.pcapng" 2>/dev/null | head -20 | tee -a "$REPORT"
      log '```'
      log ""
      log "ملف الالتقاط: \`$OUT/capture.pcapng\` — افتحه في Wireshark."
    else
      log "_مفيش واجهة شبكة للحاويات ظاهرة لـtshark. شغّل الالتقاط يدويًا من Wireshark على واجهة Docker._"
    fi
  else
    log "_tshark مش متسطّب — خطوة الالتقاط اتجاهلت._"
  fi
fi

log ""
log "## ٦. هدف CORS وPrivate Network Access"
run "طلب من أصل مسموح" curl -s -i --max-time 6 -H "Origin: http://127.0.0.1:3000" "http://127.0.0.1:8081/private"
run "طلب من أصل مرفوض" curl -s -i --max-time 6 -H "Origin: http://evil.example" "http://127.0.0.1:8081/private"

log ""
log "## ٧. الخلاصة اللي تتقال قدام اللجنة"
log ""
log "- الخدمات القديمة (ftp/telnet/smb) على Metasploitable بترد بإصداراتها — ده سطح هجوم نموذجي لجهاز مش محدَّث."
log "- كل الطلبات كانت من جهازك لشبكة المختبر المعزولة؛ مفيش أي هدف خارجي ولا مسح لشبكة حقيقية."
log "- الدرس: نفس الأداة اللي بتكشف الخدمات دي هي اللي بتثبت للمؤسسة إنها محتاجة تقفلها."
log ""
log "## ٨. الحدود"
log ""
log "كل الأوامر هنا موجّهة لأهداف المختبر بس. أي استخدام على هدف مش بتاعك بدون تصريح مكتوب مخالف للقانون المصري 175/2018."

printf '\nالتقرير اتعمل: %s\n' "$REPORT"

if [ "$DOWN" = "1" ]; then
  echo "بقفل المختبر…"
  docker compose down -v
else
  echo "المختبر لسه شغال. تقفله بـ: cd lab && docker compose down -v"
fi
