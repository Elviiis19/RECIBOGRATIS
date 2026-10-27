import React from 'react';
import { Briefcase, CreditCard, Landmark, Calculator, ShieldCheck, FileSpreadsheet } from 'lucide-react';
import { AdSense } from './AdSense';

export const FinancialTipsB2B: React.FC = () => {
  return (
    <section className="my-16 bg-gradient-to-b from-white to-slate-50 border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm print:hidden">
      <div className="max-w-4xl mx-auto">
        {/* Cabeçalho Editorial com Gatilhos de Alto CPC */}
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full mb-3 uppercase tracking-wider">
            <Briefcase className="w-3.5 h-3.5" /> Gestão Financeira Empresarial & MEI
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Como Profissionalizar o Fluxo de Caixa e a Cobrança do Seu Negócio
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-2xl mx-auto leading-relaxed">
            Emitir o recibo de pagamento é o primeiro passo para a conformidade fiscal. Veja como autônomos, microempreendedores (MEI) e prestadores de serviços organizam suas finanças comerciais:
          </p>
        </div>

        {/* Grid de Dicas Práticas B2B */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-200 transition-all">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Landmark className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Conta PJ Sem Tarifas</h3>
            <p className="text-slate-600 text-xs leading-relaxed">
              Nunca misture suas contas pessoais com as da sua empresa ou atividade profissional. Utilize contas digitais PJ gratuitas com Pix ilimitado e emissão de boletos para manter a conciliação bancária clara.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-200 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Maquininhas e Taxas</h3>
            <p className="text-slate-600 text-xs leading-relaxed">
              Compare sempre as taxas de intermediação no débito e crédito parcelado. Para valores maiores, opte pelo Pix com QR Code dinâmico no recibo, evitando custos de antecipação de recebíveis.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-200 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Livro Caixa & DASN</h3>
            <p className="text-slate-600 text-xs leading-relaxed">
              Arquive todas as 2ª vias dos recibos emitidos e comprovantes de despesas por no mínimo 5 anos. Isso assegura o lastro contábil para a Declaração Anual do MEI (DASN-SIMPEI) e Imposto de Renda.
            </p>
          </div>
        </div>

        {/* Bloco AdSense Contextual de Alto Leilão */}
        <div className="my-8">
          <AdSense 
            slot="9970959984" 
            format="auto" 
            label="Anúncios Relacionados — Soluções para Pequenas Empresas"
          />
        </div>

        {/* Faixa Inferior de Conformidade */}
        <div className="bg-emerald-50/70 border border-emerald-200/60 rounded-2xl p-4 sm:p-5 flex items-center gap-3 sm:gap-4 text-emerald-950 text-xs sm:text-sm">
          <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <strong>Segurança Tributária:</strong> O recibo simples tem pleno valor probatório de quitação conforme os artigos 319 e 320 do Código Civil. Caso sua atividade exija Nota Fiscal Eletrônica (NF-e/NFS-e), o recibo funciona como termo provisório de quitação financeira até a escrituração fiscal definitiva.
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinancialTipsB2B;
