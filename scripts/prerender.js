import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ferramentasRoutes = [
  {
    path: '/valor-por-extenso',
    title: 'Calculadora de Valor por Extenso | Recibo Grátis',
    description: 'Converta qualquer valor numérico em reais para texto por extenso sem erros gramaticais. Ideal para recibos, contratos e cheques.'
  },
  {
    path: '/calculadora-retencao-impostos',
    title: 'Calculadora Retenção de Impostos (IRRF, INSS, ISS) | Recibo Grátis',
    description: 'Simule a retenção de impostos na fonte (ISS, IRRF, INSS e PCC) em notas fiscais e recibos de prestação de serviços.'
  },
  {
    path: '/calculadora-desconto-multa',
    title: 'Calculadora de Desconto, Juros e Multa por Atraso | Recibo Grátis',
    description: 'Calcule juros de mora diários, multa contratual por atraso ou descontos percentuais exatos em segundos.'
  },
  {
    path: '/calculadora-maquininha-cartao',
    title: 'Calculadora Taxas da Maquininha de Cartão | Recibo Grátis',
    description: 'Descubra quanto cobrar para repassar taxas ou quanto vai receber líquido no débito e crédito à vista ou parcelado.'
  },
  {
    path: '/calculadora-dias-uteis',
    title: 'Calculadora de Dias Úteis e Prazos | Recibo Grátis',
    description: 'Calcule dias úteis entre datas ou some prazos em dias úteis descontando sábados, domingos e feriados nacionais.'
  },
  {
    path: '/conversor-horas-trabalhadas',
    title: 'Conversor de Horas Trabalhadas para Valor em Reais | Recibo Grátis',
    description: 'Converta horas no formato HH:MM para decimal e calcule o valor exato a pagar ou cobrar por serviços prestados.'
  },
  {
    path: '/validador-formatador-cpf-cnpj',
    title: 'Validador e Formatador de CPF e CNPJ | Recibo Grátis',
    description: 'Valide matematicamente dígitos verificadores de CPF e CNPJ e formate números com pontuação oficial.'
  },
  {
    path: '/gerador-carne-pagamento',
    title: 'Gerador de Carnê de Pagamento Online em PDF | Recibo Grátis',
    description: 'Crie carnês de cobrança parcelados com canhoto e recibos individuais prontos para imprimir em PDF grátis.'
  },
  {
    path: '/calculadora-precificacao-produtos',
    title: 'Calculadora de Precificação de Produtos e Markup | Recibo Grátis',
    description: 'Calcule o preço de venda ideal considerando custo, taxas, despesas e margem de lucro real para o seu negócio.'
  },
  {
    path: '/calculadora-hora-extra',
    title: 'Calculadora de Hora Extra (50% e 100%) | Recibo Grátis',
    description: 'Calcule o valor exato das horas extras diurnas, domingos/feriados e adicional noturno com base no salário.'
  },
  {
    path: '/controle-de-fiados',
    title: 'Controle de Fiados e Cobrança Pix Online | Recibo Grátis',
    description: 'Caderneta digital gratuita para anotar vendas fiado, controlar saldos devedores e cobrar via WhatsApp com Pix.'
  },
  {
    path: '/consultador-codigo-ibge',
    title: 'Consultador de Código IBGE de Municípios | Recibo Grátis',
    description: 'Encontre rapidamente os 7 dígitos oficiais (cMun) do código IBGE de qualquer cidade do Brasil para NF-e e NFS-e.'
  },
  {
    path: '/gerador-pix-copia-e-cola',
    title: 'Gerador de PIX Copia e Cola Grátis | Recibo Grátis',
    description: 'Crie códigos PIX Copia e Cola no padrão oficial do Banco Central para enviar cobranças rápidas pelo WhatsApp.'
  },
  {
    path: '/leitor-decodificador-qr-code',
    title: 'Leitor e Decodificador de QR Code Online | Recibo Grátis',
    description: 'Leia e decodifique imagens de QR Code ou códigos PIX diretamente no navegador, 100% gratuito e seguro.'
  }
];

