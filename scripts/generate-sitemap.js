import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const today = new Date().toISOString().split('T')[0];

// Read the receiptModels.ts file to extract slugs
const modelsFilePath = path.join(__dirname, '../src/data/receiptModels.ts');
const modelsContent = fs.readFileSync(modelsFilePath, 'utf-8');

const slugRegex = /slug:\s*['"]([^'"]+)['"]/g;
const slugs = [];
let match;

while ((match = slugRegex.exec(modelsContent)) !== null) {
  slugs.push(match[1]);
}

// Read blog slugs
const blogFilePath = path.join(__dirname, '../src/data/blogPosts.ts');
const blogContent = fs.readFileSync(blogFilePath, 'utf-8');
const blogSlugRegex = /slug:\s*['"]([^'"]+)['"]/g;
const blogSlugs = [];
while ((match = blogSlugRegex.exec(blogContent)) !== null) {
  if (match[1] !== "financas-pessoais") {
    blogSlugs.push(match[1]);
  }
}

// Read blog categories
const blogTypesFilePath = path.join(__dirname, '../src/data/blogTypes.ts');
const blogTypesContent = fs.readFileSync(blogTypesFilePath, 'utf-8');
const categorySlugRegex = /slug:\s*['"]([^'"]+)['"]/g;
const blogCategorySlugs = [];
while ((match = categorySlugRegex.exec(blogTypesContent)) !== null) {
  blogCategorySlugs.push(match[1]);
}

// Read declaration models
const declModelsFilePath = path.join(__dirname, '../src/data/declarationModels.ts');
const declModelsContent = fs.readFileSync(declModelsFilePath, 'utf-8');
const declSlugRegex = /slug:\s*['"]([^'"]+)['"]/g;
const declSlugs = [];
while ((match = declSlugRegex.exec(declModelsContent)) !== null) {
  declSlugs.push(match[1]);
}

// Read contract models
const contractModelsFilePath = path.join(__dirname, '../src/data/contractModels.ts');
const contractModelsContent = fs.readFileSync(contractModelsFilePath, 'utf-8');
const contractSlugRegex = /slug:\s*['"]([^'"]+)['"]/g;
const contractSlugs = [];
while ((match = contractSlugRegex.exec(contractModelsContent)) !== null) {
  contractSlugs.push(match[1]);
}

const baseUrl = 'https://recibogratis.com.br';
// Remove duplicidades de slug (ex.: declaracao-de-perda-de-documentos aparecia 2x no sitemap)
const dedupe = (arr) => [...new Set(arr)];

const ferramentas = [
  'gerador-pix-copia-e-cola',
  'leitor-decodificador-qr-code',
  'valor-por-extenso',
  'calculadora-retencao-impostos',
  'calculadora-desconto-multa',
  'calculadora-maquininha-cartao',
  'calculadora-dias-uteis',
  'conversor-horas-trabalhadas',
  'validador-formatador-cpf-cnpj',
  'consultador-codigo-ibge',
  'gerador-carne-pagamento',
  'calculadora-precificacao-produtos',
  'calculadora-hora-extra',
  'controle-de-fiados'
];

const pillarReceiptSlugs = new Set([
  'recibo-simples',
  'recibo-pix',
  'recibo-de-prestacao-de-servicos',
  'recibo-de-aluguel',
  'recibo-com-logo',
  'recibo-de-compra-e-venda',
  'recibo-de-salario',
  'nota-promissoria',
  'recibo-de-quitacao'
]);

const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/gerador-qr-code-pix</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
${ferramentas.map(slug => `  <url>
    <loc>${baseUrl}/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n')}
  <url>
    <loc>${baseUrl}/termos-de-uso</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/politica-de-privacidade</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/como-funciona</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${baseUrl}/faq</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/contato</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/sobre</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
${dedupe(slugs).filter(s => s !== 'recibo-de-pagamento' && s !== 'recibo-adiantamento-salarial').map(slug => {
  const priority = slug === 'recibo-simples' ? '1.0' : pillarReceiptSlugs.has(slug) ? '0.9' : '0.6';
  const freq = slug === 'recibo-simples' || pillarReceiptSlugs.has(slug) ? 'weekly' : 'monthly';
  return `  <url>
    <loc>${baseUrl}/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}).join('\n')}
  <url>
    <loc>${baseUrl}/contratos</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
${dedupe(contractSlugs).map(slug => `  <url>
    <loc>${baseUrl}/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`).join('\n')}
  <url>
    <loc>${baseUrl}/blog</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
${dedupe(blogSlugs).map(slug => `  <url>
    <loc>${baseUrl}/blog/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.75</priority>
  </url>`).join('\n')}
${dedupe(blogCategorySlugs).map(slug => `  <url>
    <loc>${baseUrl}/blog/categoria/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`).join('\n')}
  <url>
    <loc>${baseUrl}/ferramentas</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/modelos</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${baseUrl}/declaracoes</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
${dedupe(declSlugs).map(slug => `  <url>
    <loc>${baseUrl}/declaracoes/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`).join('\n')}
</urlset>`;

const publicDir = path.join(__dirname, '../public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
}

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapContent);

const robotsContent = `User-agent: *
Allow: /

Sitemap: ${baseUrl}/sitemap.xml`;

fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsContent);

console.log(`Sitemap (${today}) and robots.txt generated successfully!`);
