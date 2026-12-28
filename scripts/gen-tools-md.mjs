import fs from "node:fs";
const { tools } = JSON.parse(fs.readFileSync(new URL("../src/data/tools.json", import.meta.url)));
let md = `# دليل الأدوات العملي — Web-to-Device Security Lab

> كل الأوامر موجّهة لأهداف المختبر المحلية فقط (127.0.0.1 أو شبكة Docker المعزولة \`internal: true\`).
> أي استخدام على هدف غير مملوك بدون تصريح مكتوب مخالف للقانون المصري 175/2018.

عدد الأدوات: ${tools.length} — آخر تحديث: ${new Date().toISOString().slice(0, 10)}

| # | الأداة | الطبقة |
|---|---|---|
${tools.map((t, i) => `| ${i + 1} | [${t.name}](#${t.name.replace(/[^a-zA-Z0-9]/g, "-")}) | ${t.layer} |`).join("\n")}
`;
for (const [i, t] of tools.entries()) {
  md += `
---

## ${i + 1}. ${t.name}

**الطبقة:** ${t.layer}

**الغرض:** ${t.purpose}

**التنزيل والتشغيل (ويندوز):** ${t.install}

**الأوامر:**

${t.commands.map((c) => "```\n" + c.cmd + "\n```\n" + c.note).join("\n\n")}

**التمرين العملي على المختبر:** ${t.exercise}

**إيه اللي يتسجل:** ${t.record}

**تفسير النتيجة:** ${t.interpret}

**الحد الأخلاقي والقانوني:** ${t.legal}
`;
}
fs.writeFileSync(new URL("../docs/TOOLS.md", import.meta.url), md);
console.log("wrote docs/TOOLS.md", md.length);