const routes = [
  {
    path: '/ferramentas',
    title: 'Ferramentas Financeiras e Utilitários Online | Recibo Grátis',
    description: 'Suíte com 15 ferramentas gratuitas para autônomos, MEIs e empresas: Pix, valor por extenso, validação CPF/CNPJ e calculadoras.'
  },
  ...ferramentasRoutes,
  {
    path: '/',
    title: "Recibo Online Grátis — Gerador de Recibos em PDF e Word (Sem Marca d'Água)",
    description: "Gere recibo online grátis na hora. Emita recibos em PDF e Word sem cadastro, sem marca d'água e com opção de QR Code Pix. Rápido, seguro e legal.",
  },
  {
    path: '/gerador-qr-code-pix',
    title: 'Gerador de QR Code PIX Grátis | Recibo Grátis',
    description: 'Gere QR Codes do PIX gratuitamente para receber pagamentos de forma rápida e segura. Funciona em qualquer banco.',
  },
  {
    path: '/termos-de-uso',
    title: 'Termos de Uso | Recibo Grátis',
    description: 'Leia nossos termos de uso para entender as regras e condições de utilização do nosso gerador de recibos online.',
  },
  {
    path: '/politica-de-privacidade',
    title: 'Política de Privacidade | Recibo Grátis',
    description: 'Saiba como protegemos seus dados. Nossa política de privacidade garante que suas informações estão seguras e não são armazenadas em nossos servidores.',
  },
  {
    path: '/como-funciona',
    title: 'Como Funciona | Recibo Grátis',
    description: 'Entenda como funciona o nosso gerador de recibos online. Processo simples, 100% gratuito, seguro e em conformidade com a LGPD.',
  },
  {
    path: '/contato',
    title: 'Contato | Recibo Grátis',
    description: 'Entre em contato com a equipe do Recibo Grátis para dúvidas, sugestões ou parcerias.',
  },
  {
    path: '/sobre',
    title: 'Sobre Nós e Compromisso Editorial | Recibo Grátis',
    description: 'Conheça a história, a equipe editorial e as diretrizes jurídicas e de privacidade do Recibo Grátis.',
  },
  {
    path: '/faq',
    title: 'Dúvidas Frequentes (FAQ) | Recibo Grátis',
    description: 'Encontre respostas para as perguntas mais comuns sobre como usar nosso gerador de recibos online e QR Code PIX.',
  },
  {
    path: '/modelos',
    title: 'Todos os Modelos de Recibos | Recibo Grátis',
    description: 'Confira nossa lista completa com dezenas de modelos de recibos prontos para preencher, baixar em Word (.docx) ou imprimir em PDF gratuitamente.',
  },
  {
    path: '/meus-documentos',
    title: 'Meus Documentos Salvos | Histórico de Recibos | Recibo Grátis',
    description: 'Acesse e gerencie seus recibos e declarações gerados. Duplique documentos com 1 clique, compartilhe no WhatsApp ou reabra sem custos ou marcas d\'água.',
  }
];

