import React, { useState, useEffect } from "react";
import { Lead, VisitStatus, NotificationItem } from "../types";
import { 
  Bell, BellOff, Check, Mail, Info, AlertTriangle, 
  Trash2, RefreshCw, Send, ShieldCheck, MailCheck, CalendarCheck
} from "lucide-react";

interface NotificationCenterProps {
  leads: Lead[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  notifications: NotificationItem[];
}

export default function NotificationCenter({ 
  leads, notifications, onMarkRead, onMarkAllRead 
}: NotificationCenterProps) {
  const [activeTab, setActiveTab] = useState<"system" | "email">("system");
  const [selectedEmail, setSelectedEmail] = useState<NotificationItem | null>(null);

  // Filter systems alerts
  const unreadCount = notifications.filter(n => !n.read).length;

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "today":
        return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      case "1_day":
        return <Info className="w-4 h-4 text-amber-400" />;
      case "3_days":
        return <CalendarCheck className="w-4 h-4 text-indigo-400" />;
      case "7_days":
      default:
        return <Info className="w-4 h-4 text-emerald-400" />;
    }
  };

  const getAlertTitle = (n: NotificationItem) => {
    switch (n.type) {
      case "today":
        return "Visita HOJE!";
      case "1_day":
        return "Visita Amanhã - 1 dia restante";
      case "3_days":
        return "Atenção: Visita em 3 dias";
      case "7_days":
      default:
        return "Visita em 7 dias";
    }
  };

  const getAlertText = (n: NotificationItem) => {
    const formattedDate = new Date(n.visitDate + "T00:00:00").toLocaleDateString("pt-BR");
    switch (n.type) {
      case "today":
        return `O cliente ${n.leadName} tem visita agendada para hoje (${formattedDate}) na concessionária ${n.storeName}. Organize o showroom!`;
      case "1_day":
        return `Amanhã é a visita do lead ${n.leadName} na loja ${n.storeName} (${formattedDate}). Certifique-se do envio da mensagem de confirmação.`;
      case "3_days":
        return `Em 3 dias se aproxima a visita do cliente ${n.leadName} na loja ${n.storeName} (${formattedDate}).`;
      case "7_days":
      default:
        return `Aviso prévio: Visita agendada em uma semana para o cliente ${n.leadName} na ${n.storeName} (${formattedDate}).`;
    }
  };

  // Select first email notification for preview by default if tab switched
  useEffect(() => {
    if (notifications.length > 0 && !selectedEmail) {
      setSelectedEmail(notifications[0]);
    }
  }, [notifications, selectedEmail]);

  return (
    <div id="notification-hub" className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
      
      {/* LEFT COLUMNS: Alert Center Navigation and System notifications */}
      <div className="lg:col-span-1 space-y-4">
        
        {/* Navigation / Hub Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl">
          <h3 className="text-sm font-sans font-bold text-slate-200 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-blue-400" /> Canais de Notificações
          </h3>
          <p className="text-[11px] font-mono text-slate-400">
            Filtros integrados de e-mail e push que se adequam à proximidade das visitas.
          </p>
          <div className="flex flex-col gap-1.5 pt-2 text-xs font-mono">
            <button 
              onClick={() => setActiveTab("system")}
              className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition cursor-pointer ${
                activeTab === "system" ? "bg-blue-600/15 text-blue-400 border border-blue-500/20 font-semibold" : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5" /> Alertas no App
              </span>
              {unreadCount > 0 && (
                <span className="bg-blue-500 text-white font-sans text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>

            <button 
              onClick={() => setActiveTab("email")}
              className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition cursor-pointer ${
                activeTab === "email" ? "bg-blue-600/15 text-blue-400 border border-blue-500/20 font-semibold" : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" /> Emails Gerados (Simulados)
              </span>
              <span className="bg-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                {notifications.length} envios
              </span>
            </button>
          </div>
        </div>

        {/* Indicators */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-xs font-mono space-y-3 shadow-xl">
          <p className="text-slate-300 font-bold mb-1">Status de Envio Manual</p>
          <div className="space-y-2 text-[11px] text-slate-400">
            <p className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>7 dias: Alerta Prévio</span>
            </p>
            <p className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span>3 dias: Alerta Intermediário</span>
            </p>
            <p className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>1 dia: Mensagem Confirmada</span>
            </p>
            <p className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>No Dia: Alerta Crítico Showroom</span>
            </p>
          </div>
        </div>

      </div>

      {/* CENTRAL / RIGHT COLUMN: Active workspace area */}
      <div className="lg:col-span-2 space-y-4">
        
        {activeTab === "system" ? (
          /* SYSTEM NOTIFICATIONS LIST */
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center text-xs bg-slate-900/50">
              <span className="font-mono text-slate-300 font-bold">Mensagens do Sistema ({unreadCount} não lidas)</span>
              {unreadCount > 0 && (
                <button 
                  onClick={onMarkAllRead}
                  className="text-blue-400 hover:text-blue-300 font-mono text-[11px] flex items-center gap-1 cursor-pointer font-bold"
                >
                  <Check className="w-3.5 h-3.5" /> Marcar todos como lidos
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-24 text-center text-slate-500 text-xs font-mono">
                  <BellOff className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                  Nenhum alerta crítico para visitas agendadas no momento.
                </div>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n.id} 
                    className={`p-4 transition ${!n.read ? "bg-blue-500/5 border-l-2 border-blue-500" : "bg-transparent"} flex items-start justify-between gap-3 text-xs`}
                  >
                    <div className="flex gap-3 items-start">
                      <div className="mt-0.5 p-1.5 bg-slate-950 rounded-md border border-slate-800">
                        {getAlertIcon(n.type)}
                      </div>
                      <div className="space-y-1">
                        <p className="font-sans font-bold text-white flex items-center gap-2">
                          {getAlertTitle(n)}
                          {!n.read && (
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
                          )}
                        </p>
                        <p className="font-sans text-slate-300 text-[11px] leading-relaxed">
                          {getAlertText(n)}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono mt-2">
                          Gerada em: {new Date(n.sentAt).toLocaleTimeString("pt-BR")}
                        </p>
                      </div>
                    </div>

                    {!n.read && (
                      <button 
                        onClick={() => onMarkRead(n.id)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-[10px] font-mono text-slate-300 border border-slate-700 rounded cursor-pointer shrink-0 transition"
                        title="Marcar como lida"
                      >
                        Marcar lida
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* EMAIL SIMULATION INBOX & PREVIEW grid */
          <div className="grid grid-cols-1 md:grid-cols-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden min-h-[460px] text-xs font-mono shadow-xl">
            {/* Inbox column */}
            <div className="border-r border-slate-800 divide-y divide-slate-800 flex flex-col max-h-[500px] overflow-y-auto">
              <div className="p-3 bg-slate-950/40 text-slate-300 font-bold border-b border-slate-800 font-sans tracking-tight">
                Saída de Emails (Simulação CRM)
              </div>
              {notifications.length === 0 ? (
                <p className="py-12 text-center text-slate-600">Sem correspondências</p>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n.id}
                    onClick={() => setSelectedEmail(n)}
                    className={`p-3 text-left transition cursor-pointer ${
                      selectedEmail?.id === n.id ? "bg-slate-800/80 border-l-2 border-blue-400 font-semibold" : "hover:bg-slate-850/50"
                    }`}
                  >
                    <p className="font-semibold text-slate-200 truncate">{n.storeName}</p>
                    <p className="text-blue-400 font-semibold text-[10px] mt-0.5 truncate">{getAlertTitle(n)}: {n.leadName}</p>
                    <p className="text-[10px] text-slate-500 text-right mt-1.5">
                      {new Date(n.sentAt).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Preview Column */}
            <div className="p-5 flex flex-col justify-between bg-slate-950/30 max-h-[500px] overflow-y-auto">
              {selectedEmail ? (
                <div className="space-y-4">
                  <div className="border-b border-slate-800 pb-3 space-y-1 text-slate-400">
                    <p><strong>De:</strong> crm-concessionaria@leadsmanagement.com</p>
                    <p><strong>Para:</strong> equipe-vendas@concessionaria.com.br</p>
                    <p><strong>Assunto:</strong> <span className="text-amber-400">[{getAlertTitle(selectedEmail)}] Alerta de Visita - {selectedEmail.leadName}</span></p>
                  </div>

                  <div className="space-y-4 font-sans text-slate-200">
                    <p className="text-sm font-bold text-blue-400">Olá Equipe de Vendas {selectedEmail.storeName},</p>
                    
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Informamos que o cliente <strong>{selectedEmail.leadName}</strong> (Nº Evento: <strong>{selectedEmail.eventNo}</strong>) possui uma visita de demonstração agendada com o seguinte status.
                    </p>

                    <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-xs space-y-1.5 font-mono">
                      <p className="text-slate-500 uppercase text-[9px] font-bold tracking-wider">Checklist Operacional:</p>
                      <p className="text-white"><strong>Cliente:</strong> {selectedEmail.leadName}</p>
                      <p className="text-white"><strong>Data Visita:</strong> {new Date(selectedEmail.visitDate + "T00:00:00").toLocaleDateString("pt-BR")}</p>
                      <p className="text-white"><strong>Flag de Notificação:</strong> {selectedEmail.type.toUpperCase()}</p>
                      <p className="flex items-center gap-1 text-white">
                        <strong>Requisito de Retorno:</strong> 
                        <span className="text-emerald-400 flex items-center gap-0.5 text-[10px]"><ShieldCheck className="w-3.5 h-3.5" /> Enviar SMS de lembrete</span>
                      </p>
                    </div>

                    <p className="text-xs text-slate-400 italic">
                      Este é um fluxo eletrônico automatizado integrado com a Planilha de Leads do Google Sheets. Favor não responder diretamente a este email.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-slate-500 text-[10px]">
                    <span className="flex items-center gap-1 text-emerald-400/90 font-bold">
                      <MailCheck className="w-4 h-4" /> Despachado com sucesso
                    </span>
                    <span>ID: {selectedEmail.id.slice(0, 10)}</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-600 font-mono">
                  Selecione um email ao lado para abrir.
                </div>
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
