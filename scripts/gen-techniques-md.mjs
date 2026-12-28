import fs from "node:fs";
const data = JSON.parse(fs.readFileSync(new URL("../src/data/techniques.json", import.meta.url)));
const t = data.techniques;
let md = `# مرجع التقنيات — Web-to-Device Attack

> مرجع تعليمي وتحليلي. مفيش كود استغلال ولا خطوات تنفيذ. الغرض توثيق إيه اللي المتصفح بيسمح بيه وإيه اللي بيرفضه،
> وأين حدود كل طبقة.

عدد التقنيات: ${t.length} — آخر تحديث: ${new Date().toISOString().slice(0, 10)}

## نموذج الطبقات الأربع

| # | الطبقة | النطاق |
|---|---|---|
${data.layers.map((l, i) => `| ${i + 1} | ${l.name} | ${l.desc} |`).join("\n")}

كل تقنية ليها نموذج تهديد مستقل: اللي بيتكسر في طبقة مش بالضرورة بيتكسر في اللي بعدها.

## الفهرس

| # | التقنية | التصنيف | المرجع |
|---|---|---|---|
${t.map((x, i) => `| ${i + 1} | [${x.name}](#${x.id}) | ${x.category} | ${x.reference} |`).join("\n")}
`;
for (const [i, x] of t.entries()) {
  md += `
---

## ${i + 1}. ${x.name} — ${x.nameAr}

**التصنيف:** ${x.category}

**التعريف:** ${x.definition}

**طريقة العمل:** ${x.mechanism}

**شروط الاستغلال:** ${x.conditions}

**نموذج التهديد:** ${x.threatModel}

**المرجع:** ${x.reference}

**الكشف:** ${x.detect}

**المنع:** ${x.prevent}
`;
}
md += `
---

## علاقة المرجع بالمشروع

المشروع بيوثّق الطبقة الأولى والثانية بقياس فعلي من المتصفح (بصمة الجهاز، الصلاحيات، محاولة تنزيل بطلب صريح،
فحص الشبكة من داخل الصفحة)، وبيوضّح إن الطبقة التالتة والرابعة خارج نطاق صفحة ويب: مفيش تنفيذ على النظام
ومفيش مسح للشبكة. أي سيناريو بيحتاج الطبقة التالتة أو الرابعة معروض كطبقة محاكاة معلّمة، أو كهدف داخل
\`lab/\` (بيئة معزولة محليًا، مش منشورة).
`;
fs.mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../docs/TECHNIQUES.md", import.meta.url), md);
console.log("wrote docs/TECHNIQUES.md", md.length, "bytes");
