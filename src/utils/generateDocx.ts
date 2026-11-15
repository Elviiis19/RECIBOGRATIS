export interface ReceiptDocxInput {
  docTitle: string;
  docType: string;
  numero: string;
  valorFormatted: string;
  valorExtenso: string;
  pagadorNome: string;
  pagadorDocumento: string;
  recebedorNome: string;
  recebedorDocumento: string;
  referenteA: string;
  cidade: string;
  dataFormatted: string;
  formaPagamento: string;
  pagamentoDetalhes?: string;
  pixTransacaoId?: string;
  chavePix?: string;
  observacao?: string;
  aluguelEnderecoCompleto?: string;
  aluguelMesRef?: string;
  aluguelAnoRef?: string;
  fileNameSlug?: string;
}

export async function generateReceiptDocx(input: ReceiptDocxInput): Promise<void> {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    AlignmentType,
    BorderStyle,
    Table,
    TableRow,
    TableCell,
    WidthType,
  } = await import('docx');

  const pagador = input.pagadorNome?.trim() || '________________________________________';
  const pagadorDoc = input.pagadorDocumento?.trim() || '_____________________';
  const recebedor = input.recebedorNome?.trim() || '________________________________________';
  const recebedorDoc = input.recebedorDocumento?.trim() || '_____________________';
  const referente = input.referenteA?.trim()
    ? input.referenteA.trim().replace(/\.+$/, '')
    : '__________________________________________________________________';
  const cidade = input.cidade?.trim() || '____________________';
  const dataStr = input.dataFormatted?.trim() || '___/___/20___';
  const extensoText = input.valorExtenso ? ` (${input.valorExtenso})` : '';

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 12, color: '111827' },
      bottom: { style: BorderStyle.SINGLE, size: 12, color: '111827' },
      left: { style: BorderStyle.SINGLE, size: 12, color: '111827' },
      right: { style: BorderStyle.SINGLE, size: 12, color: '111827' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 65, type: WidthType.PERCENTAGE },
            margins: { top: 140, bottom: 140, left: 180, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: input.docTitle.toUpperCase(),
                    bold: true,
                    size: 32,
                    color: '111827',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 40 },
                children: [
                  new TextRun({
                    text: `Nº ${input.numero || '001'}`,
                    bold: true,
                    size: 20,
                    color: '374151',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 35, type: WidthType.PERCENTAGE },
            margins: { top: 140, bottom: 140, left: 120, right: 180 },
            shading: { fill: 'F3F4F6' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'VALOR',
                    bold: true,
                    size: 18,
                    color: '4B5563',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 40 },
                children: [
                  new TextRun({
                    text: `R$ ${input.valorFormatted}`,
                    bold: true,
                    size: 30,
                    color: '111827',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const bodyParagraphs: InstanceType<typeof Paragraph>[] = [];

  if (input.docType === 'orcamento' || input.docType === 'os' || input.docType === 'termo') {
    bodyParagraphs.push(
      new Paragraph({
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({ text: 'Empresa / Profissional: ', bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: `${recebedor.toUpperCase()}, CPF/CNPJ: ${recebedorDoc}.`, size: 22, font: 'Calibri' }),
        ],
      }),
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({ text: 'Cliente: ', bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: `${pagador.toUpperCase()}, CPF/CNPJ: ${pagadorDoc}.`, size: 22, font: 'Calibri' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: `Apresentamos o presente ${input.docTitle} no valor total de `,
            size: 22,
            font: 'Calibri',
          }),
          new TextRun({
            text: `R$ ${input.valorFormatted}${extensoText}`,
            bold: true,
            size: 22,
            font: 'Calibri',
          }),
          new TextRun({
            text: `, referente a: ${referente}.`,
            size: 22,
            font: 'Calibri',
          }),
        ],
      })
    );
  } else if (input.docType === 'aluguel') {
    const imovelInfo = input.aluguelEnderecoCompleto?.trim() || '________________________________________________';
    const competencia = `${input.aluguelMesRef || '_____'} / ${input.aluguelAnoRef || '____'}`;
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { before: 240, after: 160, line: 340 },
        children: [
          new TextRun({ text: 'Recebi(emos) de ', size: 22, font: 'Calibri' }),
          new TextRun({ text: pagador.toUpperCase(), bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', inscrito(a) no CPF/CNPJ sob o nº ', size: 22, font: 'Calibri' }),
          new TextRun({ text: pagadorDoc, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', a importância de ', size: 22, font: 'Calibri' }),
          new TextRun({ text: `R$ ${input.valorFormatted}${extensoText}`, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', referente ao pagamento do aluguel do imóvel localizado em: ', size: 22, font: 'Calibri' }),
          new TextRun({ text: imovelInfo, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', competência / mês de referência: ', size: 22, font: 'Calibri' }),
          new TextRun({ text: competencia, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: '.', size: 22, font: 'Calibri' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { after: 160, line: 340 },
        children: [
          new TextRun({
            text: 'Para maior clareza, firmo(amos) o presente recibo para que produza os seus efeitos legais, dando plena, rasa e geral quitação pelo valor acima recebido.',
            size: 22,
            font: 'Calibri',
          }),
        ],
      })
    );
  } else if (input.docType === 'promissoria') {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { before: 240, after: 160, line: 340 },
        children: [
          new TextRun({ text: `Aos ${dataStr}, pagarei(emos) por esta única via de NOTA PROMISSÓRIA a `, size: 22, font: 'Calibri' }),
          new TextRun({ text: recebedor.toUpperCase(), bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: `, inscrito(a) no CPF/CNPJ sob o nº ${recebedorDoc}, ou à sua ordem, a quantia de `, size: 22, font: 'Calibri' }),
          new TextRun({ text: `R$ ${input.valorFormatted}${extensoText}`, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: `, pagável em ${cidade.toUpperCase()}.`, size: 22, font: 'Calibri' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { after: 160, line: 340 },
        children: [
          new TextRun({ text: `Emitente (Devedor): ${pagador.toUpperCase()} — CPF/CNPJ: ${pagadorDoc}. `, size: 22, font: 'Calibri' }),
          new TextRun({ text: `Referente a: ${referente}.`, size: 22, font: 'Calibri' }),
        ],
      })
    );
  } else {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { before: 240, after: 160, line: 340 },
        children: [
          new TextRun({ text: 'Recebi(emos) de ', size: 22, font: 'Calibri' }),
          new TextRun({ text: pagador.toUpperCase(), bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', inscrito(a) no CPF/CNPJ sob o nº ', size: 22, font: 'Calibri' }),
          new TextRun({ text: pagadorDoc, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', a importância de ', size: 22, font: 'Calibri' }),
          new TextRun({ text: `R$ ${input.valorFormatted}${extensoText}`, bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: ', referente a ', size: 22, font: 'Calibri' }),
          new TextRun({ text: referente.toUpperCase(), bold: true, size: 22, font: 'Calibri' }),
          new TextRun({ text: '.', size: 22, font: 'Calibri' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: 420 },
        spacing: { after: 160, line: 340 },
        children: [
          new TextRun({
            text: 'Para maior clareza, firmo(amos) o presente documento para que produza os seus efeitos legais, dando plena, rasa e geral quitação pelo valor acima recebido (arts. 319 e 320 do Código Civil).',
            size: 22,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Payment method details
  const paymentDetailSuffix = input.pagamentoDetalhes
    ? ` (${input.formaPagamento === 'PIX' ? 'Chave: ' : ''}${input.pagamentoDetalhes})`
    : input.chavePix && input.formaPagamento === 'PIX'
      ? ` (Chave: ${input.chavePix})`
      : '';
  const txIdSuffix = input.pixTransacaoId ? ` | ID/Autenticação: ${input.pixTransacaoId}` : '';

  if (input.docType !== 'promissoria') {
    bodyParagraphs.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: 'Forma de Pagamento: ', bold: true, size: 22, font: 'Calibri' }),
          new TextRun({
            text: `${input.formaPagamento || 'Dinheiro'}${paymentDetailSuffix}${txIdSuffix}`,
            size: 22,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  if (input.observacao?.trim()) {
    bodyParagraphs.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: 'Observação: ', bold: true, size: 21, font: 'Calibri' }),
          new TextRun({ text: input.observacao.trim(), size: 21, font: 'Calibri' }),
        ],
      })
    );
  }

  const signerName = input.docType === 'promissoria' ? pagador : recebedor;
  const signerDoc = input.docType === 'promissoria' ? pagadorDoc : recebedorDoc;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, right: 900, bottom: 900, left: 900 },
          },
        },
        children: [
          headerTable,
          ...bodyParagraphs,
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 320, after: 480 },
            children: [
              new TextRun({ text: `${cidade.toUpperCase()}, ${dataStr}.`, size: 22, font: 'Calibri' }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 360, after: 60 },
            children: [
              new TextRun({ text: '____________________________________________________', size: 22, font: 'Calibri' }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new TextRun({ text: signerName.toUpperCase(), bold: true, size: 22, font: 'Calibri' }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 320 },
            children: [
              new TextRun({ text: `CPF/CNPJ: ${signerDoc}`, size: 20, color: '374151', font: 'Calibri' }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
            },
            spacing: { before: 240 },
            children: [
              new TextRun({
                text: 'Modelo editável gerado gratuitamente em recibogratis.com.br',
                italics: true,
                size: 16,
                color: '6B7280',
                font: 'Calibri',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = (input.fileNameSlug || input.docTitle || 'recibo')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  link.download = `${safeName}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
