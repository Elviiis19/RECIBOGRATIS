import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  schema?: string;
  url?: string;
  image?: string;
  robots?: string;
  noindex?: boolean;
}

export function SEO({ title, description, keywords, schema, url, image, robots, noindex }: SEOProps) {
  let pathname = '';
  try {
    const location = useLocation();
    pathname = location.pathname;
  } catch (e) {
    // In case SEO is used outside of Router
  }
  
  const basePath = typeof window !== 'undefined' ? window.location.pathname : pathname;
  const isServer = typeof window === 'undefined';
  
  // Clean trailing slash
  const cleanPath = basePath !== '/' && basePath.endsWith('/') 
    ? basePath.slice(0, -1) 
    : basePath;

  const currentUrl = url || `https://recibogratis.com.br${cleanPath}`;
  const normalizedUrl = currentUrl.length > 29 && currentUrl.endsWith('/') 
    ? currentUrl.slice(0, -1) 
    : currentUrl;
  
  const fullTitle = title;
  const ogImage = image || "https://recibogratis.com.br/og-image.webp";

  useEffect(() => {
    document.title = fullTitle;
    const titles = document.querySelectorAll('head > title');
    if (titles.length > 1) {
      for (let i = 1; i < titles.length; i++) {
        titles[i].remove();
      }
    }
  }, [fullTitle]);

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {(robots || noindex) && <meta name="robots" content={robots || 'noindex, follow'} />}
      <link rel="canonical" href={normalizedUrl} />
      
      <meta name="theme-color" content="#065f46" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="applicable-device" content="pc,mobile" />

      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={normalizedUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:type" content="image/webp" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:site_name" content="Recibo Grátis" />
      
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      
      {schema && (
        <script 
          type="application/ld+json" 
          dangerouslySetInnerHTML={{ __html: schema }} 
          data-schema-ssr="true"
        />
      )}
      
      <script 
        type="application/ld+json" 
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              "@id": "https://recibogratis.com.br/#website",
              "name": "Recibo Grátis",
              "alternateName": ["ReciboGratis", "recibogratis.com.br"],
              "url": "https://recibogratis.com.br",
              "inLanguage": "pt-BR",
              "publisher": {
                "@id": "https://recibogratis.com.br/#organization"
              },
              "potentialAction": {
                "@type": "SearchAction",
                "target": {
                  "@type": "EntryPoint",
                  "urlTemplate": "https://recibogratis.com.br/modelos?busca={search_term_string}"
                },
                "query-input": "required name=search_term_string"
              }
            },
            {
              "@type": "Organization",
              "@id": "https://recibogratis.com.br/#organization",
              "name": "Recibo Grátis",
              "alternateName": ["ReciboGratis", "recibogratis.com.br"],
              "url": "https://recibogratis.com.br",
              "logo": {
                "@type": "ImageObject",
                "url": "https://recibogratis.com.br/logo.png",
                "width": 512,
                "height": 512
              },
              "image": "https://recibogratis.com.br/og-image.webp",
              "description": "Plataforma gratuita para gerar recibos, contratos simples e declarações online com validade jurídica em PDF e Word.",
              "founder": {
                "@type": "Person",
                "name": "Elvis Dias",
                "jobTitle": "Jornalista Profissional (DRT 1466/RO)"
              },
              "contactPoint": {
                "@type": "ContactPoint",
                "telephone": "+55-69-98103-9664",
                "contactType": "customer service",
                "areaServed": "BR",
                "availableLanguage": ["Portuguese", "pt-BR"]
              },
              "identifier": {
                "@type": "PropertyValue",
                "name": "CNPJ",
                "value": "43.027.941/0001-21"
              },
              "sameAs": [
                "https://www.youtube.com/@Recibogratis",
                "https://www.instagram.com/recibogratis"
              ]
            },
            {
              "@type": "WebPage",
              "@id": `${normalizedUrl}#webpage`,
              "url": normalizedUrl,
              "name": fullTitle,
              "description": description,
              "inLanguage": "pt-BR",
              "isPartOf": {
                "@id": "https://recibogratis.com.br/#website"
              },
              "about": {
                "@id": "https://recibogratis.com.br/#organization"
              },
              "primaryImageOfPage": {
                "@type": "ImageObject",
                "url": ogImage
              },
              "breadcrumb": {
                "@id": `${normalizedUrl}#breadcrumb`
              }
            }
          ]
        }) }} 
        data-schema-org-ssr="true"
      />
    </>
  );
}
