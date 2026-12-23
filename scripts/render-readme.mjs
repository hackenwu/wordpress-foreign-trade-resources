// Render README.md from resources.csv
// Usage: node scripts/render-readme.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const CSV_FILE = new URL('../resources.csv', import.meta.url);
const OUT_FILE = new URL('../README.md', import.meta.url);

// Minimal CSV parser: handles double-quoted fields with doubled quotes.
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else if (c === '\r') { /* skip CR */ }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some((x) => x !== '')) rows.push(row); }
  return rows;
}

const rows = parseCsv(readFileSync(CSV_FILE, 'utf-8'));
const header = rows.shift();
const idx = Object.fromEntries(header.map((h, i) => [h, i]));

const items = rows.map((r) => ({
  category: r[idx.Category] ?? '',
  name: r[idx.Name] ?? '',
  url: r[idx.URL] ?? '',
  description: r[idx.Description] ?? '',
  tags: r[idx.Tags] ?? '',
  pricing: r[idx.Pricing] ?? '',
}));

const groups = new Map();
for (const it of items) {
  if (!groups.has(it.category)) groups.set(it.category, []);
  groups.get(it.category).push(it);
}

const today = new Date().toISOString().slice(0, 10);

let md = `# WordPress 外贸建站资源导航

> 精选 **${items.length}** 个 WordPress 外贸独立站（B2B 出口）建站资源，覆盖 **${groups.size}** 个分类：主题、页面构建、WooCommerce、多语言、SEO / GEO、性能、安全、主机、分析、收款、邮件、工具、教程。

用于解决一个问题：**做外贸独立站，该装什么、买什么、从哪里学。** 只收真正有用的，不收垃圾。

- 数据：[\`resources.csv\`](./resources.csv)（欢迎 PR 补充）
- 最近更新：${today}
- 许可：MIT（数据可自由引用，注明来源即可）

---

## 快速选型

| 场景 | 推荐组合 |
|---|---|
| **最小可用外贸站** | Blocksy / Astra + Elementor + WooCommerce + Rank Math + Wordfence + Cloudflare |
| **多语言出口站** | Woodmart + WPML（或 TranslatePress）+ WooCommerce Multilingual |
| **询盘型 B2B 站** | Woodmart + Elementor Pro + Fluent Forms + Joinchat（WhatsApp 按钮） |
| **性能优化包** | WP Rocket（或 FlyingPress）+ Perfmatters + ShortPixel |
| **SEO / GEO 起量** | Rank Math + Redirection + Internal Link Juicer + Google Search Console + Bing Webmaster + Microsoft Clarity |

---

## 目录

`;

for (const [cat] of groups) {
  md += `- [${cat}](#${cat.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-').replace(/^-|-$/g, '')})\n`;
}

md += `\n---\n`;

for (const [cat, list] of groups) {
  md += `\n## ${cat}\n\n| 名称 | 说明 | 标签 | 价格 |\n|---|---|---|---|\n`;
  for (const it of list) {
    md += `| [${it.name}](${it.url}) | ${it.description} | ${it.tags} | ${it.pricing} |\n`;
  }
}

md += `
---

## 提交资源

1. Fork 本仓库
2. 在 [\`resources.csv\`](./resources.csv) 末尾加一行：\`Category,Name,URL,Description,Tags,Pricing\`
3. 提 PR —— 合并后跑 `npm run readme` 重新渲染（也可配 GitHub Actions 自动执行）

**收录标准**

- 与 WordPress / 外贸建站 / SEO / GEO 直接相关
- 官方链接（不是下载站、不是盗版）
- 一句话说明写清「是什么 + 适合谁」
- 标签用 \`; \` 分隔（例如 \`WooCommerce; 性能\`）
- 价格：\`Free\` / \`Free + Pro\` / \`Paid\`

## 免责声明

本列表仅为资源信息汇总，不构成推荐或担保。插件/主题更新频繁，使用前请到官方页面核对最新版本与授权。

## 许可

- 文档与数据：[MIT](./LICENSE)
- 商标、产品名称归各公司所有
`;

writeFileSync(OUT_FILE, md);
console.log('README.md:', items.length, 'items,', groups.size, 'categories');
