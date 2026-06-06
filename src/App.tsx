import React, { useState, useEffect } from "react";
import { Lead, VisitStatus, Store, UserRole, UserProfile, NotificationItem } from "./types";
import { initialMockLeads } from "./lib/mockData";
import { RealGoogleSheetsAPI, extractSpreadsheetId, parseGridDataToLeads } from "./lib/sheetsService";
import { getVisitProximityLabel, getBrasiliaDate, formatBrasiliaISODate } from "./lib/utils";
import { signInWithGoogle, logoutGoogle } from "./lib/firebaseAuth";
import {
  saveLeadToFirestore,
  loadLeadsFromFirestore,
  saveUserProfileToFirestore,
  loadUsersFromFirestore,
  saveSystemConfigToFirestore,
  loadSystemConfigFromFirestore
} from "./lib/firestoreService";

// Components
import DashboardView from "./components/DashboardView";
import LojasView from "./components/LojasView";
import DetalhesLojaView from "./components/DetalhesLojaView";
import CalendarioView from "./components/CalendarioView";
import NotificationCenter from "./components/NotificationCenter";
import SettingsConfigView from "./components/SettingsConfigView";

// Icons
import { 
  Building2, Calendar, FileSpreadsheet, Bell, LayoutDashboard, 
  Users, RefreshCw, LogIn, ChevronRight, UserCheck, 
  ShieldAlert, Sparkles, Plus, Check, ExternalLink, Globe, 
  LayoutGrid, Settings, Sun, Moon, LogOut
} from "lucide-react";