async function prerender() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  const distDir = path.resolve(__dirname, '../dist');
  const indexHtmlPath = path.join(distDir, 'index.html');

  if (!fs.existsSync(indexHtmlPath)) {
    console.error('index.html not found in dist directory. Run build first.');
    process.exit(1);
  }

  const template = fs.readFileSync(indexHtmlPath, 'utf-8');

  // Load CSS for inlining to eliminate render-blocking stylesheet
  const assetsDir = path.join(distDir, 'assets');
  let inlineCss = '';
  if (fs.existsSync(assetsDir)) {
    const cssFiles = fs.readdirSync(assetsDir).filter(f => f.endsWith('.css'));
    if (cssFiles.length > 0) {
      inlineCss = fs.readFileSync(path.join(assetsDir, cssFiles[0]), 'utf-8');
      console.log(`Loaded CSS for inlining (${Math.round(inlineCss.length / 1024)} KB)`);
    }
  }

  try {
    const { render } = await vite.ssrLoadModule('/src/entry-server.tsx');
    const { receiptModels } = await vite.ssrLoadModule('/src/data/receiptModels.ts');
    const { declarationModels } = await vite.ssrLoadModule('/src/data/declarationModels.ts');
    const { contractModels } = await vite.ssrLoadModule('/src/data/contractModels.ts');
    const { blogPosts } = await vite.ssrLoadModule('/src/data/blogPosts.ts');
    const { blogCategories } = await vite.ssrLoadModule('/src/data/blogTypes.ts');

    for (const model of receiptModels) {
      // Unificação de autoridade: recibo-de-pagamento redireciona para recibo-simples
      if (model.slug === 'recibo-de-pagamento' || model.slug === 'recibo-adiantamento-salarial') continue;
      routes.push({
        path: `/${model.slug}`,
        title: model.seoTitle || `${model.title} | Gerador Online em PDF Grátis`,
        description: model.seoDescription || model.shortDescription,
      });
    }

    routes.push({
      path: '/declaracoes',
      title: 'Modelos de Declarações Prontas em PDF | Recibo Grátis',
      description: 'Gerador de declarações online. Preencha e imprima declarações de residência, trabalho, união estável, renda e muito mais gratuitamente.',
    });
    for (const model of declarationModels) {
      routes.push({
        path: `/declaracoes/${model.slug}`,
        title: model.seoTitle || `${model.title} | Gerador de Declaração Online em PDF`,
        description: model.seoDescription || model.shortDescription,
      });
    }

    routes.push({
      path: '/contratos',
      title: 'Pequenos Contratos de 1 Página (Sem Juridiquês) | Gerador em PDF Grátis',
      description: 'Modelos prontos de pequenos contratos de 1 página A4 para preencher e imprimir grátis em PDF. Prestação de serviços, aluguel, veículo e diarista.',
    });
    for (const contract of contractModels) {
      routes.push({
        path: `/${contract.slug}`,
        title: contract.seoTitle || `${contract.title} | Gerador em PDF Grátis`,
        description: contract.seoDescription || contract.shortDescription,
      });
    }

    routes.push({
      path: '/blog',
      title: 'Blog - Dicas de Financeiro e MEI | Recibo Grátis',
      description: 'Acompanhe nosso blog e fique por dentro das melhores dicas de gestão financeira, MEI, legislação simplificada e recibos com validade legal.'
    });

    for (const post of blogPosts) {
      if (post.slug !== 'financas-pessoais') {
        routes.push({
          path: `/blog/${post.slug}`,
          title: post.seoTitle || post.title,
          description: post.seoDescription,
        });
      }
    }

    for (const cat of blogCategories) {
      routes.push({
        path: `/blog/categoria/${cat.slug}`,
        title: `Blog - ${cat.name} | Recibo Grátis`,
        description: `Leia os melhores artigos sobre ${cat.name.toLowerCase()}. Dicas práticas, legislação simplificada e gestão para autônomos e MEI.`,
      });
    }

    for (const route of routes) {
      const routeDir = path.join(distDir, route.path);

      if (!fs.existsSync(routeDir)) {
        fs.mkdirSync(routeDir, { recursive: true });
      }

      const { html: appHtml } = render(route.path);

      let html = template;

      // Process the original <head> from index.html
      let originalHeadMatches = html.match(/<head>([\s\S]*?)<\/head>/);
      let originalHeadContent = originalHeadMatches ? originalHeadMatches[1] : '';

      originalHeadContent = originalHeadContent.replace(/<title[^>]*>[\s\S]*?<\/title>/ig, '');
      originalHeadContent = originalHeadContent.replace(/<meta[^>]*name="description"[^>]*>/ig, '');
      originalHeadContent = originalHeadContent.replace(/<meta[^>]*name="keywords"[^>]*>/ig, '');
      originalHeadContent = originalHeadContent.replace(/<meta[^>]*property="og:[^"]+"[^>]*>/ig, '');
      originalHeadContent = originalHeadContent.replace(/<meta[^>]*name="twitter:[^"]+"[^>]*>/ig, '');
      originalHeadContent = originalHeadContent.replace(/<link[^>]*rel="canonical"[^>]*>/ig, '');

      // Inline CSS to eliminate render-blocking stylesheet request
      if (inlineCss) {
        originalHeadContent = originalHeadContent.replace(
          /<link rel="stylesheet"[^>]*href="\/assets\/index-[^"]+\.css"[^>]*>/i,
          `<style id="critical-css">${inlineCss}</style>`
        );
      }

      // Filter route-specific modulepreload links to save mobile bandwidth
      if (route.path === '/') {
        originalHeadContent = originalHeadContent.replace(
          /<link rel="modulepreload"[^>]*href="\/assets\/(data-blog|data-declarations|data-receipt-seo|pages-tools|pages-blog)[^"]*"[^>]*>\s*/ig,
          ''
        );
      } else {
        if (!route.path.startsWith('/blog')) {
          originalHeadContent = originalHeadContent.replace(
            /<link rel="modulepreload"[^>]*href="\/assets\/(data-blog|pages-blog)[^"]*"[^>]*>\s*/ig,
            ''
          );
        }
        if (!route.path.startsWith('/declaracoes')) {
          originalHeadContent = originalHeadContent.replace(
            /<link rel="modulepreload"[^>]*href="\/assets\/data-declarations[^"]*"[^>]*>\s*/ig,
            ''
          );
        }
        if (!route.path.startsWith('/calculadora') && !route.path.startsWith('/conversor') && !route.path.startsWith('/gerador') && !route.path.startsWith('/leitor') && !route.path.startsWith('/validador') && !route.path.startsWith('/consultador') && !route.path.startsWith('/controle') && !route.path.startsWith('/valor')) {
          originalHeadContent = originalHeadContent.replace(
            /<link rel="modulepreload"[^>]*href="\/assets\/pages-tools[^"]*"[^>]*>\s*/ig,
            ''
          );
        }
      }

      let cleanAppHtml = appHtml;
      let hoistedTags = '';

      // Extract Title - ensure single hoisted tag and wipe from body
      const titleMatch = cleanAppHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const pageTitle = titleMatch ? titleMatch[1].trim() : (route.title || 'Recibo Grátis | Recibo Online, Simples e de Pagamento');
      hoistedTags += `<title>${pageTitle}</title>\n`;
      cleanAppHtml = cleanAppHtml.replace(/<title[^>]*>[\s\S]*?<\/title>/ig, '');

      // Extract all Meta
      const metaRegex = /<meta[^>]+>/ig;
      let metaMatch;
      while ((metaMatch = metaRegex.exec(cleanAppHtml)) !== null) {
        hoistedTags += metaMatch[0] + '\n';
      }
      cleanAppHtml = cleanAppHtml.replace(/<meta[^>]+>/ig, '');

      // Extract canonical links
      const linkRegex = /<link[^>]+rel="canonical"[^>]*>/ig;
      let linkMatch;
      while ((linkMatch = linkRegex.exec(cleanAppHtml)) !== null) {
        hoistedTags += linkMatch[0] + '\n';
      }
      cleanAppHtml = cleanAppHtml.replace(/<link[^>]+rel="canonical"[^>]*>/ig, '');

      // Extract JSON-LD
      const ldJsonRegex = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/ig;
      let ldJsonMatch;
      while ((ldJsonMatch = ldJsonRegex.exec(cleanAppHtml)) !== null) {
        hoistedTags += ldJsonMatch[0] + '\n';
      }
      cleanAppHtml = cleanAppHtml.replace(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/ig, '');

      // Evita robots duplicado/conflitante: se a página declara robots (ex.: noindex), remove o do template
      if (/name="robots"/.test(hoistedTags)) {
        originalHeadContent = originalHeadContent.replace(/<meta[^>]*name="robots"[^>]*>/ig, '');
      }

      html = html.replace(
        /<head>[\s\S]*?<\/head>/i,
        `<head>
          ${originalHeadContent}
          ${hoistedTags}
        </head>`
      );

      // Inject app HTML
      html = html.replace(
        /<div id="root"[^>]*>[\s\S]*?<\/div>/,
        `<div id="root" suppressHydrationWarning>${cleanAppHtml}</div>`
      );

      if (!fs.existsSync(routeDir)) {
        fs.mkdirSync(routeDir, { recursive: true });
      }

      const outputPath = path.join(routeDir, 'index.html');
      fs.writeFileSync(outputPath, html);
      console.log(`Generated static HTML for ${route.path}`);
    }

    // Ensure stale static redirect folders are removed so vercel.json 301/308 permanent redirects take precedence
    for (const redirectSlug of ['recibo-de-pagamento', 'recibo-adiantamento-salarial']) {
      const legacyDir = path.join(distDir, redirectSlug);
      if (fs.existsSync(legacyDir)) {
        fs.rmSync(legacyDir, { recursive: true, force: true });
      }
    }

    // Ensure ads.txt, sitemap.xml, rss.xml, and logo.png are present in dist directory
    for (const staticFile of ['ads.txt', 'sitemap.xml', 'rss.xml', 'logo.png']) {
      const publicPath = path.resolve(__dirname, `../public/${staticFile}`);
      const distPath = path.join(distDir, staticFile);
      if (fs.existsSync(publicPath)) {
        fs.copyFileSync(publicPath, distPath);
        console.log(`Ensured ${staticFile} is present in dist/`);
      }
    }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await vite.close();
  }

  console.log('Static HTML generation complete.');
}

prerender();
