import React, { useState } from "react";
import { Lead, VisitStatus } from "../types";
import { colIndexToLabel } from "../lib/utils";
import { 
  FileSpreadsheet, HelpCircle, AlertCircle, RefreshCw, 
  Settings, Link, Check, ExternalLink, Globe, LayoutGrid,
  Key, Eye, EyeOff, Info
} from "lucide-react";

interface SpreadsheetViewProps {
  leads: Lead[];
  selectedMonth: string;
  allMonths: string[];
  stores: string[];
  onCellUpdate: (sheetName: string, rowIndex: number, colIndex: number, newValue: string) => Promise<any>;
  spreadsheetUrl: string;
  onConnectSpreadsheet: (url: string) => Promise<any>;
  isLoading: boolean;
  statusMessage: string;
  isConnectingRealSheet: boolean;
  googleAccessToken: string;
  googleUser?: any;
  onSignInGoogle?: () => Promise<any>;
  onUpdateAccessToken: (token: string) => void;
  autoRefreshInterval: number;
  onUpdateAutoRefreshInterval: (interval: number) => void;
  lastSyncTime: string;
  isBackgroundSyncing: boolean;
  onForceSync: () => Promise<any>;
}

export default function SpreadsheetView({
  leads, selectedMonth, allMonths, stores, onCellUpdate,
  spreadsheetUrl, onConnectSpreadsheet, isLoading, statusMessage, isConnectingRealSheet,
  googleAccessToken, googleUser, onSignInGoogle, onUpdateAccessToken,
  autoRefreshInterval, onUpdateAutoRefreshInterval, lastSyncTime, isBackgroundSyncing, onForceSync
}: SpreadsheetViewProps) {
  const [activeTab, setActiveTab] = useState(selectedMonth);
  const [urlInput, setUrlInput] = useState(spreadsheetUrl);
  const [isSyncing, setIsSyncing] = useState(false);
  const [localStatusMsg, setLocalStatusMsg] = useState("");
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [showTokenValue, setShowTokenValue] = useState(false);

  // Group leads for the active sheet tab
  const activeLeads = leads.filter(l => l.sheetName === activeTab);

  // Determine maximum rowIndex in the active leads to know how many rows to render
  let maxRowIndex = 1;
  const leadsByCoordinate: { [key: string]: Lead } = {};

  activeLeads.forEach(lead => {
    if (lead.rowIndex > maxRowIndex) maxRowIndex = lead.rowIndex;
    // Map with grid coordinates
    leadsByCoordinate[`${lead.rowIndex}_${lead.colIndex}`] = lead;
  });

  const handleCellBlur = async (rowIndex: number, colIndex: number, originalValue: string, newValue: string) => {
    if (originalValue === newValue) return;
    setIsSyncing(true);
    setLocalStatusMsg(`Sincronizando célula em tempo real...`);
    try {
      await onCellUpdate(activeTab, rowIndex, colIndex, newValue);
      setLocalStatusMsg(`Planilha e CRM atualizados com sucesso.`);
    } catch (err: any) {
      setLocalStatusMsg(`Erro ao sincronizar: ${err.message}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setLocalStatusMsg(""), 4000);
    }
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setLocalStatusMsg("Estabelecendo conexão autenticada...");
    try {
      await onConnectSpreadsheet(urlInput);
      setLocalStatusMsg("Autenticado e conectado com sucesso!");
    } catch (err: any) {
      setLocalStatusMsg("Erro de conexão com Google API: " + err.message);
    } finally {
      setTimeout(() => setLocalStatusMsg(""), 5000);
    }
  };

  // Convert alphabetical column coordinate to letter
  const renderColumnLabel = (colIdx: number) => {
    return colIndexToLabel(colIdx);
  };

  // Build grid columns count
  const columnsCount = stores.length * 4;

  const renderGridRows = () => {
    const rows = [];
    
    // Row 1: Lojas Name Spanners
    const firstRowCells = [];
    for (let sIdx = 0; sIdx < stores.length; sIdx++) {
      firstRowCells.push(
        <td key={`store-${sIdx}`} colSpan={4} className="border border-slate-800 bg-slate-950/80 py-2.5 px-3 text-center text-xs text-white font-sans font-bold">
          {stores[sIdx]}
        </td>
      );
    }
    rows.push(<tr key="store-row" className="divide-x divide-slate-800">{firstRowCells}</tr>);

    // Row 2: Columns Fields Headers labels (Nome, Evento, Data, Status)
    const secondRowCells = [];
    for (let sIdx = 0; sIdx < stores.length; sIdx++) {
      secondRowCells.push(
        <td key={`sub-${sIdx}-name`} className="border border-slate-800 bg-slate-900 text-slate-300 py-1.5 px-3 font-semibold text-center text-[10px] uppercase tracking-wider font-mono">Nome</td>,
        <td key={`sub-${sIdx}-event`} className="border border-slate-800 bg-slate-900 text-slate-300 py-1.5 px-3 font-semibold text-center text-[10px] uppercase tracking-wider font-mono">Nº Evento</td>,
        <td key={`sub-${sIdx}-date`} className="border border-slate-800 bg-slate-900 text-slate-300 py-1.5 px-3 font-semibold text-center text-[10px] uppercase tracking-wider font-mono">Data</td>,
        <td key={`sub-${sIdx}-status`} className="border border-slate-800 bg-slate-900 text-slate-300 py-1.5 px-3 font-semibold text-center text-[10px] uppercase tracking-wider font-mono">Visita Agendada</td>
      );
    }
    rows.push(<tr key="header-row" className="divide-x divide-slate-800">{secondRowCells}</tr>);

    // Rows 3+: Client Leads values
    const dataRowIndexStart = 2; // row count in mockData (first index = 2, representing spreadsheet row 3)
    const maxRenderRows = Math.max(9, maxRowIndex + 2);

    for (let rIdx = dataRowIndexStart; rIdx <= maxRenderRows; rIdx++) {
      const rowCells = [];
      const rowNumLabel = rIdx + 1; // row 1 in spreadseheet corresponds to index 0

      for (let sIdx = 0; sIdx < stores.length; sIdx++) {
        const blockColStart = sIdx * 4;
        const lead = leadsByCoordinate[`${rIdx}_${blockColStart}`];

        if (lead) {
          rowCells.push(
            // NAME CELL (Editable text + hyperlink indicator on hover)
            <td key={`v-${rIdx}-${blockColStart}`} className="border border-slate-800 p-0 font-sans min-w-[130px]">
              <div className="flex items-center w-full px-2">
                <input 
                  defaultValue={lead.name}
                  onBlur={(e) => handleCellBlur(rIdx, blockColStart, lead.name, e.target.value)}
                  type="text"
                  className="w-full bg-transparent text-slate-100 text-xs py-1.5 px-1 outline-none text-left"
                />
                {lead.link && <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" title="Contém hyperlink" />}
              </div>
            </td>,
            // EVENT CELL
            <td key={`v-${rIdx}-${blockColStart + 1}`} className="border border-slate-800 p-0 font-mono min-w-[70px]">
              <input 
                defaultValue={lead.eventNo}
                onBlur={(e) => handleCellBlur(rIdx, blockColStart + 1, lead.eventNo, e.target.value)}
                type="text"
                className="w-full bg-transparent text-slate-100 text-xs py-1.5 px-1 outline-none text-center"
              />
            </td>,
            // DATE CELL
            <td key={`v-${rIdx}-${blockColStart + 2}`} className="border border-slate-800 p-0 font-mono min-w-[95px]">
              <input 
                defaultValue={lead.date}
                type="date"
                onBlur={(e) => handleCellBlur(rIdx, blockColStart + 2, lead.date, e.target.value)}
                className="w-full bg-transparent text-slate-100 text-[11px] py-1 px-1 outline-none text-center"
              />
            </td>,
            // STATUS CELL
            <td key={`v-${rIdx}-${blockColStart + 3}`} className="border border-slate-800 p-0 min-w-[90px]">
              <select
                defaultValue={lead.status}
                onChange={(e) => handleCellBlur(rIdx, blockColStart + 3, lead.status, e.target.value)}
                className={`w-full bg-slate-900 text-xs py-1 px-1.5 max-h-[28px] focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans font-bold text-center border-0 cursor-pointer ${
                  lead.status === VisitStatus.AGENDADA 
                    ? "text-emerald-400 font-semibold" 
                    : lead.status === VisitStatus.REALIZADA 
                      ? "text-sky-400 font-semibold"
                      : "text-rose-400"
                }`}
              >
                <option value={VisitStatus.PENDENTE} className="bg-slate-900 text-slate-300">Pendente</option>
                <option value={VisitStatus.AGENDADA} className="bg-slate-900 text-emerald-400">Agendada</option>
                <option value={VisitStatus.REALIZADA} className="bg-slate-900 text-sky-400">Realizada</option>
              </select>
            </td>
          );
        } else {
          // Empty paddings
          rowCells.push(
            <td key={`v-empty-${rIdx}-${blockColStart}`} className="border border-slate-800 bg-slate-950/20 min-w-[130px] p-0 h-6">
              <input 
                type="text"
                placeholder="..."
                onBlur={(e) => handleCellBlur(rIdx, blockColStart, "", e.target.value)}
                className="w-full bg-transparent text-slate-500 text-xs py-1.5 px-2 outline-none"
              />
            </td>,
            <td key={`v-empty-${rIdx}-${blockColStart + 1}`} className="border border-slate-800 bg-slate-950/20 min-w-[70px] p-0 text-center text-slate-500">-</td>,
            <td key={`v-empty-${rIdx}-${blockColStart + 2}`} className="border border-slate-800 bg-slate-950/20 min-w-[95px] p-0 text-center text-slate-500">-</td>,
            <td key={`v-empty-${rIdx}-${blockColStart + 3}`} className="border border-slate-800 bg-slate-950/20 min-w-[90px] p-0 text-center text-slate-500">-</td>
          );
        }
      }

      rows.push(
        <tr key={`r-data-${rIdx}`} className="divide-x divide-slate-800/50 hover:bg-slate-800/40 transition-colors">
          {rowCells}
        </tr>
      );
    }

    return rows;
  };

  return (
    <div id="spreadsheet-tab-workspace" className="space-y-6">
      
      {/* Dynamic Sync Banner / Instructions */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 shadow-xl animate-in fade-in duration-300">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-sans font-bold text-slate-200 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Sincronizador de Planilhas Google Sheets API
            </h3>
            <p className="text-xs text-slate-400 font-sans">
              Assegure o consentimento do escopo do Google Drive e Sheets para habilitar a escrita bidirecional em tempo real.
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${isConnectingRealSheet ? "bg-emerald-500 shadow shadow-emerald-500 animate-pulse" : "bg-amber-400 animate-pulse"}`} />
            <span className="text-[10px] font-mono uppercase font-bold text-slate-400">
              {isConnectingRealSheet ? "Google Sheets Ativo" : "CRM Conectado Local (Simulador Ativo)"}
            </span>
          </div>
        </div>

        {/* Integration form */}
        <form onSubmit={handleConnectSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-3 relative">
            <Link className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Cole a URL ou ID do Google Sheets (ex: https://docs.google.com/spreadsheets/d/...)"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="w-full text-xs font-mono bg-slate-950 border border-slate-800 focus:border-slate-600 focus:ring-1 focus:ring-slate-700 text-slate-100 pl-9 pr-3 py-2.5 rounded-lg outline-none placeholder:text-slate-600 transition-all"
            />
          </div>
          <button 
            type="submit" 
            disabled={isLoading || isSyncing}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/10 transition-colors disabled:opacity-50"
          >
            {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            Conectar Planilha
          </button>
        </form>

        {/* Operational Status Display */}
        {(localStatusMsg || statusMessage) && (
          <div className="bg-slate-950/80 border border-slate-800 px-4 py-2.5 rounded-lg flex items-center gap-2 text-[11px] font-mono text-blue-400 animate-in fade-in">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
            <span>{localStatusMsg || statusMessage}</span>
          </div>
        )}

        {/* CONTROLES DE SINCRONIZAÇÃO AUTOMÁTICA EM TEMPO REAL */}
        {isConnectingRealSheet && (
          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 space-y-4 animate-in fade-in">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold block">
                  ● Sincronização Inteligente Ativa
                </span>
                <p className="text-xs text-slate-300">
                  Qualquer mudança direta na planilha do Google será lida e sincronizada automaticamente no app!
                </p>
              </div>
              <button
                type="button"
                onClick={onForceSync}
                disabled={isBackgroundSyncing || isLoading}
                className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer select-none disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBackgroundSyncing ? "animate-spin text-emerald-400" : ""}`} />
                Sincronizar Agora
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-slate-400 font-mono text-[11px]">SINCRONIZAÇÃO DADOS:</span>
                <select
                  value={autoRefreshInterval}
                  onChange={(e) => onUpdateAutoRefreshInterval(Number(e.target.value))}
                  className="bg-slate-900 border border-slate-700 text-slate-200 py-1.5 px-3 rounded-lg outline-none font-mono text-xs cursor-pointer focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/20"
                >
                  <option value={10}>A cada 10 Segundos (Frequente)</option>
                  <option value={15}>A cada 15 Segundos</option>
                  <option value={30}>A cada 30 Segundos</option>
                  <option value={60}>A cada 1 Minuto</option>
                  <option value={300}>A cada 5 Minutos</option>
                  <option value={0}>Manual apenas</option>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] font-mono text-slate-400 sm:text-right">
                <div className="flex items-center gap-1 sm:justify-end">
                  ÚLTIMO SYNC: <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{lastSyncTime || "Iniciado"}</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  (Atualiza ao focar/alternar abas)
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Google API Credentials Panel */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-400 animate-pulse" />
            <h4 className="text-sm font-sans font-bold text-slate-200">
              Credenciais Google API (Conexão Segura)
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setShowTokenInput(!showTokenInput)}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition flex items-center gap-1 bg-slate-950 border border-slate-800 py-1.5 px-3 rounded-lg"
          >
            <Settings className="w-3.5 h-3.5" />
            {showTokenInput ? "Ocultar Guia" : "Configurar Access Token"}
          </button>
        </div>

        {(showTokenInput || !googleAccessToken) && (
          <div className="space-y-4 pt-3 border-t border-slate-800/60 animate-in fade-in duration-200">
            <div className="bg-slate-950/70 border border-slate-800/80 p-4 rounded-xl text-xs space-y-2 text-slate-400 leading-relaxed font-sans">
              <p className="font-bold text-slate-200 flex items-center gap-1.5 text-xs text-blue-400">
                <Info className="w-4 h-4 shrink-0" /> Como obter o Google Access Token rapidamente:
              </p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300 pl-1">
                <li>Abra o <a href="https://developers.google.com/oauthplayground/" target="_blank" rel="noopener noreferrer" className="text-blue-400 font-semibold hover:underline inline-flex items-center gap-0.5">Google OAuth Playground <ExternalLink className="w-3 h-3" /></a> em nova guia.</li>
                <li>Na lista lateral esquerda de APIs (Step 1), role até <strong>Google Sheets API v4</strong> e clique na seta para expandir.</li>
                <li>Marque o escopo <code className="bg-slate-900 px-1 py-0.5 rounded text-rose-300 font-mono text-[10px]">https://www.googleapis.com/auth/spreadsheets</code>.</li>
                <li>Clique no botão azul <strong>Authorize APIs</strong>, faça login com sua conta Google e permita o acesso.</li>
                <li>Na Step 2 que se abre, clique no botão azul <strong>Exchange authorization code for tokens</strong>.</li>
                <li>Copie o código longo exibido no campo de texto labeled <strong>Access Token</strong> e cole-o no campo abaixo!</li>
              </ol>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                Access Token da API Google Sheets (ya29...)
              </label>
              <div className="relative">
                <input
                  type={showTokenValue ? "text" : "password"}
                  placeholder="Cole o seu Access Token obtido no Playground do Google aqui"
                  value={googleAccessToken}
                  onChange={(e) => onUpdateAccessToken(e.target.value)}
                  className="w-full text-xs font-mono bg-slate-950 border border-slate-800 focus:border-slate-600 focus:ring-1 focus:ring-slate-700 text-slate-100 pl-3 pr-10 py-2.5 rounded-lg outline-none placeholder:text-slate-600 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowTokenValue(!showTokenValue)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  {showTokenValue ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-500 font-mono">
                Seu token é salvo localmente apenas em seu navegador com criptografia de sessão básica. Ele expira em 60 minutos (padrão Google).
              </p>
            </div>
          </div>
        )}

        {googleAccessToken ? (
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-sans">
                Conectado com sucesso com a conta Google. O CRM está pronto para gravação e leitura reais no Google Sheets.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdateAccessToken("")}
              className="text-[10px] uppercase font-mono text-rose-450 text-rose-400 hover:text-rose-300 font-bold cursor-pointer hover:underline border border-rose-500/25 bg-rose-500/5 px-2.5 py-1.5 rounded"
            >
              Remover Conexão
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-blue-600/10 border border-blue-500/20 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-2.5 text-xs text-blue-300/90 leading-relaxed font-sans max-w-xl">
                <AlertCircle className="w-4.5 h-4.5 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong>Modo Sincronização Google Sheets:</strong> Faça login com sua conta do Google para conectar suas planilhas de Leads de forma totalmente automática e bidirecional em tempo real!
                </div>
              </div>
              
              {onSignInGoogle && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={isLoading}
                  className="cursor-pointer shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-900 hover:bg-slate-50 font-semibold text-xs rounded-xl shadow-lg transition duration-200 border border-slate-200"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Conectar via Google
                </button>
              )}
            </div>
            
            <div className="bg-[#1a202c]/55 border border-slate-800/80 p-3.5 rounded-xl text-[11px] text-slate-500 font-sans">
              💡 <strong>Dica:</strong> Se você preferir uma conexão local para testes do simulador sem vincular contas autenticadas da empresa, você pode continuar usando as planilhas normalmente na memória integrada!
            </div>
          </div>
        )}
      </div>

      {/* Spreadsheet grid layout UI */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        
        {/* Sheet Tabs */}
        <div className="bg-slate-950/40 p-2.5 border-b border-slate-800 flex flex-wrap justify-between items-center gap-2">
          <div className="flex bg-slate-950 border border-slate-800 p-0.5 rounded-lg text-xs font-mono">
            {allMonths.map(month => (
              <button
                key={month}
                onClick={() => setActiveTab(month)}
                className={`px-3 py-1.5 rounded-md cursor-pointer transition ${activeTab === month ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
              >
                Aba: {month}
              </button>
            ))}
          </div>
          
          <div className="px-4 py-2 text-[10px] text-slate-400 font-mono hidden sm:inline flex items-center gap-1">
            <LayoutGrid className="w-3.5 h-3.5 text-slate-500" />
            <span>Clique nos inputs de células e edite livremente para sincronizar.</span>
          </div>
        </div>

        {/* Absolute spreadsheet UI grid viewport wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed select-none">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/10 text-[10px] text-center font-mono uppercase text-slate-500">
                {Array.from({ length: columnsCount }).map((_, colIdx) => (
                  <th key={`cl-${colIdx}`} className="py-1 px-3 border border-slate-800 bg-slate-950/25">
                    {renderColumnLabel(colIdx)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {renderGridRows()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