export default function App() {
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const cached = localStorage.getItem("crm_dark_mode");
    return cached !== "false"; // defaults to true
  });

  // Current User login session state
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    const cached = localStorage.getItem("crm_current_user_v1");
    if (cached) return JSON.parse(cached);
    return {
      id: "user_1",
      name: "Wedson Davi",
      email: "wedsondavi40@gmail.com",
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80",
      role: UserRole.ADMIN,
      password: "123",
      phone: "(11) 98765-4321"
    };
  });

  // Comprehensive Team Users List state
  const [usersList, setUsersList] = useState<UserProfile[]>(() => {
    const cached = localStorage.getItem("crm_users_list_v1");
    if (cached) return JSON.parse(cached);
    return [
      {
        id: "user_1",
        name: "Wedson Davi",
        email: "wedsondavi40@gmail.com",
        photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80",
        role: UserRole.ADMIN,
        password: "123",
        phone: "(11) 98765-4321"
      },
      {
        id: "user_2",
        name: "Lucas Albuquerque",
        email: "lucas.vendas@autoglow.com.br",
        photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80",
        role: UserRole.USER,
        password: "123",
        phone: "(11) 99341-2550",
        storeName: "AutoGlow"
      },
      {
        id: "user_3",
        name: "Juliana Mendes",
        email: "juliana.mendes@premiummotors.com.br",
        photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&q=80",
        role: UserRole.USER,
        password: "123",
        phone: "(11) 98112-4022",
        storeName: "Premium Motors"
      }
    ];
  });

  // Navigation / Tabs State (Sheets hidden, now represented inside "settings" configuration panel)
  type ActiveTab = "dashboard" | "lojas" | "calendario" | "settings" | "notifications";
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [activeStoreName, setActiveStoreName] = useState<string | null>(null);

  // Month Filtering State (Starting strictly at 06/2026)
  const allMonths = ["06/2026", "07/2026", "08/2026", "09/2026", "10/2026"];
  const [selectedMonth, setSelectedMonth] = useState<string>("06/2026");

  // CRM Leads Master Database State
  const [leads, setLeads] = useState<Lead[]>(() => {
    const cached = localStorage.getItem("crm_leads_data_v1");
    return cached ? JSON.parse(cached) : initialMockLeads;
  });

  // Google Sheets API parameters State
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(
    localStorage.getItem("crm_spreadsheet_url") || ""
  );
  const [googleAccessToken, setGoogleAccessToken] = useState<string>(
    localStorage.getItem("google_access_token") || ""
  );
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [isConnectedToRealSheets, setIsConnectedToRealSheets] = useState(false);
  const [isBackgroundSyncing, setIsBackgroundSyncing] = useState(false);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(() => {
    const cached = localStorage.getItem("crm_auto_refresh_interval");
    return cached ? parseInt(cached, 10) : 15;
  });
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => {
    return localStorage.getItem("crm_last_sync_time") || "";
  });
  
  // App UI Helpers
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [pushToast, setPushToast] = useState<NotificationItem | null>(null);
  const [shownToastIds, setShownToastIds] = useState<string[]>(() => {
    const cached = localStorage.getItem("crm_shown_toast_ids");
    return cached ? JSON.parse(cached) : [];
  });

  // Auto caching leads
  useEffect(() => {
    localStorage.setItem("crm_leads_data_v1", JSON.stringify(leads));
  }, [leads]);

  // Auto caching users
  useEffect(() => {
    localStorage.setItem("crm_users_list_v1", JSON.stringify(usersList));
  }, [usersList]);

  // Unique list of store names loaded dynamically
  const storesList = Array.from(new Set(leads.map(l => l.storeName))) as string[];

  // Compute Store summaries based on active month
  const storeSummaries: Store[] = storesList.map(name => {
    const storeLeads = leads.filter(l => l.storeName === name && l.sheetName === selectedMonth);
    return {
      name,
      leadsCount: storeLeads.length,
      scheduledCount: storeLeads.filter(l => l.status === VisitStatus.AGENDADA).length,
      pendingCount: storeLeads.filter(l => l.status === VisitStatus.PENDENTE).length,
      completedCount: storeLeads.filter(l => l.status === VisitStatus.REALIZADA).length
    };
  });

  /**
   * Calculate notification records dynamically
   */
  useEffect(() => {
    const todayRef = getBrasiliaDate();
    todayRef.setHours(0, 0, 0, 0);
    const activeNotifications: NotificationItem[] = [];

    leads.forEach(lead => {
      if (!lead.date || lead.status === VisitStatus.REALIZADA) return;

      const [y, m, d] = lead.date.split("-").map(Number);
      const visitDate = new Date(y, m - 1, d);
      const diffTime = visitDate.getTime() - todayRef.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let type: "7_days" | "3_days" | "1_day" | "today" | null = null;
      if (diffDays === 7) type = "7_days";
      else if (diffDays === 3) type = "3_days";
      else if (diffDays === 1) type = "1_day";
      else if (diffDays === 0) type = "today";

      if (type) {
        activeNotifications.push({
          id: `notif_${lead.id}_${type}`,
          leadId: lead.id,
          leadName: lead.name,
          storeName: lead.storeName,
          visitDate: lead.date,
          type,
          sentAt: new Date().toISOString(),
          read: false,
          status: lead.status
        });
      }
    });

    // Merge active notifications with historic ones to preserve user 'read' interaction status
    setNotifications(prev => {
      const readMap = new Map<string, boolean>();
      prev.forEach(item => {
        if (item.read) {
          readMap.set(item.id, true);
        }
      });
      return activeNotifications.map(item => ({
        ...item,
        read: readMap.has(item.id) ? true : item.read
      }));
    });
  }, [leads]);

  // Handle single visual push toast notification triggers
  useEffect(() => {
    const criticalSameDay = notifications.find(n => n.type === "today" && !shownToastIds.includes(n.id));
    if (criticalSameDay) {
      setPushToast(criticalSameDay);
      setShownToastIds(prev => {
        const updated = [...prev, criticalSameDay.id];
        localStorage.setItem("crm_shown_toast_ids", JSON.stringify(updated));
        return updated;
      });
      const timer = setTimeout(() => setPushToast(null), 10000);
      return () => clearTimeout(timer);
    }
  }, [notifications, shownToastIds]);

  // Mark notification read
  const handleMarkRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  // Mark all read
  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  /**
   * Background Google Sheets Synchronizer
   */
  const triggerBackgroundSync = async (isSilent = true) => {
    const storedUrl = localStorage.getItem("crm_spreadsheet_url") || spreadsheetUrl;
    const storedToken = localStorage.getItem("google_access_token") || googleAccessToken;

    if (!storedUrl || !storedToken) return;
    const spreadsheetId = extractSpreadsheetId(storedUrl);
    if (!spreadsheetId) return;

    if (!isSilent) {
      setIsLoading(true);
      setStatusMsg("Sincronizando com a planilha Google...");
    } else {
      setIsBackgroundSyncing(true);
    }

    try {
      const api = new RealGoogleSheetsAPI(storedToken);
      const gridResult = await api.getSpreadsheetData(spreadsheetId);
      const parsed = parseGridDataToLeads(gridResult);

      if (parsed.leads.length > 0) {
        setLeads(parsed.leads);
        // Back up synchronized leads into Firestore database asynchronously
        parsed.leads.forEach(lead => {
          saveLeadToFirestore(lead).catch(err => console.warn("Firestore sync deferred: ", err));
        });
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSyncTime(now);
        localStorage.setItem("crm_last_sync_time", now);
        setIsConnectedToRealSheets(true);
        if (!isSilent) {
          setStatusMsg("Dados atualizados com sucesso!");
          setTimeout(() => setStatusMsg(""), 3000);
        }
      }
    } catch (err: any) {
      console.warn("Background synchronization failed:", err);
      if (err.message && (err.message.includes("401") || err.message.includes("Autenticar") || err.message.includes("OAuth"))) {
        setStatusMsg("Erro: Sessão expirada. Redefina o Google Token no painel de Configurações.");
        setIsConnectedToRealSheets(false);
      }
    } finally {
      setIsLoading(false);
      setIsBackgroundSyncing(false);
    }
  };

  // Connect to Google Sheets callback
  const handleConnectSpreadsheet = async (url: string) => {
    if (!url) return;
    setIsLoading(true);
    setStatusMsg("Analisando estrutura de Concessões...");
    try {
      const spreadsheetId = extractSpreadsheetId(url);
      if (!spreadsheetId) {
        throw new Error("URL ou ID inválido da planilha Google.");
      }

      if (!googleAccessToken) {
        throw new Error("Por favor, insira o seu Google Access Token em Configurações.");
      }

      const api = new RealGoogleSheetsAPI(googleAccessToken);
      const gridResult = await api.getSpreadsheetData(spreadsheetId);
      const parsed = parseGridDataToLeads(gridResult);

      if (parsed.leads.length > 0) {
        setLeads(parsed.leads);
        setSpreadsheetUrl(url);
        localStorage.setItem("crm_spreadsheet_url", url);
        setIsConnectedToRealSheets(true);
        setStatusMsg("Sucesso! Conexão bidirecional ativa.");
        
        // Sync config and leads with Cloud Firestore
        saveSystemConfigToFirestore({ spreadsheetUrl: url, autoRefreshInterval }).catch(err => console.error(err));
        parsed.leads.forEach(lead => {
          saveLeadToFirestore(lead).catch(err => console.error(err));
        });
      } else {
        throw new Error("Formato inválido. Crie a planilha através do botão gerador.");
      }
    } catch (err: any) {
      console.error(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Sync cell update
  const handleSyncCell = async (sheetName: string, rowIndex: number, colIndex: number, newValue: string) => {
    let preservedLink: string | undefined = undefined;

    setLeads(prevLeads => {
      return prevLeads.map(lead => {
        if (lead.sheetName === sheetName && lead.rowIndex === rowIndex && lead.colIndex === colIndex) {
          preservedLink = lead.link;
          const updated = { ...lead, name: newValue };
          // Sync with Cloud database
          saveLeadToFirestore(updated).catch(err => console.error("Firestore cell sync error: ", err));
          return updated;
        }
        return lead;
      });
    });

    if (isConnectedToRealSheets && googleAccessToken && spreadsheetUrl) {
      try {
        const spreadsheetId = extractSpreadsheetId(spreadsheetUrl);
        if (spreadsheetId) {
          const api = new RealGoogleSheetsAPI(googleAccessToken);
          // Se a edição celular for na coluna de Nome (colIndex) e havia um link associado anteriormente,
          // preservamos a integração escrevendo a fórmula HYPERLINK correta.
          const valueToSend = preservedLink 
            ? `=HYPERLINK("${preservedLink}"; "${newValue}")` 
            : newValue;

          await api.updateCell(spreadsheetId, sheetName, rowIndex, colIndex, valueToSend);
        }
      } catch (err) {
        console.error("Failed to write cell: ", err);
      }
    }
  };

  // Update complete Lead row
  const handleUpdateLead = async (updated: Lead) => {
    setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
    
    // Sync update with Firestore cloud DB
    saveLeadToFirestore(updated).catch(err => console.error("Firestore sync fail: ", err));

    if (isConnectedToRealSheets && googleAccessToken && spreadsheetUrl) {
      const spreadsheetId = extractSpreadsheetId(spreadsheetUrl);
      if (spreadsheetId) {
        const api = new RealGoogleSheetsAPI(googleAccessToken);
        try {
          // Solução de causa raiz: Sempre que atualizamos um lead (modificação de status ou edição completa),
          // devemos certificar que o link do cliente não seja sobrescrito com texto plano no Google Sheets.
          // Formatamos a célula do nome com a fórmula HYPERLINK correta se houver link disponível.
          const nameValue = updated.link 
            ? `=HYPERLINK("${updated.link}"; "${updated.name}")` 
            : updated.name;

          await api.updateCell(spreadsheetId, updated.sheetName, updated.rowIndex, updated.colIndex, nameValue);
          await api.updateCell(spreadsheetId, updated.sheetName, updated.rowIndex, updated.colIndex + 1, updated.eventNo);
          await api.updateCell(spreadsheetId, updated.sheetName, updated.rowIndex, updated.colIndex + 2, updated.date);
          await api.updateCell(spreadsheetId, updated.sheetName, updated.rowIndex, updated.colIndex + 3, updated.status);
        } catch (err) {
          console.error("Sheets update cell error: ", err);
        }
      }
    }
  };

  // Add new row/lead
  const handleAddLead = async (leadData: Omit<Lead, "id" | "sheetName" | "rowIndex" | "colIndex">) => {
    const storeLeads = leads.filter(l => l.storeName === leadData.storeName && l.sheetName === selectedMonth);
    const maxRowInBlock = storeLeads.reduce((max, l) => l.rowIndex > max ? l.rowIndex : max, 1);
    const newRowIndex = maxRowInBlock + 1;

    const firstOfStore = leads.find(l => l.storeName === leadData.storeName);
    const colIndex = firstOfStore ? firstOfStore.colIndex : 0;

    const newId = `${selectedMonth.replace("/", "-")}_${leadData.storeName.replace(/\s+/g, "")}_${newRowIndex}`;

    const newLead: Lead = {
      ...leadData,
      id: newId,
      sheetName: selectedMonth,
      rowIndex: newRowIndex,
      colIndex
    };

    setLeads(prev => [...prev, newLead]);
    
    // Sync creation with Firestore
    saveLeadToFirestore(newLead).catch(err => console.error("Firestore create lead fail: ", err));

    if (isConnectedToRealSheets && googleAccessToken && spreadsheetUrl) {
      const spreadsheetId = extractSpreadsheetId(spreadsheetUrl);
      if (spreadsheetId) {
        const api = new RealGoogleSheetsAPI(googleAccessToken);
        try {
          const formattedName = leadData.link 
            ? `=HYPERLINK("${leadData.link}"; "${leadData.name}")` 
            : leadData.name;

          await api.updateCell(spreadsheetId, selectedMonth, newRowIndex, colIndex, formattedName);
          await api.updateCell(spreadsheetId, selectedMonth, newRowIndex, colIndex + 1, leadData.eventNo);
          await api.updateCell(spreadsheetId, selectedMonth, newRowIndex, colIndex + 2, leadData.date);
          await api.updateCell(spreadsheetId, selectedMonth, newRowIndex, colIndex + 3, leadData.status);
        } catch (err) {
          console.error("Sheets cell creation failed: ", err);
        }
      }
    }
  };

  // Load master Cloud CRM data from Firestore on initial startup
  useEffect(() => {
    const loadCloudAndFallback = async () => {
      try {
        // 1. Fetch leads from Firestore
        const cloudLeads = await loadLeadsFromFirestore();
        if (cloudLeads && cloudLeads.length > 0) {
          setLeads(cloudLeads);
        } else {
          // If Firestore is empty, seed initialMockLeads to cloud database
          for (const lead of initialMockLeads) {
            await saveLeadToFirestore(lead);
          }
        }

        // 2. Fetch system configurations
        const cloudConfig = await loadSystemConfigFromFirestore();
        if (cloudConfig) {
          if (cloudConfig.spreadsheetUrl) {
            setSpreadsheetUrl(cloudConfig.spreadsheetUrl);
            localStorage.setItem("crm_spreadsheet_url", cloudConfig.spreadsheetUrl);
          }
          if (cloudConfig.autoRefreshInterval) {
            setAutoRefreshInterval(cloudConfig.autoRefreshInterval);
            localStorage.setItem("crm_auto_refresh_interval", cloudConfig.autoRefreshInterval.toString());
          }
          if (cloudConfig.lastSyncTime) {
            setLastSyncTime(cloudConfig.lastSyncTime);
            localStorage.setItem("crm_last_sync_time", cloudConfig.lastSyncTime);
          }
        }

        // 3. Fetch registered users profiles
        const cloudUsers = await loadUsersFromFirestore();
        if (cloudUsers && cloudUsers.length > 0) {
          setUsersList(cloudUsers);
        } else {
          // Send default list to Firestore
          for (const user of usersList) {
            await saveUserProfileToFirestore(user);
          }
        }
      } catch (err) {
        console.warn("Could not retrieve master database from Cloud Firestore, offline or initializing:", err);
      }
    };
    loadCloudAndFallback();
  }, []);

  // Automated background sync interval & focus triggers
  useEffect(() => {
    // Set initial connection status based on token presence
    if (googleAccessToken && spreadsheetUrl) {
      setIsConnectedToRealSheets(true);
      triggerBackgroundSync(true);
    }
  }, [googleAccessToken, spreadsheetUrl]);

  useEffect(() => {
    if (!isConnectedToRealSheets || !googleAccessToken || !spreadsheetUrl || autoRefreshInterval <= 0) {
      return;
    }

    const intervalId = setInterval(() => {
      triggerBackgroundSync(true);
    }, autoRefreshInterval * 1000);

    return () => clearInterval(intervalId);
  }, [isConnectedToRealSheets, googleAccessToken, spreadsheetUrl, autoRefreshInterval]);

  useEffect(() => {
    const handleWindowFocus = () => {
      if (isConnectedToRealSheets && googleAccessToken && spreadsheetUrl) {
        triggerBackgroundSync(true);
      }
    };

    window.addEventListener("focus", handleWindowFocus);
    return () => window.removeEventListener("focus", handleWindowFocus);
  }, [isConnectedToRealSheets, googleAccessToken, spreadsheetUrl]);

  // Google Sign-In helper that acquires fresh tokens automatically
  const handleSignInGoogle = async () => {
    setIsLoading(true);
    setStatusMsg("Conectando com o Google...");
    try {
      const { user, accessToken } = await signInWithGoogle();
      setGoogleUser(user);
      setGoogleAccessToken(accessToken);
      localStorage.setItem("google_access_token", accessToken);
      setIsConnectedToRealSheets(true);
      setStatusMsg(`Conectado como ${user.displayName || user.email}!`);
      setTimeout(() => setStatusMsg(""), 3500);
      
      // If there is an existing spreadsheet URL, sync immediately
      if (spreadsheetUrl) {
        const spreadsheetId = extractSpreadsheetId(spreadsheetUrl);
        if (spreadsheetId) {
          const api = new RealGoogleSheetsAPI(accessToken);
          const gridResult = await api.getSpreadsheetData(spreadsheetId);
          const parsed = parseGridDataToLeads(gridResult);
          if (parsed.leads.length > 0) {
            setLeads(parsed.leads);
            const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setLastSyncTime(now);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setStatusMsg("Erro ao autenticar: " + err.message);
      setTimeout(() => setStatusMsg(""), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoutGoogle = async () => {
    setIsLoading(true);
    setStatusMsg("Desconectando...");
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setGoogleAccessToken("");
      setIsConnectedToRealSheets(false);
      localStorage.removeItem("google_access_token");
      setStatusMsg("Google Sheets desconectado.");
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleTheme = () => {
    const nextTheme = !isDarkMode;
    setIsDarkMode(nextTheme);
    localStorage.setItem("crm_dark_mode", nextTheme ? "true" : "false");
  };

  // Derive active user configuration info
  const userRole = currentUser.role;

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
      isDarkMode ? "bg-slate-950 text-slate-200" : "bg-[#f8fafc] text-slate-800"
    }`}>
      
      {/* Top Header Navbar */}
      <header className={`border-b py-4 px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-0 z-40 select-none shadow-md transition-colors ${
        isDarkMode ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-white shadow shadow-blue-500/20 shrink-0">
            <Building2 className="w-5.5 h-5.5" />
          </div>
          <div>
            <h1 className={`text-base font-sans font-extrabold tracking-tight flex items-center gap-1.5 ${isDarkMode ? "text-white" : "text-slate-900"}`}>
              HubLeads CRM <span className="text-[10px] font-mono bg-blue-500/15 text-blue-500 px-1.5 py-0.5 rounded">v2.1</span>
            </h1>
            <p className={`text-[10px] font-mono opacity-80 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
              Plataforma de Gestão de Concessionárias
            </p>
          </div>
        </div>

        {/* Dynamic Month Selection & Profile Card Display */}
        <div className="flex items-center justify-between sm:justify-end gap-3 flex-wrap text-xs w-full sm:w-auto">
          
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Competência:</span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={`border font-mono text-xs py-1.5 px-3 rounded-lg outline-none cursor-pointer transition ${
                isDarkMode 
                  ? "bg-slate-850 border-slate-700 text-slate-200 focus:border-blue-500" 
                  : "bg-slate-100 border-slate-350 text-slate-800 focus:border-blue-500"
              }`}
            >
              {allMonths.map(month => (
                <option key={month} value={month}>{month}</option>
              ))}
            </select>
          </div>

          <div className={`h-5 w-px ${isDarkMode ? "bg-slate-800" : "bg-slate-200"} hidden sm:inline`} />

          {/* Vendedor Logged Profile Box */}
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <p className={`text-xs font-semibold leading-none ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                {currentUser.name}
              </p>
              <p className={`text-[9px] font-mono mt-0.5 capitalize ${
                currentUser.role === UserRole.ADMIN ? "text-rose-500 font-bold" : "text-blue-500 font-bold"
              }`}>
                {currentUser.role === UserRole.ADMIN ? "Administrador" : `Atendente: ${currentUser.storeName || "Ver todos"}`}
              </p>
            </div>

            <button
              onClick={() => {
                setActiveTab("settings");
                setActiveStoreName(null);
              }}
              className="relative shrink-0 cursor-pointer group focus:outline-none"
            >
              <img
                src={currentUser.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80"}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-xl object-cover ring-2 ring-blue-500/30 group-hover:ring-blue-500/80 transition shadow-sm"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border border-white rounded-full" />
            </button>
          </div>

        </div>
      </header>

      {/* Main split dashboard view container */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* SIDE BAR NAVIGATION MODULES */}
        <nav className={`w-full md:w-64 border-b md:border-b-0 md:border-r p-4 space-y-4 flex flex-col items-stretch justify-start shadow-sm transition-colors ${
          isDarkMode ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"
        }`}>
          <div className="flex md:flex-col gap-1 w-full flex-wrap text-xs sm:text-sm select-none">
            
            <button 
              onClick={() => { setActiveTab("dashboard"); setActiveStoreName(null); }}
              className={`px-4 py-3 rounded-xl text-left flex items-center gap-3 transition w-full cursor-pointer ${
                activeTab === "dashboard" 
                  ? "bg-blue-600/10 text-blue-500 border border-blue-500/20 font-bold" 
                  : isDarkMode ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <LayoutDashboard className="w-5 h-5 text-blue-500 shrink-0" />
              <span>Dashboard</span>
            </button>

            <button 
              onClick={() => { setActiveTab("lojas"); setActiveStoreName(null); }}
              className={`px-4 py-3 rounded-xl text-left flex items-center gap-3 transition w-full cursor-pointer ${
                activeTab === "lojas" || activeStoreName 
                  ? "bg-blue-600/10 text-blue-500 border border-blue-500/20 font-bold" 
                  : isDarkMode ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Building2 className="w-5 h-5 text-blue-500 shrink-0" />
              <span>Lojas ({storesList.length})</span>
            </button>

            <button 
              onClick={() => { setActiveTab("calendario"); setActiveStoreName(null); }}
              className={`px-4 py-3 rounded-xl text-left flex items-center gap-3 transition w-full cursor-pointer ${
                activeTab === "calendario" 
                  ? "bg-blue-600/10 text-blue-500 border border-blue-500/20 font-bold" 
                  : isDarkMode ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Calendar className="w-5 h-5 text-blue-500 shrink-0" />
              <span>Calendário</span>
            </button>

            <button 
              onClick={() => { setActiveTab("notifications"); setActiveStoreName(null); }}
              className={`px-4 py-3 whitespace-nowrap rounded-xl text-left flex items-center justify-between gap-3 transition w-full cursor-pointer ${
                activeTab === "notifications" 
                  ? "bg-blue-600/10 text-blue-500 border border-blue-500/20 font-bold" 
                  : isDarkMode ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-blue-500 shrink-0" />
                <span>Notificações</span>
              </div>
              {notifications.filter(n => !n.read).length > 0 && (
                <span className="bg-rose-500 text-white text-[9px] font-mono px-2 py-0.5 rounded-full font-bold select-none animate-pulse">
                  {notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>

            {/* Configurações Tab replaces direct sheets connection for premium modular elegance */}
            <button 
              onClick={() => { setActiveTab("settings"); setActiveStoreName(null); }}
              className={`px-4 py-3 rounded-xl text-left flex items-center gap-3 transition w-full cursor-pointer ${
                activeTab === "settings" 
                  ? "bg-blue-600/10 text-blue-500 border border-blue-500/20 font-bold" 
                  : isDarkMode ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Settings className="w-5 h-5 text-blue-500 shrink-0" />
              <span>Configurações</span>
            </button>

          </div>

          {/* Quick status role and info widget */}
          <div className={`hidden md:block mt-auto rounded-2xl p-4 gap-3 space-y-3 font-mono text-[11px] leading-relaxed transition ${
            isDarkMode ? "bg-slate-950/60 border border-slate-800/50" : "bg-slate-50 border border-slate-200 text-slate-700"
          }`}>
            <p className="font-bold flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <Sparkles className="w-4 h-4 text-blue-500 animate-pulse" />
                Google Integration
              </span>
              {isConnectedToRealSheets && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              )}
            </p>
            
            {spreadsheetUrl ? (
              <div className="space-y-1">
                <p className="text-[10px] opacity-80 truncate">Planilha Conectada</p>
                {lastSyncTime && (
                  <p className="text-[9px] text-slate-400">
                    Último Sync: <strong className="text-slate-300">{lastSyncTime}</strong>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[10px] text-slate-500 leading-relaxed font-sans">
                Conecte sua planilha Google de vendas no menu de Configurações para gravação compartilhada em nuvem.
              </p>
            )}
          </div>
        </nav>

        {/* WORKSPACE CONTENT AREA FRAME */}
        <main className={`flex-1 p-4 sm:p-6 overflow-y-auto relative custom-scrollbar transition-colors ${
          isDarkMode ? "bg-slate-950" : "bg-white"
        }`}>
          {statusMsg && (
            <div className="fixed top-20 right-6 z-50 bg-blue-600 text-white py-2.5 px-4 rounded-xl text-xs font-semibold shadow-lg animate-bounce flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Active Workspaces Renderers */}
          {activeStoreName ? (
            /* PAGE 3: DETALHES DA LOJA INDIVIDUAL */
            <DetalhesLojaView 
              storeName={activeStoreName}
              leads={leads}
              onBack={() => {
                setActiveStoreName(null);
                setActiveTab("lojas");
              }}
              onUpdateLead={handleUpdateLead}
              onAddLead={handleAddLead}
              userRole={userRole}
              selectedMonth={selectedMonth}
            />
          ) : (
            <>
              {activeTab === "dashboard" && (
                /* PAGE 1: CRM PERFORMANCE REPORT DASHBOARD */
                <DashboardView 
                  leads={leads}
                  stores={storeSummaries}
                  selectedMonth={selectedMonth}
                  allMonths={allMonths}
                />
              )}

              {activeTab === "lojas" && (
                /* PAGE 2: LOJAS LIST CARD WORKSPACE */
                <LojasView 
                  leads={leads}
                  stores={storeSummaries}
                  selectedMonth={selectedMonth}
                  onSelectStore={(storeName) => {
                    setActiveStoreName(storeName);
                  }}
                />
              )}

              {activeTab === "calendario" && (
                /* PAGE 4: CRM CALENDARIO VISUALIZER */
                <CalendarioView 
                  leads={leads}
                  selectedMonth={selectedMonth}
                />
              )}

              {activeTab === "notifications" && (
                /* PAGE 6: VISITS MONITORING & SYSTEM NOTIFICATIONS LOGS */
                <NotificationCenter 
                  leads={leads}
                  notifications={notifications}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                />
              )}

              {activeTab === "settings" && (
                /* COMPREHENSIVE SETTINGS CENTER - Consolida planilha, dados pessoais, cadastro de equipe e IOS Guide */
                <SettingsConfigView
                  currentUser={currentUser}
                  onChangeProfile={(updated) => {
                    setCurrentUser(updated);
                    localStorage.setItem("crm_current_user_v1", JSON.stringify(updated));
                    
                    // Also update usersList
                    setUsersList(prev => prev.map(u => u.id === updated.id ? updated : u));
                    
                    // Sync up profile update with Cloud DB
                    saveUserProfileToFirestore(updated).catch(err => console.error("Firestore Profile sync err: ", err));
                  }}
                  usersList={usersList}
                  onAddUser={(newUser) => {
                    setUsersList(prev => [...prev, newUser]);
                    
                    // Sync profile creation with Cloud DB
                    saveUserProfileToFirestore(newUser).catch(err => console.error("Firestore User sync err: ", err));
                  }}
                  onLogout={() => {
                    setCurrentUser(null);
                    localStorage.removeItem("crm_current_user_v1");
                  }}
                  isDarkMode={isDarkMode}
                  onToggleTheme={handleToggleTheme}
                  leads={leads}
                  selectedMonth={selectedMonth}
                  allMonths={allMonths}
                  stores={storesList}
                  onCellUpdate={handleSyncCell}
                  spreadsheetUrl={spreadsheetUrl}
                  onConnectSpreadsheet={handleConnectSpreadsheet}
                  isLoading={isLoading}
                  statusMessage={statusMsg}
                  isConnectingRealSheet={isConnectedToRealSheets}
                  googleAccessToken={googleAccessToken}
                  googleUser={googleUser}
                  onSignInGoogle={handleSignInGoogle}
                  onUpdateAccessToken={(token) => {
                    setGoogleAccessToken(token);
                    if (token) {
                      localStorage.setItem("google_access_token", token);
                      setIsConnectedToRealSheets(true);
                    } else {
                      localStorage.removeItem("google_access_token");
                      setIsConnectedToRealSheets(false);
                    }
                  }}
                  autoRefreshInterval={autoRefreshInterval}
                  onUpdateAutoRefreshInterval={(val) => {
                    setAutoRefreshInterval(val);
                    localStorage.setItem("crm_auto_refresh_interval", val.toString());
                    
                    // Sync interval update to Cloud configuration
                    saveSystemConfigToFirestore({ autoRefreshInterval: val }).catch(err => console.error("Firestore config sync err: ", err));
                  }}
                  lastSyncTime={lastSyncTime}
                  isBackgroundSyncing={isBackgroundSyncing}
                  onForceSync={() => triggerBackgroundSync(false)}
                />
              )}
            </>
          )}

        </main>

      </div>

      {/* FLOATING PUSH TOAST NOTIFICATIONS */}
      {pushToast && (
        <div 
          id="push-toast-alert"
          onClick={() => {
            setActiveTab("notifications");
            setActiveStoreName(null);
            setPushToast(null);
          }}
          className="fixed bottom-5 right-5 z-50 bg-[#161b22] border border-rose-500/40 p-4 rounded-xl max-w-sm shadow-2xl flex items-start gap-3 cursor-pointer select-none animate-in slide-in-from-bottom duration-300 hover:border-slate-400"
        >
          <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg shrink-0 border border-rose-500/20">
            <Bell className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="font-sans font-bold text-xs text-white">Agenda de Hoje Crítica!</p>
            <p className="font-sans text-[11px] text-slate-350 leading-relaxed">
              O cliente <strong>{pushToast.leadName}</strong> possui visita agendada para <strong>HOJE</strong> na concessionária <strong>{pushToast.storeName}</strong>. Clique para abrir.
            </p>
            <p className="text-[9px] font-mono text-slate-500">Notificação Push iOS.</p>
          </div>
        </div>
      )}

    </div>
  );
}
