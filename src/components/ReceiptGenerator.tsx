import React, { useState, useRef, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import CurrencyInput from "react-currency-input-field";
import { cpf, cnpj } from "cpf-cnpj-validator";
import extenso from "extenso";
import {
  Printer,
  FileText,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  MessageCircle,
  Upload,
  QrCode,
  Download,
  PenTool,
  Sparkles,
  Image as ImageIcon,
  FileDown,
  Loader2,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { cn } from "../utils/cn";
import { generatePixPayload } from "../utils/pix";
import { saveDocument, getDocumentToPrefill } from "../utils/documentHistory";
import { generateReceiptDocx } from "../utils/generateDocx";
import { SignatureModal } from "./SignatureModal";

import { AdSense } from "./AdSense";

interface ReceiptData {
  numero: string;
  valor: string;
  pagadorNome: string;
  pagadorDocumento: string;
  recebedorNome: string;
  recebedorDocumento: string;
  referenteA: string;
  cidade: string;
  data: string;
  formaPagamento: string;
  logo: string;
  chavePix: string;
  pixTransacaoId?: string;
  incluirQrCodePix?: boolean;
  assinaturaUrl?: string;
  // Novos campos para Aluguel
  aluguelMesRef?: string;
  aluguelAnoRef?: string;
  aluguelCep?: string;
  aluguelEndereco?: string;
  aluguelNumero?: string;
  aluguelBairro?: string;
  aluguelComplemento?: string;
  aluguelCidade?: string;
  aluguelUf?: string;
  aluguelTipo?: string;
  observacao?: string;
  pagamentoDetalhes?: string; // Para conta, chave pix específica, etc.

  // Novos campos para Cuidador
  cuidadorPaciente?: string;
  cuidadorDataInicio?: string;
  cuidadorDataFim?: string;
  cuidadorPlantoes?: string;
  cuidadorTransporte?: string;
  // Novos campos para Pintor
  pinturaEndereco?: string;
  pinturaAmbientes?: string;
  pinturaTipo?: string;

  // Novos campos para Promissória
  vencimento?: string;
  quantidadeParcelas?: string;
  periodicidade?: "mensal" | "anual";
  avalistaNome?: string;
  avalistaDocumento?: string;
  avalistaTelefone?: string;
  devedorCep?: string;
  devedorEndereco?: string;
  devedorNumero?: string;
  devedorBairro?: string;
  devedorComplemento?: string;
  devedorCidade?: string;
  devedorUf?: string;
}

interface ReceiptGeneratorProps {
  key?: string;
  title: string;
  defaultReferenteA?: string;
  singlePageMode?: boolean;
}

export function ReceiptGenerator({
  title,
  defaultReferenteA = "",
  singlePageMode = false,
}: ReceiptGeneratorProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [data, setData] = useState<ReceiptData>({
    numero: "001",
    valor: "",
    pagadorNome: "",
    pagadorDocumento: "",
    recebedorNome: "",
    recebedorDocumento: "",
    referenteA: "",
    cidade: "",
    data: "",
    formaPagamento: title.toLowerCase().includes("pix") ? "PIX" : "Dinheiro",
    logo: "",
    chavePix: "",
    pixTransacaoId: "",
    incluirQrCodePix: true,
    aluguelMesRef: "Janeiro",
    aluguelAnoRef: "",
    aluguelCep: "",
    aluguelEndereco: "",
    aluguelNumero: "",
    aluguelBairro: "",
    aluguelComplemento: "",
    aluguelCidade: "",
    aluguelUf: "",
    aluguelTipo: "",
    observacao: "",
    pagamentoDetalhes: "",

    // Default Cuidador
    cuidadorPaciente: "",
    cuidadorDataInicio: "",
    cuidadorDataFim: "",
    cuidadorPlantoes: "",
    cuidadorTransporte: "",
    // Default Pintor
    pinturaEndereco: "",
    pinturaAmbientes: "",
    pinturaTipo: "",

    // Default Promissória
    vencimento: "",
    quantidadeParcelas: "1",
    periodicidade: "mensal",
    avalistaNome: "",
    avalistaDocumento: "",
    avalistaTelefone: "",
    devedorCep: "",
    devedorEndereco: "",
    devedorNumero: "",
    devedorBairro: "",
    devedorComplemento: "",
    devedorCidade: "",
    devedorUf: "",
  });

  useEffect(() => {
    const today = new Date();
    const formattedToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const formattedNextMonth = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-${String(nextMonth.getDate()).padStart(2, "0")}`;

    setData((prev) => ({
      ...prev,
      data: formattedToday,
      aluguelAnoRef: today.getFullYear().toString(),
      vencimento: formattedNextMonth
    }));

    const savedData = localStorage.getItem("receiptIssuerData");
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (parsed.recebedorNome || parsed.recebedorDocumento) {
          setHasAutoFilledIssuer(true);
        }
        setData((prev) => ({
          ...prev,
          recebedorNome: parsed.recebedorNome || "",
          recebedorDocumento: parsed.recebedorDocumento || "",
          cidade: parsed.cidade || "",
          logo: parsed.logo || "",
          chavePix: parsed.chavePix || "",
        }));
      } catch (e) {
        console.error("Failed to parse saved issuer data", e);
      }
    }

    // Read prefill data from document history or URL search params
    if (typeof window !== "undefined") {
      const prefill = getDocumentToPrefill();
      if (prefill && prefill.doc && prefill.doc.formData) {
        setData((prev) => ({
          ...prev,
          ...prefill.doc.formData,
        }));
      } else {
        try {
          // Prefill da home vem por sessionStorage (nunca pela URL)
          let prefillData: any = null;
          const stored = sessionStorage.getItem("quickReceiptPrefill");
          if (stored) {
            prefillData = JSON.parse(stored);
            sessionStorage.removeItem("quickReceiptPrefill");
          }
          // Links antigos com dados na URL: usa uma vez e limpa a barra de endereço
          const searchParams = new URLSearchParams(window.location.search);
          const urlValor = searchParams.get("valor");
          const urlPagador = searchParams.get("pagador");
          const urlRecebedor = searchParams.get("recebedor");
          if (urlValor || urlPagador || urlRecebedor) {
            window.history.replaceState(null, "", window.location.pathname);
          }
          const valor = prefillData?.valor || urlValor;
          const pagador = prefillData?.pagador || urlPagador;
          const recebedor = prefillData?.recebedor || urlRecebedor;
          if (valor || pagador || recebedor) {
            setData((prev) => ({
              ...prev,
              ...(valor ? { valor } : {}),
              ...(pagador ? { pagadorNome: pagador } : {}),
              ...(recebedor ? { recebedorNome: recebedor } : {}),
            }));
          }
        } catch (e) {
          // Safe catch
        }
      }
    }
  }, []);

  useEffect(() => {
    const issuerData = {
      recebedorNome: data.recebedorNome,
      recebedorDocumento: data.recebedorDocumento,
      cidade: data.cidade,
      logo: data.logo,
      chavePix: data.chavePix,
    };
    localStorage.setItem("receiptIssuerData", JSON.stringify(issuerData));
  }, [
    data.recebedorNome,
    data.recebedorDocumento,
    data.cidade,
    data.logo,
    data.chavePix,
  ]);

  useEffect(() => {
    if (title.toLowerCase().includes("cuidador")) {
      const parts = [];
      if (data.cuidadorPaciente)
        parts.push(
          `serviços de cuidador(a) prestados ao paciente ${data.cuidadorPaciente}`,
        );
      if (data.cuidadorDataInicio && data.cuidadorDataFim) {
        // Format dates if they are in YYYY-MM-DD
        const formatBR = (d: string) => {
          if (!d) return "";
          const p = d.split("-");
          return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
        };

        parts.push(
          `no período de ${formatBR(data.cuidadorDataInicio)} a ${formatBR(data.cuidadorDataFim)}`,
        );
      }
      if (data.cuidadorPlantoes)
        parts.push(`correspondente a ${data.cuidadorPlantoes}`);
      if (data.cuidadorTransporte)
        parts.push(
          `incluindo R$ ${data.cuidadorTransporte} de auxílio transporte`,
        );

      if (parts.length > 0) {
        setData((prev) => ({
          ...prev,
          referenteA: `Pagamento referente a ${parts.join(", ")}.`,
        }));
      }
    }
  }, [
    data.cuidadorPaciente,
    data.cuidadorDataInicio,
    data.cuidadorDataFim,
    data.cuidadorPlantoes,
    data.cuidadorTransporte,
    title,
  ]);

  useEffect(() => {
    if (title.toLowerCase().includes("pintor") || title.toLowerCase().includes("pintura")) {
      const parts = [];
      if (data.pinturaTipo) parts.push(`serviços de pintura ${data.pinturaTipo}`);
      else parts.push(`serviços de pintura`);
      
      if (data.pinturaAmbientes) parts.push(`nos ambientes: ${data.pinturaAmbientes}`);
      if (data.pinturaEndereco) parts.push(`no imóvel localizado em: ${data.pinturaEndereco}`);
      
      if (parts.length > 1 || data.pinturaTipo) {
        setData((prev) => ({
          ...prev,
          referenteA: `Pagamento referente a ${parts.join(", ")}.`,
        }));
      }
    }
  }, [
    data.pinturaTipo,
    data.pinturaAmbientes,
    data.pinturaEndereco,
    title,
  ]);

  const [errors, setErrors] = useState<
    Partial<Record<keyof ReceiptData, string>>
  >({});
  const [duasVias, setDuasVias] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [hasAutoFilledIssuer, setHasAutoFilledIssuer] = useState(false);
  const [isGeneratingDocx, setIsGeneratingDocx] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [actionStatus, setActionStatus] = useState<{
    type: "info" | "success" | "error";
    message: string;
  } | null>(null);
  const [cnpjLookupLoading, setCnpjLookupLoading] = useState<{
    pagador?: boolean;
    recebedor?: boolean;
  }>({});
  const [cepLookupLoading, setCepLookupLoading] = useState(false);
  const isReciboSimples = title.toLowerCase().includes("simples");

  const getDocType = () => {
    const t = title.toLowerCase();
    if (t.includes("pix")) return "pix";
    if (t.includes("promissória")) return "promissoria";
    if (t.includes("orçamento")) return "orcamento";
    if (t.includes("ordem de serviço")) return "os";
    if (t.includes("termo")) return "termo";
    if (t.includes("vale-transporte")) return "vale";
    if (t.includes("vale alimentação") || t.includes("vale-alimentação"))
      return "vale-alimentacao";
    if (t.includes("aluguel") || t.includes("locação")) return "aluguel";
    if (t.includes("cuidador")) return "cuidador";
    if (t.includes("pintor") || t.includes("pintura")) return "pintor";
    return "recibo";
  };
  const docType = getDocType();

  const isSemLogo =
    isReciboSimples ||
    (docType === "aluguel" && !title.toLowerCase().includes("logo")) ||
    docType === "promissoria";
  const isComAvalista = title.toLowerCase().includes("avalista");

  const getStepTitle = (type: "pagador" | "recebedor") => {
    if (type === "pagador") {
      if (docType === "aluguel") return "Dados do Locatário";
      if (docType === "vale" || docType === "vale-alimentacao")
        return "Dados do Empregador";
      if (docType === "cuidador") return "Dados do Responsável";
      if (docType === "pintor") return "Dados do Cliente";
      return "Dados do Pagador";
    } else {
      if (docType === "aluguel") return "Dados do Locador";
      if (docType === "vale" || docType === "vale-alimentacao")
        return "Dados do Funcionário";
      if (docType === "cuidador") return "Dados do Cuidador";
      if (docType === "pintor") return "Dados do Pintor/Profissional";
      return "Dados do Recebedor";
    }
  };

  const steps =
    docType === "promissoria"
      ? [
          { id: "valor", title: "Valores e Vencimento" },
          { id: "credor", title: "Dados do Credor" },
          { id: "devedor", title: "Dados do Devedor" },
          ...(isComAvalista
            ? [{ id: "avalista", title: "Dados do Avalista" }]
            : []),
          { id: "detalhes", title: "Praça de Pagamento" },
          { id: "concluido", title: "Finalizar" },
        ]
      : [
          { id: "valor", title: "Valor e Pagamento" },
          { id: "pagador", title: getStepTitle("pagador") },
          { id: "recebedor", title: getStepTitle("recebedor") },
          { id: "detalhes", title: "Detalhes do Recibo" },
          { id: "concluido", title: "Finalizar" },
        ];

  const componentRef = useRef<HTMLDivElement>(null);

  const saveReceiptHistory = () => {
    try {
      if (typeof window === "undefined") return;
      const currentSlug = window.location.pathname.replace(/^\//, "") || "recibo-simples";
      saveDocument({
        category: "recibo",
        modelSlug: currentSlug,
        title: getDocTitle() || title || "Recibo de Pagamento",
        formattedDate: new Date().toLocaleDateString("pt-BR"),
        valor: data.valor,
        pagador: data.pagadorNome,
        recebedor: data.recebedorNome,
        descricao: data.referenteA,
        url: window.location.pathname,
        formData: data,
      });
    } catch {
      // Safe catch
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Recibo_${data.pagadorNome || "Documento"}`,
    onAfterPrint: () => {
      saveReceiptHistory();
    },
    onPrintError: (error) => {
      console.error("Print failed", error);
      setActionStatus({
        type: "error",
        message: "Não foi possível abrir a janela de impressão. Utilize o botão 'Baixar PDF' abaixo.",
      });
    },
  });

  const validateDocument = (doc: string) => {
    const cleanDoc = doc.replace(/\D/g, "");
    if (!cleanDoc) return true; // allow empty while typing
    if (cleanDoc.length <= 11) {
      return cpf.isValid(cleanDoc);
    }
    return cnpj.isValid(cleanDoc);
  };

  const formatDocument = (doc: string) => {
    const cleanDoc = doc.replace(/\D/g, "");
    if (cleanDoc.length <= 11) {
      return cpf.format(cleanDoc);
    }
    return cnpj.format(cleanDoc);
  };

  const lookupCnpjData = async (
    target: "pagador" | "recebedor",
    cleanCnpj: string,
  ) => {
    try {
      setCnpjLookupLoading((prev) => ({ ...prev, [target]: true }));
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
      if (!res.ok) return;
      const company = await res.json();
      const companyName = company.razao_social || company.nome_fantasia || "";
      const companyCity = company.municipio
        ? company.uf
          ? `${company.municipio} - ${company.uf}`
          : company.municipio
        : "";

      if (companyName) {
        setData((prev) => ({
          ...prev,
          ...(target === "pagador"
            ? { pagadorNome: prev.pagadorNome.trim() ? prev.pagadorNome : companyName }
            : {
                recebedorNome: prev.recebedorNome.trim() ? prev.recebedorNome : companyName,
                cidade: prev.cidade.trim() ? prev.cidade : companyCity,
              }),
        }));
        setActionStatus({
          type: "success",
          message: `CNPJ localizado: ${companyName}`,
        });
      }
    } catch {
      // Silently ignore network errors on optional CNPJ autocomplete
    } finally {
      setCnpjLookupLoading((prev) => ({ ...prev, [target]: false }));
    }
  };

  const lookupCepData = async (cleanCep: string, target: "aluguel" | "devedor") => {
    try {
      setCepLookupLoading(true);
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      if (!res.ok) return;
      const addr = await res.json();
      if (addr.erro) return;
      setData((prev) => ({
        ...prev,
        ...(target === "aluguel"
          ? {
              aluguelEndereco: addr.logradouro || prev.aluguelEndereco,
              aluguelBairro: addr.bairro || prev.aluguelBairro,
              aluguelCidade: addr.localidade || prev.aluguelCidade,
              aluguelUf: addr.uf || prev.aluguelUf,
            }
          : {
              devedorEndereco: addr.logradouro || prev.devedorEndereco,
              devedorBairro: addr.bairro || prev.devedorBairro,
              devedorCidade: addr.localidade || prev.devedorCidade,
              devedorUf: addr.uf || prev.devedorUf,
            }),
      }));
    } catch {
      // Silently ignore optional CEP autocomplete failure
    } finally {
      setCepLookupLoading(false);
    }
  };

  const handleDocumentChange = (
    field: "pagadorDocumento" | "recebedorDocumento" | "avalistaDocumento",
    value: string,
  ) => {
    const cleanDoc = value.replace(/\D/g, "");
    const formatted = formatDocument(value);
    setData((prev) => ({ ...prev, [field]: formatted }));

    if (value && !validateDocument(value)) {
      setErrors((prev) => ({ ...prev, [field]: "CPF/CNPJ inválido" }));
    } else {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
      if (
        cleanDoc.length === 14 &&
        cnpj.isValid(cleanDoc) &&
        (field === "pagadorDocumento" || field === "recebedorDocumento")
      ) {
        lookupCnpjData(
          field === "pagadorDocumento" ? "pagador" : "recebedor",
          cleanDoc,
        );
      }
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setData((prev) => ({ ...prev, [name]: value }));
    // Aviso de sucesso some ao editar qualquer campo
    setActionStatus((prev) => (prev && prev.type === "success" ? null : prev));
    // Clear error when user types
    if (errors[name as keyof ReceiptData]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name as keyof ReceiptData];
        return newErrors;
      });
    }
  };

  const validateCurrentStep = () => {
    const newErrors: Partial<Record<keyof ReceiptData, string>> = {};
    let isValid = true;
    const stepId = steps[currentStep].id;

    if (stepId === "valor") {
      if (
        !data.valor ||
        data.valor === "0,00" ||
        data.valor === "0" ||
        data.valor === ""
      ) {
        newErrors.valor = "O valor é obrigatório";
        isValid = false;
      }
      if (
        docType === "promissoria" &&
        (!data.quantidadeParcelas || Number(data.quantidadeParcelas) < 1)
      ) {
        newErrors.quantidadeParcelas = "Quantia inválida";
        isValid = false;
      }
      if (docType === "promissoria" && !data.vencimento) {
        newErrors.vencimento = "Vencimento obrigatório";
        isValid = false;
      }
    } else if (stepId === "pagador" || stepId === "devedor") {
      if (!data.pagadorNome.trim()) {
        newErrors.pagadorNome = "Nome é obrigatório";
        isValid = false;
      }
      if (data.pagadorDocumento && !validateDocument(data.pagadorDocumento)) {
        newErrors.pagadorDocumento = "CPF/CNPJ inválido";
        isValid = false;
      }
    } else if (stepId === "recebedor" || stepId === "credor") {
      if (!data.recebedorNome.trim()) {
        newErrors.recebedorNome = "Nome é obrigatório";
        isValid = false;
      }
      if (
        data.recebedorDocumento &&
        !validateDocument(data.recebedorDocumento)
      ) {
        newErrors.recebedorDocumento = "CPF/CNPJ inválido";
        isValid = false;
      }
    } else if (stepId === "avalista") {
      if (!data.avalistaNome?.trim()) {
        newErrors.avalistaNome = "Nome do avalista é obrigatório";
        isValid = false;
      }
    } else if (stepId === "detalhes") {
      if (
        docType !== "aluguel" &&
        docType !== "promissoria" &&
        !data.referenteA.trim()
      ) {
        newErrors.referenteA = "A referência é obrigatória";
        isValid = false;
      }
      if (!data.cidade.trim()) {
        newErrors.cidade = "A cidade é obrigatória";
        isValid = false;
      }
      if (!data.data) {
        newErrors.data = "A data é obrigatória";
        isValid = false;
      }
    }

    setErrors((prev) => ({ ...prev, ...newErrors }));
    return isValid;
  };

  const nextStep = () => {
    if (validateCurrentStep() && currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const validateSinglePage = () => {
    const newErrors: Record<string, string> = {};
    if (!data.valor || data.valor === "0,00") {
      newErrors.valor = "Informe o valor do recibo";
    }
    if (!data.pagadorNome?.trim()) {
      newErrors.pagadorNome = "Informe o nome do pagador";
    }
    if (!data.recebedorNome?.trim()) {
      newErrors.recebedorNome = "Informe o nome do recebedor";
    }
    if (docType !== "aluguel" && !data.referenteA?.trim()) {
      newErrors.referenteA = "Informe o motivo do pagamento";
    }
    if (!data.cidade?.trim()) {
      newErrors.cidade = "Informe a cidade";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      const firstErrorKey = Object.keys(newErrors)[0];
      const el = document.getElementById(`${firstErrorKey}-single`);
      if (el) el.focus();
      return false;
    }
    return true;
  };

  const generatePDFBlob = async () => {
    if (!componentRef.current) return null;

    try {
      // Dynamically import heavy libraries for PDF generation
      const [html2canvasModule, jsPDFModule] = await Promise.all([
        import("html2canvas-pro"),
        import("jspdf"),
      ]);
      const html2canvas = html2canvasModule.default;
      const { jsPDF } = jsPDFModule;

      // Force element to use desktop width for consistent PDF output
      const originalWidth = componentRef.current.style.width;
      const originalMaxWidth = componentRef.current.style.maxWidth;
      componentRef.current.style.width = "800px";
      componentRef.current.style.maxWidth = "800px";

      const canvas = await html2canvas(componentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff", // Ensures the gap rendering is white
        windowWidth: 800,
      });

      // Restore original styles
      componentRef.current.style.width = originalWidth;
      componentRef.current.style.maxWidth = originalMaxWidth;

      const imgData = canvas.toDataURL("image/jpeg", 0.95);

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = 210; // A4 width
      const pdfHeight = 297; // A4 height
      const margin = 15; // standard print margin
      let contentWidth = pdfWidth - margin * 2;
      let contentHeight = (canvas.height * contentWidth) / canvas.width;

      // Prevent overflow if the receipt is unusually long
      if (contentHeight > pdfHeight - margin * 2) {
        contentHeight = pdfHeight - margin * 2;
        contentWidth = (canvas.width * contentHeight) / canvas.height;
      }

      // Center horizontally if width was scaled down
      const xPos = margin + (pdfWidth - margin * 2 - contentWidth) / 2;

      pdf.addImage(imgData, "JPEG", xPos, margin, contentWidth, contentHeight);
      return pdf.output("blob");
    } catch (error) {
      console.error("Error generating PDF:", error);
      return null;
    }
  };

  const formatDate = (dateString: string, full: boolean = false) => {
    if (!dateString) return "";
    try {
      const [year, month, day] = dateString.split("T")[0].split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      if (full) {
        return date.toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        });
      }
      return date.toLocaleDateString("pt-BR");
    } catch (e) {
      return dateString;
    }
  };

  const generateImageBlob = async () => {
    if (!componentRef.current) return null;
    try {
      const html2canvasModule = await import("html2canvas-pro");
      const html2canvas = html2canvasModule.default;

      const originalWidth = componentRef.current.style.width;
      const originalMaxWidth = componentRef.current.style.maxWidth;
      componentRef.current.style.width = "800px";
      componentRef.current.style.maxWidth = "800px";

      const canvas = await html2canvas(componentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 800,
      });

      componentRef.current.style.width = originalWidth;
      componentRef.current.style.maxWidth = originalMaxWidth;

      return await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), "image/png"),
      );
    } catch (error) {
      console.error("Error generating PNG:", error);
      return null;
    }
  };

  const handleDownloadImage = async () => {
    try {
      setIsGeneratingImage(true);
      setActionStatus(null);
      const blob = await generateImageBlob();
      if (blob) {
        saveReceiptHistory();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Recibo_${data.pagadorNome || "Documento"}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setActionStatus({
          type: "success",
          message: "Imagem PNG salva com sucesso! Ideal para anexar no WhatsApp.",
        });
      } else {
        setActionStatus({
          type: "error",
          message: "Não foi possível gerar a imagem PNG. Tente novamente.",
        });
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleDownloadDocx = async () => {
    try {
      setIsGeneratingDocx(true);
      setActionStatus(null);
      if (data.valor && data.pagadorNome) {
        saveReceiptHistory();
      }
      const aluguelEnderecoCompleto =
        docType === "aluguel"
          ? `${data.aluguelEndereco || "______________________"}, ${data.aluguelNumero || "___"}${data.aluguelComplemento ? ` - ${data.aluguelComplemento}` : ""} - ${data.aluguelBairro || "______________"} - ${data.aluguelCidade || "______________"}/${data.aluguelUf || "__"} - CEP: ${data.aluguelCep || "________-___"}${data.aluguelTipo ? ` (${data.aluguelTipo})` : ""}`
          : undefined;

      await generateReceiptDocx({
        docTitle: getDocTitle(),
        docType,
        numero: data.numero || "001",
        valorFormatted: formatCurrency(data.valor),
        valorExtenso: data.valor && data.valor !== "0,00" ? getValorExtenso(data.valor) : "",
        pagadorNome: data.pagadorNome,
        pagadorDocumento: data.pagadorDocumento,
        recebedorNome: data.recebedorNome,
        recebedorDocumento: data.recebedorDocumento,
        referenteA: data.referenteA,
        cidade: data.cidade,
        dataFormatted: data.data ? formatDate(data.data) : "",
        formaPagamento: data.formaPagamento,
        pagamentoDetalhes: data.pagamentoDetalhes,
        pixTransacaoId: data.pixTransacaoId,
        chavePix: data.chavePix,
        observacao: data.observacao,
        aluguelEnderecoCompleto,
        aluguelMesRef: data.aluguelMesRef,
        aluguelAnoRef: data.aluguelAnoRef,
        fileNameSlug: title,
      });

      setActionStatus({
        type: "success",
        message: "Arquivo Word (.docx) baixado com sucesso!",
      });
    } catch (error) {
      console.error("Error generating DOCX:", error);
      setActionStatus({
        type: "error",
        message: "Não foi possível gerar o arquivo Word. Tente novamente.",
      });
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  const handleWhatsApp = async () => {
    const formattedDate = data.data ? formatDate(data.data) : "";
    const text = `*${getDocTitle()} - R$ ${formatCurrency(data.valor)}*\n\nRecebi(emos) de *${data.pagadorNome}*${data.pagadorDocumento ? ` (CPF/CNPJ: ${data.pagadorDocumento})` : ""}, a importância de *R$ ${formatCurrency(data.valor)}*.\n\n${docType === "aluguel" ? "Referente ao pagamento do aluguel do imóvel." : `Referente a: ${data.referenteA}.`}\nPagamento efetuado através de: ${data.formaPagamento}${data.pagamentoDetalhes ? ` - ${data.pagamentoDetalhes}` : ""}.\n\n${data.cidade}, ${formattedDate}.\n\nRecebedor: *${data.recebedorNome}*${data.recebedorDocumento ? ` (CPF/CNPJ: ${data.recebedorDocumento})` : ""}\n\n_Gerado gratuitamente em recibogratis.com.br_`;

    // Share PDF natively on supported mobile browsers
    if (navigator.share) {
      try {
        const blob = await generatePDFBlob();
        if (blob) {
          const file = new File(
            [blob],
            `Recibo_${data.pagadorNome || "Documento"}.pdf`,
            { type: "application/pdf" },
          );
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: getDocTitle(),
              text,
              files: [file],
            });
            return;
          }
        }
      } catch (e) {
        console.error("Error sharing file:", e);
      }
    }

    // Desktop non-blocking flow: try copying receipt PNG to clipboard + open WhatsApp Web
    let copiedPng = false;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const imgBlob = await generateImageBlob();
        if (imgBlob) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": imgBlob })]);
          copiedPng = true;
        }
      }
    } catch {
      copiedPng = false;
    }

    setActionStatus({
      type: "info",
      message: copiedPng
        ? "Imagem do recibo copiada! No WhatsApp Web, basta colar (Ctrl+V) junto com o texto."
        : "WhatsApp aberto com o resumo do recibo! Se quiser enviar o arquivo visual, clique em 'Baixar PNG' ou 'Baixar PDF'.",
    });

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      setActionStatus(null);
      const blob = await generatePDFBlob();
      if (blob) {
        saveReceiptHistory();

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Recibo_${data.pagadorNome || "Documento"}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setActionStatus({
          type: "success",
          message: "PDF gerado e salvo no seu dispositivo e em Meus Documentos.",
        });
      } else {
        setActionStatus({
          type: "error",
          message: "Não foi possível gerar o PDF. Tente novamente.",
        });
      }
    } catch (error) {
      console.error("Error downloading PDF:", error);
      setActionStatus({
        type: "error",
        message: "Ocorreu um erro ao gerar o PDF.",
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const getValorExtenso = (valorStr: string) => {
    if (!valorStr) return "";
    try {
      const cleanStr = valorStr.replace(",", ".");
      const numericValue = parseFloat(cleanStr);
      if (isNaN(numericValue)) return "";
      return extenso(numericValue, { mode: "currency" });
    } catch (e) {
      return "";
    }
  };

  const formatCurrency = (valorStr: string) => {
    if (!valorStr) return "0,00";
    try {
      const cleanStr = valorStr.replace(",", ".");
      const numericValue = parseFloat(cleanStr);
      if (isNaN(numericValue)) return "0,00";
      return numericValue.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } catch (e) {
      return "0,00";
    }
  };

  const getDocTitle = () => {
    if (docType === "pix") return "RECIBO DE PAGAMENTO PIX";
    if (docType === "promissoria") return "NOTA PROMISSÓRIA";
    if (docType === "orcamento") return "ORÇAMENTO";
    if (docType === "os") return "ORDEM DE SERVIÇO";
    if (docType === "termo") return "TERMO DE PRESTAÇÃO DE SERVIÇO";
    if (docType === "vale") return "VALE-TRANSPORTE";
    if (docType === "vale-alimentacao") return "RECIBO DE VALE-ALIMENTAÇÃO";
    if (docType === "aluguel") return "RECIBO DE ALUGUEL";
    return "RECIBO";
  };

  const getDocumentBodyText = () => {
    switch (docType) {
      case "promissoria":
        return (
          <>
            <p className="text-justify indent-8">
              Aos{" "}
              <span className="font-bold">
                {data.data ? formatDate(data.data) : "___/___/20__"}
              </span>{" "}
              pagarei(emos) por esta única via de NOTA PROMISSÓRIA a{" "}
              <span className="font-bold uppercase">
                {data.recebedorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.recebedorDocumento || "_________________________"}
              </span>{" "}
              ou à sua ordem, a quantia de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , pagável em{" "}
              <span className="font-bold uppercase">
                {data.cidade || "_________________________"}
              </span>
              .
            </p>
            <p className="text-justify indent-8">
              Esta nota promissória é referente a{" "}
              <span className="font-bold uppercase">
                {data.referenteA ||
                  "________________________________________________________________________________________________"}
              </span>
              . Fica eleito o foro desta referida praça de pagamento para
              dirimir qualquer dúvida.
            </p>
          </>
        );
      case "orcamento":
      case "os":
      case "termo":
        return (
          <>
            <p className="text-justify indent-8">
              Empresa / Profissional:{" "}
              <span className="font-bold uppercase">
                {data.recebedorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.recebedorDocumento || "_________________________"}
              </span>
              .
            </p>
            <p className="text-justify indent-8">
              Cliente:{" "}
              <span className="font-bold uppercase">
                {data.pagadorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.pagadorDocumento || "_________________________"}
              </span>
              .
            </p>
            <p className="text-justify indent-8 mt-2">
              Apresentamos o presente {getDocTitle()} no valor total de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , referente aos seguintes serviços / produtos:
            </p>
            <p className="text-justify indent-8 mt-2 italic border border-gray-300 p-2">
              <span className="font-bold uppercase">
                {data.referenteA ||
                  "________________________________________________________________________________________________"}
              </span>
            </p>
            <p className="mt-4">
              <span className="font-bold">
                Forma de Pagamento sugerida/acordada:
              </span>{" "}
              {data.formaPagamento}{" "}
              {data.pagamentoDetalhes ? ` - ${data.pagamentoDetalhes}` : ""}
            </p>
          </>
        );
      case "vale":
        return (
          <>
            <p className="text-justify indent-8">
              Recebi(emos) de{" "}
              <span className="font-bold uppercase">
                {data.pagadorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.pagadorDocumento || "_________________________"}
              </span>
              , o correspondente a vale-transporte / auxílio deslocamento no
              valor de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , referente a{" "}
              <span className="font-bold uppercase">
                {data.referenteA ||
                  "________________________________________________________________________________________________"}
              </span>
              .
            </p>

            <p className="text-justify indent-8">
              Declaro que os valores recebidos serão utilizados exclusivamente
              para despesas de deslocamento e assumo a responsabilidade por
              estas informações.
            </p>
          </>
        );
      case "vale-alimentacao":
        return (
          <>
            <p className="text-justify indent-8">
              Recebi(emos) de{" "}
              <span className="font-bold uppercase">
                {data.pagadorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.pagadorDocumento || "_________________________"}
              </span>
              , o correspondente a vale-alimentação / auxílio alimentação no
              valor de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , referente a{" "}
              <span className="font-bold uppercase">
                {data.referenteA ||
                  "________________________________________________________________________________________________"}
              </span>
              .
            </p>

            <p className="text-justify indent-8">
              Declaro que os valores recebidos serão utilizados exclusivamente
              para despesas com alimentação e assumo a responsabilidade por
              estas informações.
            </p>
          </>
        );
      case "aluguel":
        return (
          <>
            <p className="text-justify indent-8">
              Recebi(emos) de{" "}
              <span className="font-bold uppercase">
                {data.pagadorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.pagadorDocumento || "_________________________"}
              </span>
              , a importância de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , referente ao pagamento do aluguel do imóvel localizado em:{" "}
              <span className="font-bold">
                {data.aluguelEndereco || "______________________"},{" "}
                {data.aluguelNumero || "___"}{" "}
                {data.aluguelComplemento ? ` - ${data.aluguelComplemento}` : ""}{" "}
                - {data.aluguelBairro || "______________"} -{" "}
                {data.aluguelCidade || "______________"}/
                {data.aluguelUf || "__"} - CEP:{" "}
                {data.aluguelCep || "________-___"} -{" "}
                {data.aluguelTipo || "_____________"}
              </span>
              , competência / mês de referência:{" "}
              <span className="font-bold uppercase">
                {data.aluguelMesRef || "_____"} / {data.aluguelAnoRef || "____"}
              </span>
              .
            </p>

            <p className="text-justify indent-8">
              Para maior clareza, firmo(amos) o presente documento para que
              produza os seus efeitos legais, dando plena, rasa e geral quitação
              pelo valor acima recebido.
            </p>

            <p>
              <span className="font-bold">Forma de Pagamento:</span>{" "}
              {data.formaPagamento}{" "}
              {data.pagamentoDetalhes ? ` - ${data.pagamentoDetalhes}` : ""}
            </p>
            {data.observacao && (
              <p className="mt-2 text-justify">
                <span className="font-bold">Observação:</span> {data.observacao}
              </p>
            )}
          </>
        );
      default:
        // Padrão (Recibo)
        return (
          <>
            <p className="text-justify indent-8">
              Recebi(emos) de{" "}
              <span className="font-bold uppercase">
                {data.pagadorNome ||
                  "________________________________________________"}
              </span>
              , inscrito(a) no CPF/CNPJ sob o nº{" "}
              <span className="font-bold">
                {data.pagadorDocumento || "_________________________"}
              </span>
              , a importância de{" "}
              <span className="font-bold">R$ {formatCurrency(data.valor)}</span>{" "}
              {data.valor && data.valor !== "0,00"
                ? `(${getValorExtenso(data.valor)})`
                : ""}
              , referente a{" "}
              <span className="font-bold uppercase">
                {data.referenteA
                  ? data.referenteA.replace(/\.+$/, "")
                  : "________________________________________________________________________________________________"}
              </span>
              .
            </p>

            <p className="text-justify indent-8">
              Para maior clareza, firmo(amos) o presente documento para que
              produza os seus efeitos legais, dando plena, rasa e geral quitação
              pelo valor acima recebido.
            </p>

            <p>
              <span className="font-bold">Forma de Pagamento:</span>{" "}
              {data.formaPagamento}{" "}
              {data.pagamentoDetalhes ? `(${data.formaPagamento === "PIX" ? "Chave: " : ""}${data.pagamentoDetalhes})` : ""}
              {data.pixTransacaoId ? ` | Autenticação/ID: ${data.pixTransacaoId}` : ""}
            </p>
          </>
        );
    }
  };

  const getPagadorLabel = () => {
    if (docType === "promissoria") return "Nome do Emitente (Quem vai pagar)";
    if (docType === "orcamento" || docType === "os" || docType === "termo")
      return "Nome do Cliente";
    if (docType === "vale" || docType === "vale-alimentacao")
      return "Nome da Empresa / Empregador (Quem paga)";
    if (docType === "aluguel") return "Locatário(a)";
    return "Quem está pagando? (Pagador)";
  };

  const getRecebedorLabel = () => {
    if (docType === "promissoria") return "Nome do Credor / Beneficiário";
    if (docType === "orcamento" || docType === "os" || docType === "termo")
      return "Nome do Profissional ou Empresa";
    if (docType === "vale" || docType === "vale-alimentacao")
      return "Nome do Funcionário / Beneficiário";
    if (docType === "aluguel") return "Locador(a)";
    return "Quem está recebendo? (Recebedor)";
  };

  const getSignatureTitle = () => {
    if (docType === "promissoria") return "Assinatura do Emitente (Pagador)";
    if (docType === "orcamento" || docType === "os")
      return "Assinatura do Profissional / Empresa";
    if (docType === "vale" || docType === "vale-alimentacao")
      return "Assinatura do Beneficiário";
    return "Assinatura do Recebedor";
  };

  const getSignatureName = () => {
    if (docType === "promissoria")
      return data.pagadorNome || getSignatureTitle();
    return data.recebedorNome || getSignatureTitle();
  };

  const getSignatureDoc = () => {
    if (docType === "promissoria") return data.pagadorDocumento;
    return data.recebedorDocumento;
  };

  const renderPromissoria = (index: number, total: number) => {
    // Calculando a data de vencimento da parcela atual
    let currentVencimento = "";
    if (data.vencimento) {
      const vDate = new Date(data.vencimento + "T12:00:00"); // Evitar problemas de timezone
      if (data.periodicidade === "mensal") {
        vDate.setMonth(vDate.getMonth() + index);
      } else if (data.periodicidade === "anual") {
        vDate.setFullYear(vDate.getFullYear() + index);
      }
      currentVencimento = formatDate(vDate.toISOString().split("T")[0]);
    } else {
      currentVencimento = "___/___/20__";
    }

    const nTitulo =
      total > 1
        ? `Nº ${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`
        : `Nº 01 / 01`;

    return (
      <div
        key={`promissoria-${index}`}
        className="bg-[#FFFFE0] p-4 relative shadow-xl print:shadow-none border-2 border-black break-inside-avoid w-full mb-6 print:mb-4 font-sans"
      >
        {/* Avalista Sidebar (Classic yellow style) */}
        {isComAvalista && (
          <div className="absolute left-0 top-0 bottom-0 w-8 border-r-2 border-black flex items-center justify-center writing-vertical-lr rotate-180">
            <span className="text-xs font-bold tracking-widest uppercase">
              Avalista(s)
            </span>
          </div>
        )}

        <div
          className={`flex justify-between items-center border-b border-black pb-2 mb-3 ${isComAvalista ? "ml-10" : ""}`}
        >
          <div className="w-1/3">
            <p className="text-lg font-bold">{nTitulo}</p>
            <p className="font-semibold text-xs mt-1 uppercase">
              Vencimento:{" "}
              <span className="bg-white border text-sm border-black px-2 py-1 inline-block min-w-[120px] text-center ml-2">
                {currentVencimento}
              </span>
            </p>
          </div>
          <div className="w-1/3 text-center">
            <h1 className="text-xl font-bold uppercase tracking-widest leading-tight">
              NOTA PROMISSÓRIA
            </h1>
          </div>
          <div className="w-1/3 flex justify-end">
            <div className="flex items-center text-lg font-bold">
              <span className="mr-2">R$</span>
              <div className="bg-white border text-xl border-black px-4 py-1 min-w-[150px] text-right">
                {formatCurrency(data.valor)}
              </div>
            </div>
          </div>
        </div>

        <div
          className={`space-y-3 text-[13px] leading-relaxed text-black ${isComAvalista ? "ml-10" : ""}`}
        >
          <p className="text-justify indent-8 tracking-tight">
            Aos{" "}
            <span className="font-bold underline px-1">
              {currentVencimento}
            </span>{" "}
            pagarei(emos) por esta única via de NOTA PROMISSÓRIA a{" "}
            <span className="font-bold uppercase underline px-1">
              {data.recebedorNome ||
                "________________________________________________"}
            </span>
            , CPF/CNPJ{" "}
            <span className="font-bold underline px-1">
              {data.recebedorDocumento || "_________________________"}
            </span>
            , ou à sua ordem, a quantia de{" "}
            <span className="font-bold bg-gray-200 border border-gray-400 px-2 inline-block">
              {" "}
              {data.valor && data.valor !== "0,00"
                ? getValorExtenso(data.valor)
                : "____________________________________________________"}{" "}
            </span>
            , em moeda corrente deste país, pagável em{" "}
            <span className="font-bold uppercase underline px-1">
              {data.cidade || "_________________________"}
            </span>
            .
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 border-t border-black pt-2">
            <div>
              <p className="font-bold text-[11px] uppercase mb-1">
                Emitente (Devedor):
              </p>
              <div className="text-xs space-y-1">
                <p>
                  Nome:{" "}
                  <span className="uppercase border-b border-black border-dotted block w-full">
                    {data.pagadorNome || ""}
                  </span>
                </p>
                <div className="flex gap-2">
                  <p className="w-1/2">
                    CPF/CNPJ:{" "}
                    <span className="border-b border-black border-dotted block w-full">
                      {data.pagadorDocumento || ""}
                    </span>
                  </p>
                  <p className="w-1/2">
                    Data Emissão:{" "}
                    <span className="border-b border-black border-dotted block w-full">
                      {data.data ? formatDate(data.data) : ""}
                    </span>
                  </p>
                </div>
                <p>
                  Endereço:{" "}
                  <span className="uppercase border-b border-black border-dotted block w-full">
                    {data.devedorEndereco
                      ? `${data.devedorEndereco}, ${data.devedorNumero} ${data.devedorComplemento ? "- " + data.devedorComplemento : ""}`
                      : ""}
                  </span>
                </p>
              </div>
            </div>
            {isComAvalista ? (
              <div>
                <p className="font-bold text-[11px] uppercase mb-1">
                  Avalista:
                </p>
                <div className="text-xs space-y-1">
                  <p>
                    Nome:{" "}
                    <span className="uppercase border-b border-black border-dotted block w-full">
                      {data.avalistaNome || ""}
                    </span>
                  </p>
                  <div className="flex gap-2">
                    <p className="w-1/2">
                      CPF/CNPJ:{" "}
                      <span className="border-b border-black border-dotted block w-full">
                        {data.avalistaDocumento || ""}
                      </span>
                    </p>
                    <p className="w-1/2">
                      Telefone:{" "}
                      <span className="border-b border-black border-dotted block w-full">
                        {data.avalistaTelefone || ""}
                      </span>
                    </p>
                  </div>
                  <p>
                    Endereço:{" "}
                    <span className="uppercase border-b border-black border-dotted block w-full"></span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-end justify-end">
                <div className="text-xs flex flex-col items-center w-[250px]">
                  <div className="w-full border-t border-black border-dashed mb-1"></div>
                  <p className="font-bold uppercase text-[10px]">
                    Assinatura do Emitente
                  </p>
                </div>
              </div>
            )}
          </div>

          {isComAvalista && (
            <div className="flex justify-between items-end mt-4 pt-2">
              <div className="text-xs w-1/3">
                <p className="font-bold text-[10px] uppercase">
                  Praça Pagamento:
                </p>
                <p className="border-b border-black border-dotted">
                  {data.cidade || ""}
                </p>
              </div>

              <div className="flex gap-4 w-2/3 justify-end">
                <div className="flex flex-col items-center w-[200px]">
                  <div className="w-full border-t border-black mb-1"></div>
                  <p className="text-[10px] font-bold uppercase">
                    {data.pagadorNome || "Assinatura Emitente"}
                  </p>
                </div>

                <div className="flex flex-col items-center w-[200px]">
                  <div className="w-full border-t border-black mb-1"></div>
                  <p className="text-[10px] font-bold uppercase">
                    {data.avalistaNome || "Assinatura Avalista"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start mt-8">
        {/* Form Section - Wizard or Single Page */}
        <div className="flex flex-col gap-6">
          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
          {singlePageMode ? (
            <div className="space-y-5">
              {/* Header */}
              <div className="mb-4 pb-4 border-b border-gray-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 flex items-center gap-2">
                    <FileText className="text-emerald-700 w-6 h-6" />
                    Preenchimento Rápido
                  </h2>
                  <p className="text-gray-500 text-xs sm:text-sm mt-0.5">
                    Preencha em 1 tela e baixe na hora em PDF, Word (.docx) ou PNG
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full shrink-0 whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5" /> Sem Marca d&apos;Água
                </span>
              </div>

              {hasAutoFilledIssuer && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3 flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      <strong>Dados do recebedor salvos</strong> carregados automaticamente neste navegador.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("receiptIssuerData");
                      setHasAutoFilledIssuer(false);
                      setData((prev) => ({
                        ...prev,
                        recebedorNome: "",
                        recebedorDocumento: "",
                        chavePix: "",
                        logo: "",
                      }));
                    }}
                    className="text-emerald-700 hover:text-red-600 underline font-semibold ml-2 shrink-0 cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              )}

              {/* Logotipo quando aplicável */}
              {!isSemLogo && (
                <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl">
                  <label className="block text-xs font-bold text-gray-800 mb-2">
                    Logotipo da Empresa ou Profissional (Opcional)
                  </label>
                  <div className="flex items-center gap-3">
                    {data.logo && (
                      <div className="relative w-12 h-12 rounded-lg border border-gray-200 overflow-hidden bg-white flex-shrink-0">
                        <img
                          src={data.logo}
                          alt="Logo"
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setData((prev) => ({ ...prev, logo: "" }))}
                          aria-label="Remover logotipo"
                          className="absolute top-0 right-0 bg-red-600 text-white w-4 h-4 flex items-center justify-center text-[10px] rounded-bl-md cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}
                    <label className="flex-1 cursor-pointer">
                      <div className="w-full px-3 py-2.5 border border-dashed border-gray-300 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 transition-all flex items-center justify-center gap-2 text-xs font-semibold text-gray-700 bg-white">
                        <Upload className="w-4 h-4 text-emerald-700" />
                        <span>{data.logo ? "Trocar imagem do logo" : "Enviar logotipo (PNG, JPG ou WebP)"}</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setData((prev) => ({
                                ...prev,
                                logo: reader.result as string,
                              }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Linha 1: Número, Valor e Forma de Pagamento */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-3">
                  <label htmlFor="numero-single" className="block text-sm font-bold text-gray-900 mb-1">
                    Nº Recibo
                  </label>
                  <input
                    id="numero-single"
                    type="text"
                    name="numero"
                    value={data.numero}
                    onChange={handleChange}
                    placeholder="001"
                    className="w-full px-3 py-3 text-base font-bold tabular-nums border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor="valor-single" className="block text-sm font-bold text-gray-900 mb-1">
                    Valor (R$) <span className="text-red-500">*</span>
                  </label>
                  <CurrencyInput
                    id="valor-single"
                    name="valor"
                    placeholder="R$ 0,00"
                    decimalsLimit={2}
                    decimalSeparator=","
                    groupSeparator="."
                    prefix="R$ "
                    className={cn(
                      "w-full px-3.5 py-3 text-lg font-bold tabular-nums text-emerald-950 border rounded-xl focus:ring-2 outline-none transition-all bg-emerald-50/40",
                      errors.valor ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                    onValueChange={(val) => {
                      setData((prev) => ({ ...prev, valor: val || "" }));
                      if (errors.valor) setErrors((prev) => ({ ...prev, valor: undefined }));
                    }}
                    value={data.valor}
                  />
                  {data.valor && data.valor !== "0,00" && (
                    <p className="text-xs text-emerald-800 font-medium mt-1 truncate">
                      Extenso: {getValorExtenso(data.valor)}
                    </p>
                  )}
                  {errors.valor && <p className="text-red-500 text-xs mt-1">{errors.valor}</p>}
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="formaPagamento-single" className="block text-sm font-bold text-gray-900 mb-1">
                    Pagamento
                  </label>
                  <select
                    id="formaPagamento-single"
                    name="formaPagamento"
                    value={data.formaPagamento}
                    onChange={(e) => {
                      handleChange(e);
                      setData((prev) => ({ ...prev, pagamentoDetalhes: "" }));
                    }}
                    className="w-full px-3 py-3 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
                  >
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="PIX">PIX</option>
                    <option value="Transferência">Transferência / TED</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              {/* Bloco Pix se selecionado ou modelo PIX */}
              {(data.formaPagamento === "PIX" || docType === "pix") && (
                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between gap-2 text-emerald-900 font-bold text-xs">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-emerald-700" />
                      <span>Cobrança via QR Code Pix no Recibo (Opcional)</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        name="chavePix"
                        value={data.chavePix}
                        onChange={(e) => {
                          const val = e.target.value;
                          setData((prev) => ({ ...prev, chavePix: val, pagamentoDetalhes: val }));
                        }}
                        placeholder="Chave Pix (CPF, celular, e-mail...)"
                        aria-label="Chave Pix do Recebedor"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        name="pixTransacaoId"
                        value={data.pixTransacaoId || ""}
                        onChange={handleChange}
                        placeholder="ID da Transação / EndToEnd (opcional)"
                        aria-label="ID da Transação PIX"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={data.incluirQrCodePix !== false}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, incluirQrCodePix: e.target.checked }))
                      }
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300 cursor-pointer"
                    />
                    <span>Exibir QR Code PIX oficial do Banco Central no recibo</span>
                  </label>
                </div>
              )}

              {/* Detalhes para Transferência / Cartão / Cheque */}
              {(data.formaPagamento.includes("Transferência") ||
                data.formaPagamento.includes("Cartão") ||
                data.formaPagamento === "Cheque") && (
                <div>
                  <label htmlFor="pagamentoDetalhes-single" className="block text-xs font-bold text-gray-800 mb-1">
                    {data.formaPagamento.includes("Transferência")
                      ? "Banco, Agência e Conta (Opcional)"
                      : data.formaPagamento.includes("Cartão")
                        ? "Bandeira e/ou 4 últimos dígitos (Opcional)"
                        : "Número do Cheque / Banco (Opcional)"}
                  </label>
                  <input
                    id="pagamentoDetalhes-single"
                    type="text"
                    name="pagamentoDetalhes"
                    value={data.pagamentoDetalhes || ""}
                    onChange={handleChange}
                    placeholder={
                      data.formaPagamento.includes("Transferência")
                        ? "Ex: Banco Itaú, Ag 1234, Cc 12345-6"
                        : data.formaPagamento.includes("Cartão")
                          ? "Ex: Visa final 1234"
                          : "Ex: Cheque nº 000001 Banco Bradesco"
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  />
                </div>
              )}

              {/* Linha Pagador */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pagadorNome-single" className="block text-sm font-bold text-gray-900 mb-1">
                    {getPagadorLabel()} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="pagadorNome-single"
                    type="text"
                    name="pagadorNome"
                    value={data.pagadorNome}
                    onChange={handleChange}
                    placeholder="Nome completo ou Razão Social"
                    className={cn(
                      "w-full px-4 py-2.5 text-base border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.pagadorNome ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                  />
                  {errors.pagadorNome && <p className="text-red-500 text-xs mt-1">{errors.pagadorNome}</p>}
                </div>

                <div>
                  <label htmlFor="pagadorDocumento-single" className="block text-sm font-bold text-gray-900 mb-1 flex items-center justify-between">
                    <span>CPF ou CNPJ</span>
                    {cnpjLookupLoading.pagador && (
                      <span className="text-[11px] font-medium text-emerald-700 inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> Buscando CNPJ...
                      </span>
                    )}
                  </label>
                  <input
                    id="pagadorDocumento-single"
                    type="text"
                    value={data.pagadorDocumento}
                    onChange={(e) => handleDocumentChange("pagadorDocumento", e.target.value)}
                    placeholder="CPF ou CNPJ (auto-preenche empresa)"
                    maxLength={18}
                    className={cn(
                      "w-full px-4 py-2.5 text-base tabular-nums border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.pagadorDocumento ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                  />
                  {errors.pagadorDocumento && <p className="text-red-500 text-xs mt-1">{errors.pagadorDocumento}</p>}
                </div>
              </div>

              {/* Linha Recebedor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="recebedorNome-single" className="block text-sm font-bold text-gray-900 mb-1">
                    {getRecebedorLabel()} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="recebedorNome-single"
                    type="text"
                    name="recebedorNome"
                    value={data.recebedorNome}
                    onChange={handleChange}
                    placeholder="Seu nome completo ou empresa"
                    className={cn(
                      "w-full px-4 py-2.5 text-base border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.recebedorNome ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                  />
                  {errors.recebedorNome && <p className="text-red-500 text-xs mt-1">{errors.recebedorNome}</p>}
                </div>

                <div>
                  <label htmlFor="recebedorDocumento-single" className="block text-sm font-bold text-gray-900 mb-1 flex items-center justify-between">
                    <span>CPF ou CNPJ</span>
                    {cnpjLookupLoading.recebedor && (
                      <span className="text-[11px] font-medium text-emerald-700 inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> Buscando CNPJ...
                      </span>
                    )}
                  </label>
                  <input
                    id="recebedorDocumento-single"
                    type="text"
                    value={data.recebedorDocumento}
                    onChange={(e) => handleDocumentChange("recebedorDocumento", e.target.value)}
                    placeholder="CPF ou CNPJ (auto-preenche empresa)"
                    maxLength={18}
                    className={cn(
                      "w-full px-4 py-2.5 text-base tabular-nums border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.recebedorDocumento ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                  />
                  {errors.recebedorDocumento && <p className="text-red-500 text-xs mt-1">{errors.recebedorDocumento}</p>}
                </div>
              </div>

              {/* Campos Específicos por Modelo em Single Page Mode */}
              {docType === "aluguel" ? (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                      Dados do Imóvel e Competência
                    </h3>
                    {cepLookupLoading && (
                      <span className="text-xs text-emerald-700 inline-flex items-center gap-1 font-medium">
                        <Loader2 className="w-3 h-3 animate-spin" /> Buscando CEP...
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="aluguelMesRef-single" className="block text-xs font-bold text-gray-700 mb-1">
                        Mês Referência
                      </label>
                      <select
                        id="aluguelMesRef-single"
                        name="aluguelMesRef"
                        value={data.aluguelMesRef}
                        onChange={handleChange}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      >
                        {[
                          "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
                          "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
                        ].map((mes) => (
                          <option key={mes} value={mes}>{mes}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="aluguelAnoRef-single" className="block text-xs font-bold text-gray-700 mb-1">
                        Ano
                      </label>
                      <input
                        id="aluguelAnoRef-single"
                        name="aluguelAnoRef"
                        value={data.aluguelAnoRef}
                        onChange={handleChange}
                        maxLength={4}
                        className="w-full px-3 py-2 text-sm tabular-nums border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label htmlFor="aluguelTipo-single" className="block text-xs font-bold text-gray-700 mb-1">
                        Tipo do Imóvel
                      </label>
                      <input
                        id="aluguelTipo-single"
                        name="aluguelTipo"
                        value={data.aluguelTipo}
                        onChange={handleChange}
                        placeholder="Casa, Apto, Sala..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <label htmlFor="aluguelCep-single" className="block text-xs font-bold text-gray-700 mb-1">
                        CEP (auto-preenche)
                      </label>
                      <input
                        id="aluguelCep-single"
                        name="aluguelCep"
                        value={data.aluguelCep}
                        onChange={(e) => {
                          handleChange(e);
                          const clean = e.target.value.replace(/\D/g, "");
                          if (clean.length === 8) lookupCepData(clean, "aluguel");
                        }}
                        placeholder="00000-000"
                        maxLength={9}
                        className="w-full px-3 py-2 text-sm tabular-nums border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <label htmlFor="aluguelEndereco-single" className="block text-xs font-bold text-gray-700 mb-1">
                        Logradouro / Rua
                      </label>
                      <input
                        id="aluguelEndereco-single"
                        name="aluguelEndereco"
                        value={data.aluguelEndereco}
                        onChange={handleChange}
                        placeholder="Rua, Avenida..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="aluguelNumero-single" className="block text-xs font-bold text-gray-700 mb-1">
                        Nº
                      </label>
                      <input
                        id="aluguelNumero-single"
                        name="aluguelNumero"
                        value={data.aluguelNumero}
                        onChange={handleChange}
                        placeholder="123"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <input
                        name="aluguelBairro"
                        value={data.aluguelBairro}
                        onChange={handleChange}
                        placeholder="Bairro"
                        aria-label="Bairro do imóvel"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        name="aluguelCidade"
                        value={data.aluguelCidade}
                        onChange={handleChange}
                        placeholder="Cidade do imóvel"
                        aria-label="Cidade do imóvel"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        name="aluguelUf"
                        value={data.aluguelUf}
                        onChange={handleChange}
                        placeholder="UF"
                        maxLength={2}
                        aria-label="UF do imóvel"
                        className="w-full px-3 py-2 text-sm uppercase border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        name="aluguelComplemento"
                        value={data.aluguelComplemento}
                        onChange={handleChange}
                        placeholder="Apto/Sala"
                        aria-label="Complemento do imóvel"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <input
                      name="observacao"
                      value={data.observacao}
                      onChange={handleChange}
                      placeholder="Observações (ex: inclui condomínio R$ 300,00 e IPTU R$ 80,00)"
                      aria-label="Observações do aluguel"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              ) : (
                <>
                  {docType === "cuidador" && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                        Detalhes do Atendimento (Cuidador)
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          name="cuidadorPaciente"
                          value={data.cuidadorPaciente}
                          onChange={handleChange}
                          placeholder="Nome do Paciente / Idoso"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white sm:col-span-2"
                        />
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 mb-1">Data Inicial</label>
                          <input
                            type="date"
                            name="cuidadorDataInicio"
                            value={data.cuidadorDataInicio}
                            onChange={handleChange}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 mb-1">Data Final</label>
                          <input
                            type="date"
                            name="cuidadorDataFim"
                            value={data.cuidadorDataFim}
                            onChange={handleChange}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                          />
                        </div>
                        <input
                          name="cuidadorPlantoes"
                          value={data.cuidadorPlantoes}
                          onChange={handleChange}
                          placeholder="Qtd. plantões/diárias (ex: 5 plantões)"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                        />
                        <input
                          name="cuidadorTransporte"
                          value={data.cuidadorTransporte}
                          onChange={handleChange}
                          placeholder="Auxílio transporte (opcional)"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {docType === "pintor" && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                        Detalhes do Serviço de Pintura
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          name="pinturaEndereco"
                          value={data.pinturaEndereco}
                          onChange={handleChange}
                          placeholder="Endereço do imóvel pintado"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white sm:col-span-2"
                        />
                        <input
                          name="pinturaAmbientes"
                          value={data.pinturaAmbientes}
                          onChange={handleChange}
                          placeholder="Ambientes (Ex: Sala, Quarto, Fachada)"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                        />
                        <input
                          name="pinturaTipo"
                          value={data.pinturaTipo}
                          onChange={handleChange}
                          placeholder="Tipo (Ex: Acrílica, Textura, Massa)"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Referente a */}
                  <div>
                    <label htmlFor="referenteA-single" className="block text-sm font-bold text-gray-900 mb-1">
                      Referente a quê? (Descrição do Pagamento) <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="referenteA-single"
                      name="referenteA"
                      value={data.referenteA}
                      onChange={handleChange}
                      onFocus={(e) => {
                        if (
                          e.target.value === defaultReferenteA ||
                          e.target.value.includes("[descreva o motivo do pagamento]")
                        ) {
                          setData((prev) => ({ ...prev, referenteA: "" }));
                        }
                      }}
                      rows={2}
                      placeholder={defaultReferenteA || "Ex: Pagamento referente a serviços prestados"}
                      className={cn(
                        "w-full px-4 py-2.5 text-base border rounded-xl focus:ring-2 outline-none transition-all resize-none",
                        errors.referenteA ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                      )}
                    />
                    {errors.referenteA && <p className="text-red-500 text-xs mt-1">{errors.referenteA}</p>}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[
                        "Prestação de serviços",
                        "Venda de item usado",
                        "Diária de mão de obra",
                        "Sinal de negócio",
                        "Acerto de contas",
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setData((prev) => ({ ...prev, referenteA: `Pagamento referente a ${preset.toLowerCase()}` }))}
                          className="text-xs px-2.5 py-1 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-800 text-gray-700 rounded-lg transition-colors cursor-pointer border border-gray-200"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Cidade e Data */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cidade-single" className="block text-sm font-bold text-gray-900 mb-1">
                    Cidade de Emissão <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="cidade-single"
                    type="text"
                    name="cidade"
                    value={data.cidade}
                    onChange={handleChange}
                    placeholder="Sua Cidade"
                    className={cn(
                      "w-full px-4 py-2.5 text-base border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.cidade ? "border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500"
                    )}
                  />
                  {errors.cidade && <p className="text-red-500 text-xs mt-1">{errors.cidade}</p>}
                </div>

                <div>
                  <label htmlFor="data-single" className="block text-sm font-bold text-gray-900 mb-1">
                    Data do Pagamento <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="data-single"
                    type="date"
                    name="data"
                    value={data.data}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Opções extras */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold text-gray-800 select-none">
                  <input
                    type="checkbox"
                    checked={duasVias}
                    onChange={(e) => setDuasVias(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300 cursor-pointer"
                  />
                  <span>Imprimir em 2 vias na folha A4</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsSignatureModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  {data.assinaturaUrl ? "Assinatura inserida ✓" : "Assinar com o dedo ou mouse"}
                </button>
              </div>

              {actionStatus && (
                <div
                  role="status"
                  className={cn(
                    "p-3 rounded-xl text-xs sm:text-sm font-medium border",
                    actionStatus.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : actionStatus.type === "error"
                        ? "bg-red-50 border-red-200 text-red-900"
                        : "bg-blue-50 border-blue-200 text-blue-900"
                  )}
                >
                  {actionStatus.message}
                </div>
              )}

              {/* Botões de Ação Imediata */}
              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    if (validateSinglePage()) {
                      handlePrint();
                    }
                  }}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-extrabold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-lg cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-6 h-6 shrink-0" />
                  <span>Imprimir / Salvar PDF</span>
                </button>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (validateSinglePage()) {
                        handleDownloadPDF();
                      }
                    }}
                    disabled={isGeneratingPDF}
                    className="w-full bg-teal-700 hover:bg-teal-800 text-white font-bold py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm text-xs sm:text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{isGeneratingPDF ? "Gerando..." : "Baixar PDF"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadDocx}
                    disabled={isGeneratingDocx}
                    className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm text-xs sm:text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    title="Baixe preenchido ou em branco para editar no Word"
                  >
                    <FileDown className="w-4 h-4 shrink-0" />
                    <span>{isGeneratingDocx ? "Gerando..." : "Word (.docx)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (validateSinglePage()) {
                        handleDownloadImage();
                      }
                    }}
                    disabled={isGeneratingImage}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm text-xs sm:text-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <ImageIcon className="w-4 h-4 shrink-0" />
                    <span>{isGeneratingImage ? "Gerando..." : "Imagem PNG"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (validateSinglePage()) {
                        handleWhatsApp();
                      }
                    }}
                    className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white font-bold py-3 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
              <FileText className="text-emerald-700" />
              Preenchimento Inteligente
            </h2>
            <p className="text-gray-500 text-sm">
              Passo {currentStep + 1} de {steps.length}:{" "}
              {steps[currentStep].title}
            </p>

            {/* Progress Bar */}
            <div className="w-full bg-gray-100 h-2 rounded-full mt-4 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${((currentStep + 1) / steps.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="min-h-[280px]">
            {steps[currentStep].id === "valor" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                {docType === "promissoria" ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="quantidadeParcelas"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Quantas?
                        </label>
                        <input
                          id="quantidadeParcelas"
                          type="number"
                          min="1"
                          max="120"
                          name="quantidadeParcelas"
                          value={data.quantidadeParcelas}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label
                          htmlFor="valor-promissoria"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Valor <span className="text-red-500">*</span>
                        </label>
                        <CurrencyInput
                          id="valor-promissoria"
                          name="valor"
                          placeholder="0,00"
                          decimalsLimit={2}
                          decimalSeparator=","
                          groupSeparator="."
                          prefix="R$ "
                          className={cn(
                            "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                            errors.valor
                              ? "border-red-500 focus:ring-red-500"
                              : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                          )}
                          onValueChange={(value) => {
                            setData((prev) => ({
                              ...prev,
                              valor: value || "",
                            }));
                            if (errors.valor)
                              setErrors((prev) => ({
                                ...prev,
                                valor: undefined,
                              }));
                          }}
                          value={data.valor}
                        />
                        {errors.valor && (
                          <p className="text-red-500 text-sm mt-2">
                            {errors.valor}
                          </p>
                        )}
                      </div>
                      <div className="md:col-span-4">
                        <label
                          htmlFor="vencimento"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Vencimento <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="vencimento"
                          type="date"
                          name="vencimento"
                          value={data.vencimento}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        />
                      </div>
                      <div className="md:col-span-2 pb-2">
                        <div className="flex flex-col gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="periodicidade"
                              value="mensal"
                              checked={data.periodicidade === "mensal"}
                              onChange={handleChange}
                              className="text-emerald-700 focus:ring-emerald-500 w-4 h-4"
                            />
                            <span className="text-sm font-medium">mensal</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="periodicidade"
                              value="anual"
                              checked={data.periodicidade === "anual"}
                              onChange={handleChange}
                              className="text-emerald-700 focus:ring-emerald-500 w-4 h-4"
                            />
                            <span className="text-sm font-medium">anual</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="numero"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Número do Recibo
                        </label>
                        <input
                          id="numero"
                          type="text"
                          name="numero"
                          value={data.numero}
                          onChange={handleChange}
                          placeholder="001"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="formaPagamento"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Como foi feito o pagamento?
                        </label>
                        <select
                          id="formaPagamento"
                          name="formaPagamento"
                          value={data.formaPagamento}
                          onChange={(e) => {
                            handleChange(e);
                            setData((prev) => ({
                              ...prev,
                              pagamentoDetalhes: "",
                            })); // clear on change
                          }}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
                        >
                          <option value="Dinheiro">Dinheiro</option>
                          <option value="PIX">PIX</option>
                          <option value="Transferência">
                            Transferência / Depósito
                          </option>
                          <option value="Cartão de Crédito">
                            Cartão de Crédito
                          </option>
                          <option value="Cartão de Débito">
                            Cartão de Débito
                          </option>
                          <option value="Cheque">Cheque</option>
                        </select>
                      </div>
                    </div>

                    {data.formaPagamento === "PIX" && (
                      <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-4 animate-in fade-in duration-200">
                        <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                          <QrCode className="w-5 h-5 text-emerald-700" />
                          <span>Configurações do Pagamento PIX</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="chavePix"
                              className="block text-xs font-bold text-gray-800 mb-1"
                            >
                              Chave PIX do Recebedor (para o QR Code)
                            </label>
                            <input
                              id="chavePix"
                              type="text"
                              name="chavePix"
                              value={data.chavePix}
                              onChange={(e) => {
                                const val = e.target.value;
                                setData((prev) => ({
                                  ...prev,
                                  chavePix: val,
                                  pagamentoDetalhes: val,
                                }));
                              }}
                              placeholder="CPF, CNPJ, Celular, E-mail ou Aleatória"
                              className="w-full px-4 py-3 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white font-mono"
                            />
                            <span className="text-[11px] text-gray-500 mt-1 block">
                              Ex: 123.456.789-00, contato@email.com ou (11) 99999-9999
                            </span>
                          </div>

                          <div>
                            <label
                              htmlFor="pixTransacaoId"
                              className="block text-xs font-bold text-gray-800 mb-1"
                            >
                              ID da Transação / Comprovante (Opcional)
                            </label>
                            <input
                              id="pixTransacaoId"
                              type="text"
                              name="pixTransacaoId"
                              value={data.pixTransacaoId || ""}
                              onChange={handleChange}
                              placeholder="Ex: E1234567820261003..."
                              className="w-full px-4 py-3 text-base border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white font-mono"
                            />
                            <span className="text-[11px] text-gray-500 mt-1 block">
                              Código EndToEnd ou autenticação gerada pelo banco
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 pt-1">
                          <input
                            type="checkbox"
                            id="incluirQrCodePix"
                            name="incluirQrCodePix"
                            checked={data.incluirQrCodePix !== false}
                            onChange={(e) =>
                              setData((prev) => ({
                                ...prev,
                                incluirQrCodePix: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300 cursor-pointer"
                          />
                          <label
                            htmlFor="incluirQrCodePix"
                            className="text-xs font-semibold text-gray-800 cursor-pointer select-none"
                          >
                            Exibir QR Code PIX oficial (BR Code do Banco Central) no documento impresso
                          </label>
                        </div>
                      </div>
                    )}

                    {(data.formaPagamento.includes("Transferência") ||
                      data.formaPagamento.includes("Cartão") ||
                      data.formaPagamento === "Cheque") && (
                      <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                        <label
                          htmlFor="pagamentoDetalhes"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          {data.formaPagamento.includes("Transferência") &&
                            "Banco, Agência e Conta (Opcional)"}
                          {data.formaPagamento.includes("Cartão") &&
                            "Bandeira e/ou 4 últimos dígitos (Opcional)"}
                          {data.formaPagamento === "Cheque" &&
                            "Número do Cheque / Banco (Opcional)"}
                        </label>
                        <input
                          id="pagamentoDetalhes"
                          type="text"
                          name="pagamentoDetalhes"
                          value={data.pagamentoDetalhes}
                          onChange={handleChange}
                          placeholder={
                            data.formaPagamento.includes("Transferência")
                              ? "Ex: Banco Itaú, Ag 1234, Cc 12345-6"
                              : data.formaPagamento.includes("Cartão")
                                ? "Ex: Visa final 1234"
                                : "Ex: Cheque nº 000001 Banco Bradesco"
                          }
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                        />
                      </div>
                    )}

                    {docType === "aluguel" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div>
                          <label
                            htmlFor="aluguelMesRef"
                            className="block text-sm font-semibold text-gray-900 mb-2"
                          >
                            Mês de ref.:
                          </label>
                          <select
                            id="aluguelMesRef"
                            name="aluguelMesRef"
                            value={data.aluguelMesRef}
                            onChange={handleChange}
                            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
                          >
                            {[
                              "Janeiro",
                              "Fevereiro",
                              "Março",
                              "Abril",
                              "Maio",
                              "Junho",
                              "Julho",
                              "Agosto",
                              "Setembro",
                              "Outubro",
                              "Novembro",
                              "Dezembro",
                            ].map((mes) => (
                              <option key={mes} value={mes}>
                                {mes}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="aluguelAnoRef"
                            className="block text-sm font-semibold text-gray-900 mb-2"
                          >
                            Ano:
                          </label>
                          <input
                            id="aluguelAnoRef"
                            type="text"
                            name="aluguelAnoRef"
                            value={data.aluguelAnoRef}
                            onChange={handleChange}
                            maxLength={4}
                            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="valor"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Qual o valor do recibo?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <CurrencyInput
                        id="valor"
                        name="valor"
                        placeholder="0,00"
                        decimalsLimit={2}
                        decimalSeparator=","
                        groupSeparator="."
                        prefix="R$ "
                        className={cn(
                          "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                          errors.valor
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                        )}
                        onValueChange={(value) => {
                          setData((prev) => ({ ...prev, valor: value || "" }));
                          if (errors.valor)
                            setErrors((prev) => ({
                              ...prev,
                              valor: undefined,
                            }));
                        }}
                        value={data.valor}
                        autoFocus
                      />
                      {errors.valor && (
                        <p className="text-red-500 text-sm mt-2">
                          {errors.valor}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {(steps[currentStep].id === "pagador" ||
              steps[currentStep].id === "devedor") && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                <div>
                  <label
                    htmlFor="pagadorNome"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    {getPagadorLabel()}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="pagadorNome"
                    type="text"
                    name="pagadorNome"
                    value={data.pagadorNome}
                    onChange={handleChange}
                    placeholder="Nome completo ou Razão Social"
                    className={cn(
                      "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.pagadorNome
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                    )}
                    autoFocus
                  />
                  {errors.pagadorNome && (
                    <p className="text-red-500 text-sm mt-2">
                      {errors.pagadorNome}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="pagadorDocumento"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    {docType === "promissoria"
                      ? "CPF ou CNPJ do Emitente"
                      : docType === "orcamento" ||
                          docType === "os" ||
                          docType === "termo"
                        ? "CPF ou CNPJ do Cliente"
                        : docType === "aluguel"
                          ? "CPF ou CNPJ (Opcional)"
                          : "CPF ou CNPJ do Pagador"}
                  </label>
                  <input
                    id="pagadorDocumento"
                    type="text"
                    value={data.pagadorDocumento}
                    onChange={(e) =>
                      handleDocumentChange("pagadorDocumento", e.target.value)
                    }
                    placeholder="000.000.000-00"
                    maxLength={18}
                    className={cn(
                      "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.pagadorDocumento
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                    )}
                  />
                  {errors.pagadorDocumento && (
                    <p className="text-red-500 text-sm mt-2">
                      {errors.pagadorDocumento}
                    </p>
                  )}
                </div>

                {docType === "promissoria" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div>
                      <label
                        htmlFor="devedorCep"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        CEP
                      </label>
                      <input
                        id="devedorCep"
                        name="devedorCep"
                        value={data.devedorCep}
                        onChange={handleChange}
                        placeholder="00000-000"
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="devedorEndereco"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Endereço
                      </label>
                      <input
                        id="devedorEndereco"
                        name="devedorEndereco"
                        value={data.devedorEndereco}
                        onChange={handleChange}
                        placeholder="Rua, Avenida..."
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="devedorNumero"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Número
                      </label>
                      <input
                        id="devedorNumero"
                        name="devedorNumero"
                        value={data.devedorNumero}
                        onChange={handleChange}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="devedorBairro"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Bairro
                      </label>
                      <input
                        id="devedorBairro"
                        name="devedorBairro"
                        value={data.devedorBairro}
                        onChange={handleChange}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="devedorComplemento"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Complemento
                      </label>
                      <input
                        id="devedorComplemento"
                        name="devedorComplemento"
                        value={data.devedorComplemento}
                        onChange={handleChange}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="devedorCidade"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Cidade
                        </label>
                        <input
                          id="devedorCidade"
                          name="devedorCidade"
                          value={data.devedorCidade}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="devedorUf"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          UF
                        </label>
                        <input
                          id="devedorUf"
                          name="devedorUf"
                          value={data.devedorUf}
                          onChange={handleChange}
                          maxLength={2}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 uppercase"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(steps[currentStep].id === "recebedor" ||
              steps[currentStep].id === "credor") && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                {hasAutoFilledIssuer && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3.5 flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Dados preenchidos automaticamente</strong> do seu último recibo!
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem("receiptIssuerData");
                        setHasAutoFilledIssuer(false);
                        setData((prev) => ({
                          ...prev,
                          recebedorNome: "",
                          recebedorDocumento: "",
                          chavePix: "",
                          logo: "",
                        }));
                      }}
                      className="text-emerald-700 hover:text-red-600 underline font-semibold ml-2 shrink-0 cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                )}
                {!isSemLogo && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Logotipo (Opcional)
                    </label>
                    <div className="flex items-center gap-4">
                      {data.logo && (
                        <div className="relative w-16 h-16 rounded-lg border border-gray-200 overflow-hidden bg-white flex-shrink-0">
                          <img
                            src={data.logo}
                            alt="Logo"
                            className="w-full h-full object-contain"
                          />
                          <button
                            onClick={() =>
                              setData((prev) => ({ ...prev, logo: "" }))
                            }
                            className="absolute top-0 right-0 bg-red-500 text-white w-5 h-5 flex items-center justify-center text-xs rounded-bl-lg"
                          >
                            ×
                          </button>
                        </div>
                      )}
                      <label className="flex-1 cursor-pointer">
                        <div className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 transition-all flex items-center justify-center gap-2 text-gray-600">
                          <Upload className="w-5 h-5" />
                          <span>
                            {data.logo ? "Trocar Logo" : "Fazer upload do Logo"}
                          </span>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setData((prev) => ({
                                  ...prev,
                                  logo: reader.result as string,
                                }));
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}
                <div>
                  <label
                    htmlFor="recebedorNome"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    {getRecebedorLabel()}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="recebedorNome"
                    type="text"
                    name="recebedorNome"
                    value={data.recebedorNome}
                    onChange={handleChange}
                    placeholder="Nome completo ou Razão Social"
                    className={cn(
                      "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.recebedorNome
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                    )}
                    autoFocus
                  />
                  {errors.recebedorNome && (
                    <p className="text-red-500 text-sm mt-2">
                      {errors.recebedorNome}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="recebedorDocumento"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      {docType === "promissoria"
                        ? "CPF ou CNPJ do Credor"
                        : docType === "orcamento" ||
                            docType === "os" ||
                            docType === "termo"
                          ? "CNPJ ou CPF do Profissional"
                          : docType === "aluguel"
                            ? "CPF ou CNPJ (Opcional)"
                            : "CPF ou CNPJ do Recebedor"}
                    </label>
                    <input
                      id="recebedorDocumento"
                      type="text"
                      value={data.recebedorDocumento}
                      onChange={(e) =>
                        handleDocumentChange(
                          "recebedorDocumento",
                          e.target.value,
                        )
                      }
                      placeholder="000.000.000-00"
                      maxLength={18}
                      className={cn(
                        "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                        errors.recebedorDocumento
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                      )}
                    />
                    {errors.recebedorDocumento && (
                      <p className="text-red-500 text-sm mt-2">
                        {errors.recebedorDocumento}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="chavePix"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      Chave PIX (Opcional)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <QrCode className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        id="chavePix"
                        type="text"
                        name="chavePix"
                        value={data.chavePix}
                        onChange={handleChange}
                        placeholder="CPF, E-mail, Celular..."
                        className="w-full pl-10 px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {steps[currentStep].id === "avalista" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                <h3 className="font-bold text-gray-900 border-b pb-2 mb-4 uppercase text-sm">
                  Dados do Avalista
                </h3>
                <div>
                  <label
                    htmlFor="avalistaNome"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    Nome <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="avalistaNome"
                    type="text"
                    name="avalistaNome"
                    value={data.avalistaNome}
                    onChange={handleChange}
                    placeholder="Nome do avalista"
                    autoFocus
                    className={cn(
                      "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                      errors.avalistaNome
                        ? "border-red-500 focus:ring-red-500"
                        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                    )}
                  />
                  {errors.avalistaNome && (
                    <p className="text-red-500 text-sm mt-2">
                      {errors.avalistaNome}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="avalistaDocumento"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      CPF ou CNPJ
                    </label>
                    <input
                      id="avalistaDocumento"
                      type="text"
                      value={data.avalistaDocumento}
                      onChange={(e) =>
                        handleDocumentChange(
                          "avalistaDocumento",
                          e.target.value,
                        )
                      }
                      placeholder="000.000.000-00"
                      maxLength={18}
                      className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="avalistaTelefone"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      Telefone (opcional)
                    </label>
                    <input
                      id="avalistaTelefone"
                      type="text"
                      name="avalistaTelefone"
                      value={data.avalistaTelefone}
                      onChange={handleChange}
                      placeholder="(00) 00000-0000"
                      className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            )}

            {steps[currentStep].id === "detalhes" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                {docType === "aluguel" ? (
                  <>
                    <h3 className="font-bold text-gray-900 border-b pb-2 mb-4 uppercase text-sm">
                      Endereço do Imóvel Locado
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="aluguelCep"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          CEP
                        </label>
                        <input
                          id="aluguelCep"
                          name="aluguelCep"
                          value={data.aluguelCep}
                          onChange={handleChange}
                          placeholder="00000-000"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelEndereco"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Endereço
                        </label>
                        <input
                          id="aluguelEndereco"
                          name="aluguelEndereco"
                          value={data.aluguelEndereco}
                          onChange={handleChange}
                          placeholder="Rua, Avenida..."
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelNumero"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Número
                        </label>
                        <input
                          id="aluguelNumero"
                          name="aluguelNumero"
                          value={data.aluguelNumero}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelBairro"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Bairro
                        </label>
                        <input
                          id="aluguelBairro"
                          name="aluguelBairro"
                          value={data.aluguelBairro}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelComplemento"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Complemento
                        </label>
                        <input
                          id="aluguelComplemento"
                          name="aluguelComplemento"
                          value={data.aluguelComplemento}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelCidade"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Cidade do Imóvel
                        </label>
                        <input
                          id="aluguelCidade"
                          name="aluguelCidade"
                          value={data.aluguelCidade}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelUf"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          UF
                        </label>
                        <input
                          id="aluguelUf"
                          name="aluguelUf"
                          value={data.aluguelUf}
                          onChange={handleChange}
                          maxLength={2}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 uppercase"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="aluguelTipo"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Tipo Imóvel
                        </label>
                        <input
                          id="aluguelTipo"
                          name="aluguelTipo"
                          value={data.aluguelTipo}
                          onChange={handleChange}
                          placeholder="Ex: Apartamento, Casa, Sala..."
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="observacao"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Observação (Opcional)
                      </label>
                      <textarea
                        id="observacao"
                        name="observacao"
                        value={data.observacao}
                        onChange={handleChange}
                        rows={2}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 resize-none"
                      />
                    </div>
                  </>
                ) : docType === "cuidador" ? (
                  <>
                    <h3 className="font-bold text-gray-900 border-b pb-2 mb-4 uppercase text-sm">
                      Detalhes do Serviço Prestado
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="cuidadorPaciente"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Nome do Paciente / Idoso
                        </label>
                        <input
                          id="cuidadorPaciente"
                          name="cuidadorPaciente"
                          value={data.cuidadorPaciente}
                          onChange={handleChange}
                          placeholder="Nome de quem recebeu os cuidados"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cuidadorDataInicio"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Data Inicial
                        </label>
                        <input
                          id="cuidadorDataInicio"
                          type="date"
                          name="cuidadorDataInicio"
                          value={data.cuidadorDataInicio}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cuidadorDataFim"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Data Final
                        </label>
                        <input
                          id="cuidadorDataFim"
                          type="date"
                          name="cuidadorDataFim"
                          value={data.cuidadorDataFim}
                          onChange={handleChange}
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cuidadorPlantoes"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Quantidade de Plantões/Diárias
                        </label>
                        <input
                          id="cuidadorPlantoes"
                          name="cuidadorPlantoes"
                          value={data.cuidadorPlantoes}
                          onChange={handleChange}
                          placeholder="Ex: 5 plantões"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cuidadorTransporte"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Valor de Transporte (Se houver)
                        </label>
                        <input
                          id="cuidadorTransporte"
                          name="cuidadorTransporte"
                          value={data.cuidadorTransporte}
                          onChange={handleChange}
                          placeholder="Ex: R$ 50,00"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="referenteA"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Descrição Final (Pode editar se desejar)
                      </label>
                      <textarea
                        id="referenteA"
                        name="referenteA"
                        value={data.referenteA}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 resize-none"
                      />
                    </div>
                  </>
                ) : docType === "pintor" ? (
                  <>
                    <h3 className="font-bold text-gray-900 border-b pb-2 mb-4 uppercase text-sm">
                      Detalhes da Pintura
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="pinturaEndereco"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Endereço do Imóvel Pintado
                        </label>
                        <input
                          id="pinturaEndereco"
                          name="pinturaEndereco"
                          value={data.pinturaEndereco}
                          onChange={handleChange}
                          placeholder="Rua, Número, Bairro - Cidade/UF"
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pinturaAmbientes"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Ambientes (Ex: Sala, Quarto)
                        </label>
                        <input
                          id="pinturaAmbientes"
                          name="pinturaAmbientes"
                          value={data.pinturaAmbientes}
                          onChange={handleChange}
                          placeholder="Sala, Cozinha, Quarto..."
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pinturaTipo"
                          className="block text-sm font-semibold text-gray-900 mb-2"
                        >
                          Tipo (Ex: Acrílica, Textura)
                        </label>
                        <input
                          id="pinturaTipo"
                          name="pinturaTipo"
                          value={data.pinturaTipo}
                          onChange={handleChange}
                          placeholder="Acrílica, Epóxi, Textura..."
                          className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="referenteA"
                        className="block text-sm font-semibold text-gray-900 mb-2"
                      >
                        Descrição Final (Pode editar se desejar)
                      </label>
                      <textarea
                        id="referenteA"
                        name="referenteA"
                        value={data.referenteA}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 resize-none"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label
                      htmlFor="referenteA"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      {docType === "promissoria"
                        ? "Termos e acordos do pagamento"
                        : docType === "orcamento" || docType === "os"
                          ? "Descrição dos serviços orçados/executados"
                          : "Referente a quê (Serviços/Produtos)?"}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="referenteA"
                      name="referenteA"
                      value={data.referenteA}
                      onChange={handleChange}
                      onFocus={(e) => {
                        if (e.target.value === defaultReferenteA) {
                          setData((prev) => ({ ...prev, referenteA: "" }));
                        } else if (
                          e.target.value.includes(
                            "[descreva o motivo do pagamento]",
                          )
                        ) {
                          setData((prev) => ({ ...prev, referenteA: "" }));
                        }
                      }}
                      rows={3}
                      placeholder={defaultReferenteA || "Ex: Pagamento de aluguel referente ao mês de Março"}
                      className={cn(
                        "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all resize-none",
                        errors.referenteA
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                      )}
                      autoFocus
                    />
                    {errors.referenteA && (
                      <p className="text-red-500 text-sm mt-2">
                        {errors.referenteA}
                      </p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="cidade"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      {docType === "promissoria"
                        ? "Cidade/Estado (Praça)"
                        : "Cidade de Emissão"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="cidade"
                      type="text"
                      name="cidade"
                      value={data.cidade}
                      onChange={handleChange}
                      placeholder={
                        docType === "promissoria"
                          ? "Ex: Anitápolis/SC"
                          : "Sua Cidade"
                      }
                      className={cn(
                        "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                        errors.cidade
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                      )}
                    />
                    {errors.cidade && (
                      <p className="text-red-500 text-sm mt-2">
                        {errors.cidade}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="data"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      {docType === "promissoria"
                        ? "Data de Emissão"
                        : docType === "orcamento"
                          ? "Data de Validade (Ou Emissão)"
                          : "Data de Emissão"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="data"
                      type="date"
                      name="data"
                      value={data.data}
                      onChange={handleChange}
                      className={cn(
                        "w-full px-4 py-3 text-lg border rounded-xl focus:ring-2 outline-none transition-all",
                        errors.data
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500",
                      )}
                    />
                    {errors.data && (
                      <p className="text-red-500 text-sm mt-2">{errors.data}</p>
                    )}
                  </div>
                </div>
                {docType === "promissoria" && (
                  <div>
                    <label
                      htmlFor="observacao"
                      className="block text-sm font-semibold text-gray-900 mb-2"
                    >
                      Observação (Opcional)
                    </label>
                    <textarea
                      id="observacao"
                      name="observacao"
                      value={data.observacao}
                      onChange={handleChange}
                      rows={2}
                      className="w-full px-4 py-3 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 resize-none"
                    />
                  </div>
                )}
              </div>
            )}

            {steps[currentStep].id === "concluido" && (
              <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 text-center py-8">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-10 h-10 text-emerald-700" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  Recibo Pronto!
                </h3>
                <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                  Seu recibo foi gerado com sucesso. Revise a prévia ao lado e
                  escolha como deseja compartilhar.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6 bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="duasVias"
                      checked={duasVias}
                      onChange={(e) => setDuasVias(e.target.checked)}
                      className="w-5 h-5 text-emerald-700 rounded border-gray-300 focus:ring-emerald-500"
                    />
                    <label
                      htmlFor="duasVias"
                      className="text-gray-800 text-sm font-semibold cursor-pointer"
                    >
                      Imprimir em 2 vias na folha A4 (economiza papel)
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsSignatureModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    {data.assinaturaUrl ? "Alterar Assinatura na Tela" : "Assinar com o Dedo na Tela"}
                  </button>
                </div>

                {actionStatus && (
                  <div
                    role="status"
                    className={cn(
                      "p-3 rounded-xl text-xs sm:text-sm font-medium border text-left",
                      actionStatus.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                        : actionStatus.type === "error"
                          ? "bg-red-50 border-red-200 text-red-900"
                          : "bg-blue-50 border-blue-200 text-blue-900"
                    )}
                  >
                    {actionStatus.message}
                  </div>
                )}

                <div className="flex flex-col gap-3 max-w-xs mx-auto">
                  <button
                    onClick={() => handlePrint()}
                    className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-lg cursor-pointer"
                  >
                    <Printer className="w-6 h-6" />
                    Imprimir
                  </button>

                  <button
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF}
                    className={`w-full ${isGeneratingPDF ? "bg-teal-400 cursor-not-allowed" : "bg-teal-700 hover:bg-teal-800"} text-white font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-3 transition-all shadow-md text-base cursor-pointer`}
                  >
                    <Download className="w-5 h-5" />
                    {isGeneratingPDF ? "Gerando..." : "Baixar PDF"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadDocx}
                    disabled={isGeneratingDocx}
                    className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-3 transition-all shadow-md text-base cursor-pointer disabled:opacity-50"
                  >
                    <FileDown className="w-5 h-5" />
                    {isGeneratingDocx ? "Gerando..." : "Baixar Word (.docx)"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    disabled={isGeneratingImage}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-3 transition-all shadow-md text-base cursor-pointer disabled:opacity-50"
                  >
                    <ImageIcon className="w-5 h-5" />
                    {isGeneratingImage ? "Gerando..." : "Baixar Imagem PNG"}
                  </button>

                  <button
                    onClick={handleWhatsApp}
                    className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-3 transition-all shadow-md text-base cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Enviar por WhatsApp
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          {currentStep < steps.length - 1 && (
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
              <button
                onClick={prevStep}
                disabled={currentStep === 0}
                className={cn(
                  "flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-colors",
                  currentStep === 0
                    ? "text-gray-300 cursor-not-allowed"
                    : "text-gray-600 hover:bg-gray-100",
                )}
              >
                <ChevronLeft className="w-5 h-5" />
                Voltar
              </button>
              <button
                onClick={nextStep}
                className="flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-8 py-3 rounded-xl font-medium transition-all shadow-sm hover:shadow-md cursor-pointer"
              >
                Próximo
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
          {steps[currentStep].id === "concluido" && (
            <div className="flex justify-center mt-8 pt-6 border-t border-gray-100">
              <button
                onClick={() => setCurrentStep(0)}
                className="text-emerald-700 hover:text-emerald-700 font-medium underline underline-offset-4"
              >
                Editar dados novamente
              </button>
            </div>
          )}
            </>
          )}
        </div>

      </div>

        {/* Preview Section */}
        <div className="sticky top-24">
          <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 mb-4">
            <div className="bg-gray-50 rounded-xl p-4 flex justify-between items-center">
              <h3 className="font-semibold text-gray-700">
                Prévia do Documento
              </h3>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full font-bold tracking-wide uppercase">
                Padrão Jurídico Atualizado
              </span>
            </div>
          </div>

          {/* The Actual Receipt to Print */}
          <div className="bg-gray-100 p-4 rounded-2xl flex justify-center overflow-x-auto border border-gray-200">
            <div
              ref={componentRef}
              className="text-black font-sans print:w-full print:max-w-none"
              style={{
                width: "100%",
                maxWidth: "800px",
                margin: "0 auto",
                WebkitPrintColorAdjust: "exact",
                printColorAdjust: "exact",
                padding: "10px 0",
                backgroundColor: "#ffffff",
              }}
            >
              {docType === "promissoria" ? (
                Array.from({
                  length: Number(data.quantidadeParcelas || 1),
                }).map((_, i) => {
                  const totalParcelas = Number(data.quantidadeParcelas || 1);
                  const isLast = i === totalParcelas - 1;
                  const isLastOnPage = (i + 1) % 3 === 0;

                  return (
                    <div
                      key={i}
                      className={isLastOnPage ? "print:break-after-page" : ""}
                    >
                      {renderPromissoria(i, totalParcelas)}
                      {!isLast && !isLastOnPage && (
                        <div className="w-full border-t-2 border-dashed border-gray-400 my-8 relative print:my-8 hidden print:block">
                          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-gray-400 text-[10px] uppercase tracking-widest font-bold">
                            Tesoura / Corte Aqui
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <>
                  {/* Primeira Via */}
                  <div className="bg-white p-4 md:p-6 relative shadow-xl print:shadow-none border-2 border-black break-inside-avoid">
                    {/* Tarja de Via se duas vias estiver ativo */}
                    {duasVias && (
                      <div className="absolute top-2 right-2 bg-black text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded tracking-widest">
                        1ª VIA - CLIENTE / PAGADOR
                      </div>
                    )}
                    {/* Receipt Header */}
                    <div className="flex justify-between items-start mb-4 border-b-2 border-black pb-3">
                      <div className="flex items-center gap-4 w-1/4">
                        {data.logo && !isSemLogo && (
                          <img
                            src={data.logo}
                            alt="Logo"
                            className="w-16 h-16 object-contain"
                          />
                        )}
                      </div>
                      <div className="w-2/4 text-center">
                        <div className="text-3xl font-bold uppercase tracking-widest text-black">
                          {getDocTitle()}
                        </div>
                        <p className="text-sm font-bold mt-1">
                          Nº {data.numero || "001"}
                        </p>
                      </div>
                      <div className="w-1/4 flex justify-end">
                        <span className="text-xl font-bold tabular-nums text-black bg-gray-100 px-4 py-2 rounded border-2 border-black whitespace-nowrap">
                          VALOR: R$ {formatCurrency(data.valor)}
                        </span>
                      </div>
                    </div>

                    {/* Receipt Body */}
                    <div className="space-y-2 text-[15px] md:text-[16px] leading-snug text-black mt-4">
                      {getDocumentBodyText()}
                    </div>

                    {/* Receipt Footer / Signatures */}
                    <div className="mt-6">
                      <div className="text-right mb-6">
                        <span className="text-[15px] md:text-[16px]">
                          <span className="font-bold uppercase">
                            {data.cidade || "_________________________"}
                          </span>
                          , {data.data ? formatDate(data.data) : "___/___/20__"}
                        </span>
                      </div>

                      <div className="flex flex-col md:flex-row items-center justify-between mt-6 gap-6">
                        <div className="flex-1 flex flex-col items-center justify-center w-full">
                          {data.assinaturaUrl ? (
                            <div className="relative flex flex-col items-center">
                              <img
                                src={data.assinaturaUrl}
                                alt="Assinatura"
                                className="h-14 max-w-[220px] object-contain mb-1 pointer-events-none"
                              />
                              <div className="w-80 border-t-2 border-black mb-2"></div>
                            </div>
                          ) : (
                            <div className="w-80 border-t-2 border-black mb-2"></div>
                          )}
                          <p className="text-[16px] font-bold uppercase">
                            {getSignatureName()}
                          </p>
                          {getSignatureDoc() && (
                            <p className="text-[14px]">
                              CPF/CNPJ: {getSignatureDoc()}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => setIsSignatureModalOpen(true)}
                            className="print:hidden text-[11px] text-emerald-700 hover:text-emerald-800 underline font-medium mt-1 flex items-center gap-1 cursor-pointer"
                          >
                            <PenTool className="w-3 h-3" />
                            {data.assinaturaUrl ? "Trocar assinatura na tela" : "Assinar com o dedo ou mouse"}
                          </button>
                        </div>

                        {data.chavePix && (data.formaPagamento === "PIX" || docType === "pix") && data.incluirQrCodePix !== false && (
                          <div className="flex flex-col items-center p-3 border-2 border-black rounded-xl bg-gray-50">
                            <p className="text-xs font-bold text-black mb-1 uppercase tracking-wide">
                              Pague com PIX
                            </p>
                            <div className="bg-white p-2 rounded-lg shadow-sm mb-1.5 border border-gray-300">
                              <QRCodeCanvas
                                value={generatePixPayload(
                                  data.chavePix,
                                  data.recebedorNome || "Recebedor",
                                  data.cidade || "Cidade",
                                  data.valor,
                                )}
                                size={88}
                                level="M"
                              />
                            </div>
                            <p className="text-[10px] text-black font-mono break-all text-center max-w-[130px] font-semibold leading-tight">
                              Chave: {data.chavePix}
                            </p>
                            <span className="text-[8px] text-gray-600 mt-0.5 text-center">
                              Escaneie no app do seu banco
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Segunda Via (Opcional) */}
                  {duasVias && (
                    <>
                      {/* Divisória Tesoura */}
                      <div className="w-full border-t-2 border-dashed border-gray-400 my-8 relative print:my-10">
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-gray-400 text-[10px] uppercase tracking-widest font-bold">
                          Tesoura / Corte Aqui
                        </div>
                      </div>

                      <div className="bg-white p-4 md:p-6 relative shadow-xl print:shadow-none border-2 border-black break-inside-avoid">
                        <div className="absolute top-2 right-2 bg-black text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded tracking-widest">
                          2ª VIA - EMISSOR / CONTROLE
                        </div>
                        {/* Receipt Header */}
                        <div className="flex justify-between items-start mb-4 border-b-2 border-black pb-3">
                          <div className="flex items-center gap-4 w-1/4">
                            {data.logo && !isSemLogo && (
                              <img
                                src={data.logo}
                                alt="Logo"
                                className="w-16 h-16 object-contain"
                              />
                            )}
                          </div>
                          <div className="w-2/4 text-center">
                            <div className="text-3xl font-bold uppercase tracking-widest text-black">
                              {getDocTitle()}
                            </div>
                            <p className="text-sm font-bold mt-1">
                              Nº {data.numero || "001"}
                            </p>
                          </div>
                          <div className="w-1/4 flex justify-end">
                            <span className="text-xl font-bold tabular-nums text-black bg-gray-100 px-4 py-2 rounded border-2 border-black whitespace-nowrap">
                              VALOR: R$ {formatCurrency(data.valor)}
                            </span>
                          </div>
                        </div>

                        {/* Receipt Body */}
                        <div className="space-y-2 text-[15px] md:text-[16px] leading-snug text-black mt-4">
                          {getDocumentBodyText()}
                        </div>

                        {/* Receipt Footer / Signatures */}
                        <div className="mt-6">
                          <div className="text-right mb-6">
                            <span className="text-[15px] md:text-[16px]">
                              <span className="font-bold uppercase">
                                {data.cidade || "_________________________"}
                              </span>
                              ,{" "}
                              {data.data
                                ? formatDate(data.data)
                                : "___/___/20__"}
                            </span>
                          </div>

                          <div className="flex flex-col md:flex-row items-center justify-between mt-6 gap-6">
                            <div className="flex-1 flex flex-col items-center justify-center w-full">
                              {data.assinaturaUrl ? (
                                <div className="relative flex flex-col items-center">
                                  <img
                                    src={data.assinaturaUrl}
                                    alt="Assinatura"
                                    className="h-14 max-w-[220px] object-contain mb-1 pointer-events-none"
                                  />
                                  <div className="w-80 border-t-2 border-black mb-2"></div>
                                </div>
                              ) : (
                                <div className="w-80 border-t-2 border-black mb-2"></div>
                              )}
                              <p className="text-[16px] font-bold uppercase">
                                {getSignatureName()}
                              </p>
                              {getSignatureDoc() && (
                                <p className="text-[14px]">
                                  CPF/CNPJ: {getSignatureDoc()}
                                </p>
                              )}
                            </div>

                            {data.chavePix && (data.formaPagamento === "PIX" || docType === "pix") && data.incluirQrCodePix !== false && (
                              <div className="flex flex-col items-center p-3 border-2 border-black rounded-xl bg-gray-50">
                                <p className="text-xs font-bold text-black mb-1 uppercase tracking-wide">
                                  Pague com PIX
                                </p>
                                <div className="bg-white p-2 rounded-lg shadow-sm mb-1.5 border border-gray-300">
                                  <QRCodeCanvas
                                    value={generatePixPayload(
                                      data.chavePix,
                                      data.recebedorNome || "Recebedor",
                                      data.cidade || "Cidade",
                                      data.valor,
                                    )}
                                    size={88}
                                    level="M"
                                  />
                                </div>
                                <p className="text-[10px] text-black font-mono break-all text-center max-w-[130px] font-semibold leading-tight">
                                  Chave: {data.chavePix}
                                </p>
                                <span className="text-[8px] text-gray-600 mt-0.5 text-center">
                                  Escaneie no app do seu banco
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Espaço de Publicidade com Alta Visibilidade / Active View (Oculto na Impressão/PDF) */}
          <div className="mt-4 print:hidden">
            <AdSense slot="9970959984" format="auto" />
          </div>
        </div>
      </div>

      {/* Signature Modal */}
      <SignatureModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        signerName={data.recebedorNome || "Recebedor"}
        initialSignature={data.assinaturaUrl}
        onSave={(dataUrl) => {
          setData((prev) => ({ ...prev, assinaturaUrl: dataUrl }));
        }}
      />
    </>
  );
}
