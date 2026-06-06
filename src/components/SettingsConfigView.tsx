import React, { useState } from "react";
import { UserProfile, UserRole, Lead } from "../types";
import { 
  User, Key, Smartphone, FileSpreadsheet, Sun, Moon, 
  Upload, Save, Eye, EyeOff, Info, Check, Sparkles, 
  ExternalLink, LogOut, Shield, MapPin, Users, HelpCircle
} from "lucide-react";
import SpreadsheetView from "./SpreadsheetView";

interface SettingsConfigViewProps {
  currentUser: UserProfile;
  onChangeProfile: (profile: UserProfile) => void;
  usersList: UserProfile[];
  onAddUser: (u: UserProfile) => void;
  onLogout: () => void;
  
  // Theme state
  isDarkMode: boolean;
  onToggleTheme: () => void;

  // Sheets View integrations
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

export default function SettingsConfigView({
  currentUser, onChangeProfile, usersList, onAddUser, onLogout,
  isDarkMode, onToggleTheme,
  leads, selectedMonth, allMonths, stores, onCellUpdate,
  spreadsheetUrl, onConnectSpreadsheet, isLoading, statusMessage, isConnectingRealSheet,
  googleAccessToken, googleUser, onSignInGoogle, onUpdateAccessToken,
  autoRefreshInterval, onUpdateAutoRefreshInterval, lastSyncTime, isBackgroundSyncing, onForceSync
}: SettingsConfigViewProps) {
  
  const [activeSubTab, setActiveSubTab] = useState<"profile" | "sheets" | "users" | "pwa">("profile");
  
  // Profile Form states
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone || "");
  const [photoUrl, setPhotoUrl] = useState(currentUser.photoUrl);
  const [storeName, setStoreName] = useState(currentUser.storeName || "");
  const [password, setPassword] = useState(currentUser.password || "");
  const [profileSuccessMsg, setProfileSuccessMsg] = useState("");

  // New Colleague form state (only for admin)
  const [newColleagueName, setNewColleagueName] = useState("");
  const [newColleagueEmail, setNewColleagueEmail] = useState("");
  const [newColleagueStore, setNewColleagueStore] = useState("");
  const [newColleaguePassword, setNewColleaguePassword] = useState("123");
  const [newColleagueRole, setNewColleagueRole] = useState<UserRole>(UserRole.USER);
  const [addUserSuccessMsg, setAddUserSuccessMsg] = useState("");

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserProfile = {
      ...currentUser,
      name,
      email,
      phone,
      photoUrl,
      storeName,
      password
    };
    onChangeProfile(updated);
    setProfileSuccessMsg("Dados do perfil atualizados com sucesso!");
    setTimeout(() => setProfileSuccessMsg(""), 3500);
  };

  const handleRegisterColleague = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColleagueName || !newColleagueEmail) return;

    const newUser: UserProfile = {
      id: `user_${Date.now()}`,
      name: newColleagueName,
      email: newColleagueEmail,
      photoUrl: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 900000)}?w=150&h=150&fit=crop&q=80`,
      role: newColleagueRole,
      password: newColleaguePassword,
      storeName: newColleagueStore,
      phone: "(11) 99999-8888"
    };

    onAddUser(newUser);
    setNewColleagueName("");
    setNewColleagueEmail("");
    setNewColleagueStore("");
    setNewColleaguePassword("123");
    setAddUserSuccessMsg("Colega cadastrado com sucesso!");
    setTimeout(() => setAddUserSuccessMsg(""), 3500);
  };

  // Avatar pickers for quick click selection
  const avatarPresets = [
    { name: "Consultor Classic", url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&q=80" },
    { name: "Consultor Tech", url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&q=80" },
    { name: "Consultora Premium", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&q=80" },
    { name: "Gestor Executivo", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80" },
    { name: "Atendimento Rápido", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop&q=80" },
    { name: "Líder de Vendas", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80" }
  ];

  return (
    <div id="settings-view-module" className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Title Bar with Theme Toggler */}
      <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl transition-all ${
        isDarkMode 
          ? "bg-gradient-to-r from-slate-900 to-slate-950 border-slate-800" 
          : "bg-gradient-to-r from-white to-slate-50 border-slate-200"
      }`}>
        <div className="space-y-1">
          <h2 className={`text-xl font-sans font-bold tracking-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
            Configurações do Sistema
          </h2>
          <p className={`text-xs ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
            Personalize seu perfil, conecte a planilha do Google Sheets, gerencie sua equipe e instale como App.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Theme Mode Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            className={`cursor-pointer flex items-center gap-2 px-4 py-2 border rounded-xl text-xs font-mono font-medium transition-all ${
              isDarkMode 
                ? "bg-slate-950 border-slate-800 text-amber-400 hover:text-amber-300 hover:border-slate-700" 
                : "bg-white border-slate-300 text-blue-600 hover:bg-slate-50 shadow-sm"
            }`}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-4 h-4" />
                Alternar para Modo Claro
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                Alternar para Modo Escuro
              </>
            )}
          </button>

          {/* Quick status role */}
          <div className={`px-3.5 py-2 rounded-xl text-[10px] font-mono font-bold uppercase border ${
            currentUser.role === UserRole.ADMIN
              ? "bg-red-500/10 text-red-400 border-red-500/20"
              : "bg-blue-500/10 text-blue-400 border-blue-500/20"
          }`}>
            Acesso: {currentUser.role === UserRole.ADMIN ? "Administrador" : "Vendedor"}
          </div>
        </div>
      </div>

      {/* Internal Settings Sub-navigation Bar */}
      <div className="flex border-b border-slate-800/60 overflow-x-auto gap-2 scrollbar-thin select-none">
        <button
          onClick={() => setActiveSubTab("profile")}
          className={`pb-3 px-4 text-xs font-sans font-semibold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "profile"
              ? "border-blue-500 text-blue-500"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <User className="w-4 h-4" />
          Minha Conta & Perfil
        </button>

        <button
          onClick={() => setActiveSubTab("sheets")}
          className={`pb-3 px-4 text-xs font-sans font-semibold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "sheets"
              ? "border-blue-500 text-blue-500"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Conexão Google Sheets
        </button>



        <button
          onClick={() => setActiveSubTab("pwa")}
          className={`pb-3 px-4 text-xs font-sans font-semibold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "pwa"
              ? "border-blue-500 text-blue-500"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Smartphone className="w-4 h-4" />
          Instalar no iPhone (App Store)
        </button>
      </div>

      {/* SUB TAB VIEWS */}
      
      {/* 1. PROFILE DETAIL TAB */}
      {activeSubTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Avatar and Info Card */}
          <div className={`p-6 rounded-2xl border shadow-lg space-y-6 ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            <div className="text-center space-y-4">
              <div className="relative inline-block">
                <img
                  src={photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80"}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-2xl object-cover mx-auto ring-4 ring-blue-500/20 shadow-md"
                />
                <span className={`absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full text-[9px] font-mono uppercase font-bold text-white shadow ${
                  currentUser.role === UserRole.ADMIN ? "bg-red-600" : "bg-blue-600"
                }`}>
                  {currentUser.role}
                </span>
              </div>

              <div>
                <h3 className={`font-sans font-bold text-base ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                  {name || "Sem Nome"}
                </h3>
                <p className={`text-xs font-mono ${isDarkMode ? "text-slate-450 text-slate-400" : "text-slate-500"}`}>
                  {email}
                </p>
                {storeName && (
                  <p className="inline-flex items-center gap-1 mt-1 text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                    <MapPin className="w-3 h-3" /> {storeName}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Presets pickers as requested 'aplicativo possa colocar foto' */}
            <div className="space-y-2 pt-4 border-t border-slate-800/60">
              <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Escolher Foto do Vendedor:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {avatarPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoUrl(preset.url)}
                    className={`p-1 rounded-xl border relative group cursor-pointer transition overflow-hidden text-center hover:opacity-100 ${
                      photoUrl === preset.url 
                        ? "border-blue-500 bg-blue-500/5 ring-2 ring-blue-500/30" 
                        : isDarkMode ? "border-slate-800 opacity-60" : "border-slate-200 opacity-60"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover mx-auto"
                    />
                    <div className="hidden group-hover:block absolute bottom-0 inset-x-0 bg-slate-950/80 text-[8px] truncate p-0.5 text-white">
                      {preset.name}
                    </div>
                  </button>
                ))}
              </div>
              <div className="pt-2">
                <input
                  type="text"
                  placeholder="Ou cole uma URL da foto personalizada"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  className={`w-full text-[11px] font-mono py-1.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                    isDarkMode ? "bg-slate-950 border-slate-800 text-slate-200" : "bg-slate-100 border-slate-300 text-slate-800"
                  }`}
                />
              </div>

              {/* Select photo from device documents */}
              <div className="pt-2 space-y-2">
                <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Importar foto do seu dispositivo:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    id="device-photo-upload"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          if (typeof reader.result === "string") {
                            setPhotoUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                  <label
                    htmlFor="device-photo-upload"
                    className="w-full text-center py-2 px-3 border border-dashed border-blue-500/40 hover:border-blue-500/50 rounded-xl text-xs font-semibold text-blue-500 bg-blue-500/5 hover:bg-blue-500/10 cursor-pointer transition select-none flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4 shrink-0" /> Escolher dos Meus Documentos
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Edit form */}
          <div className={`p-6 rounded-2xl border shadow-lg lg:col-span-2 ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            <h3 className={`text-sm font-sans font-bold uppercase tracking-wider mb-4 ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
              Dados Pessoais & Credenciais
            </h3>

            {profileSuccessMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 mb-4">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                {profileSuccessMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Nome Completo do Vendedor
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full text-xs font-sans py-2.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    E-mail Comercial (Login)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full text-xs font-mono py-2.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Telefone de Contato / Whatsapp
                  </label>
                  <input
                    type="text"
                    placeholder="(11) 99999-9999"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full text-xs font-mono py-2.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Loja / Concessionária Alocada
                  </label>
                  <select
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className={`w-full text-xs font-sans py-2.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value="">Todas (Acesso Administrador)</option>
                    <option value="AutoGlow">AutoGlow</option>
                    <option value="Premium Motors">Premium Motors</option>
                    <option value="Vortax Concessionária">Vortax Concessionária</option>
                  </select>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Senha de Acesso ao CRM
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full text-xs font-mono py-2.5 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-500/10"
                >
                  <Save className="w-4 h-4" />
                  Salvar Alterações do Meu Perfil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. GOOGLE SHEETS LIVE CONNECTION TAB */}
      {activeSubTab === "sheets" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className={`p-4 rounded-xl border flex items-center gap-3 ${
            isDarkMode ? "bg-slate-900/60 border-slate-800 text-slate-300" : "bg-blue-50/70 border-blue-200 text-blue-900"
          }`}>
            <Info className="w-5 h-5 shrink-0 text-blue-500" />
            <p className="text-xs leading-relaxed font-sans">
              As configurações de conexão e a representação tabular da planilha foram consolidadas de forma segura nesta seção inteligente para manter a simplicidade harmônica do painel de controle principal.
            </p>
          </div>

          <SpreadsheetView
            leads={leads}
            selectedMonth={selectedMonth}
            allMonths={allMonths}
            stores={stores}
            onCellUpdate={onCellUpdate}
            spreadsheetUrl={spreadsheetUrl}
            onConnectSpreadsheet={onConnectSpreadsheet}
            isLoading={isLoading}
            statusMessage={statusMessage}
            isConnectingRealSheet={isConnectingRealSheet}
            googleAccessToken={googleAccessToken}
            googleUser={googleUser}
            onSignInGoogle={onSignInGoogle}
            onUpdateAccessToken={onUpdateAccessToken}
            autoRefreshInterval={autoRefreshInterval}
            onUpdateAutoRefreshInterval={onUpdateAutoRefreshInterval}
            lastSyncTime={lastSyncTime}
            isBackgroundSyncing={isBackgroundSyncing}
            onForceSync={onForceSync}
          />
        </div>
      )}

      {/* 3. MULTI-USER DIRECTORY AND TEAM GESTION TAB */}
      {false && activeSubTab === "users" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={`p-6 rounded-2xl border shadow-lg md:col-span-2 space-y-4 ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-sans font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
                Equipe Cadastrada & Colegas de Trabalho
              </h3>
              <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                isDarkMode ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}>
                {usersList.length} usuários salvos
              </span>
            </div>

            <div className="divide-y divide-slate-800/50 max-h-[480px] overflow-y-auto pr-1">
              {usersList.map((user) => (
                <div key={user.id} className="py-4 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={user.photoUrl}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-xl object-cover shrink-0 bg-slate-800 border border-slate-800"
                    />
                    <div className="space-y-0.5">
                      <p className={`font-sans font-bold ${isDarkMode ? "text-slate-200" : "text-slate-900"}`}>{user.name}</p>
                      <p className={`font-mono text-[10px] ${isDarkMode ? "text-slate-450 text-slate-400" : "text-slate-500"}`}>{user.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          user.role === UserRole.ADMIN 
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                            : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}>
                          {user.role === UserRole.ADMIN ? "Admin" : "Vendedor"}
                        </span>
                        {user.storeName && (
                          <span className={`text-[8px] font-sans font-semibold px-1.5 py-0.5 rounded ${
                            isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-600 border border-slate-250"
                          }`}>
                            {user.storeName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono text-[10px] opacity-70">
                    <p>Senha: <code className="bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-yellow-500 font-bold">{user.password || "123"}</code></p>
                    <p className="text-[8px] text-slate-500 mt-1">ID: {user.id}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`p-6 rounded-2xl border shadow-lg space-y-4 ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            <h3 className={`text-sm font-sans font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-300" : "text-slate-800"}`}>
              Cadastrar Novo Colega
            </h3>

            {addUserSuccessMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-xl text-xs font-semibold">
                {addUserSuccessMsg}
              </div>
            )}

            {currentUser.role === UserRole.ADMIN ? (
              <form onSubmit={handleRegisterColleague} className="space-y-4 font-sans text-xs">
                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: João da Silva"
                    value={newColleagueName}
                    onChange={(e) => setNewColleagueName(e.target.value)}
                    className={`w-full py-2 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    E-mail do Vendedor
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="colega@autoglow.com.br"
                    value={newColleagueEmail}
                    onChange={(e) => setNewColleagueEmail(e.target.value)}
                    className={`w-full py-2 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Loja de Atendimento
                  </label>
                  <select
                    value={newColleagueStore}
                    onChange={(e) => setNewColleagueStore(e.target.value)}
                    className={`w-full py-2 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value="">Todas (Acesso Completo)</option>
                    <option value="AutoGlow">AutoGlow</option>
                    <option value="Premium Motors">Premium Motors</option>
                    <option value="Vortax Concessionária">Vortax Concessionária</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Nível de Acesso
                  </label>
                  <select
                    value={newColleagueRole}
                    onChange={(e) => setNewColleagueRole(e.target.value as UserRole)}
                    className={`w-full py-2 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  >
                    <option value={UserRole.USER}>Usuário Vendedor (Editar Apenas Status)</option>
                    <option value={UserRole.ADMIN}>Administrador CRM (Editar Tudo)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className={`text-[10px] font-mono uppercase tracking-wider font-bold block ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Senha de Entrada
                  </label>
                  <input
                    type="password"
                    required
                    value={newColleaguePassword}
                    onChange={(e) => setNewColleaguePassword(e.target.value)}
                    className={`w-full py-2 px-3 border rounded-lg focus:ring-1 focus:ring-blue-500 outline-none ${
                      isDarkMode ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-100 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-sans font-bold rounded-lg transition text-center cursor-pointer select-none"
                >
                  Confirmar Cadastro
                </button>
              </form>
            ) : (
              <div className="text-center p-6 space-y-3">
                <Shield className="w-8 h-8 mx-auto text-amber-500" />
                <p className={`font-sans font-medium ${isDarkMode ? "text-slate-450 text-slate-400" : "text-slate-500"}`}>
                  Apenas usuários com credencial de <strong>Administrador</strong> podem registrar novos atendentes e ver as senhas da equipe.
                </p>
                <p className="text-[10px] text-slate-500 font-mono">Contate Wedson Davi para requisitar novos cadastros.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. IOS WEB APP PWA / APP STORE INSTALLER GUIDE TAB */}
      {activeSubTab === "pwa" && (
        <div id="ios-guide-tab" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
          
          {/* Detailed step-by-step visual instruction stack */}
          <div className={`p-6 rounded-2xl border shadow-lg lg:col-span-8 space-y-6 ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
            
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-500/10 text-blue-500 rounded-xl">
                <Smartphone className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className={`text-base font-sans font-bold tracking-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                  Guia de Instalação no iPhone (Modo App Store)
                </h3>
                <p className={`text-xs ${isDarkMode ? "text-slate-450 text-slate-400" : "text-slate-500"}`}>
                  Transforme o HubLeads CRM em um aplicativo nativo baixado em seu iOS em menos de 1 minuto!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              
              <div className={`p-4 rounded-xl border space-y-3 transition ${isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-250"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-600 font-sans font-bold text-xs text-white rounded-full flex items-center justify-center">1</span>
                  <h4 className={`text-xs font-sans font-bold ${isDarkMode ? "text-slate-200" : "text-slate-850"}`}>Abra no Safari do iPhone</h4>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  Acesse o link do aplicativo através do navegador padrão do iOS (Safari). Certifique-se de que não está abrindo em navegadores incorporados (como de redes sociais).
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-3 transition ${isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-250"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-600 font-sans font-bold text-xs text-white rounded-full flex items-center justify-center">2</span>
                  <h4 className={`text-xs font-sans font-bold ${isDarkMode ? "text-slate-200" : "text-slate-850"}`}>Clique no Botão "Compartilhar"</h4>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  Toque no botão de compartilhamento com o ícone de uma <strong>seta saindo de um retângulo</strong> na barra inferior do Safari de seu iPhone.
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-3 transition ${isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-250"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-600 font-sans font-bold text-xs text-white rounded-full flex items-center justify-center">3</span>
                  <h4 className={`text-xs font-sans font-bold ${isDarkMode ? "text-slate-200" : "text-slate-850"}`}>Toque em "Tela de Início"</h4>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  Role a grade ou lista de opções para baixo e selecione a opção rotulada como <strong>"Tela de Início"</strong> (ou <strong>"Add to Home Screen"</strong>).
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-3 transition ${isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-250"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-600 font-sans font-bold text-xs text-white rounded-full flex items-center justify-center">4</span>
                  <h4 className={`text-xs font-sans font-bold ${isDarkMode ? "text-slate-200" : "text-slate-850"}`}>Dê um Nome e Adicione</h4>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  Escreva o nome preferido do seu aplicativo (ex: <strong>HubLeads CRM</strong>) no input opcional e clique em <strong>"Adicionar"</strong> no canto superior direito de sua tela.
                </p>
              </div>

            </div>

            <div className={`p-4 rounded-xl border border-blue-500/10 flex items-start gap-3 text-xs leading-relaxed ${
              isDarkMode ? "bg-blue-950/20 text-blue-300" : "bg-blue-50/50 text-blue-900 border-blue-200"
            }`}>
              <Check className="w-5 h-5 shrink-0 text-blue-500 mt-0.5" />
              <div>
                <strong>Efeito App Store Nativo:</strong> Uma vez adicionado ao seu iPhone, o aplicativo ganhará seu próprio ícone customizado de alta fidelidade em sua home screen e rodará em modelo de <strong>tela cheia (standalone)</strong> sem barra de URL ou barra de pesquisa nativa do Safari!
              </div>
            </div>
          </div>

          {/* Simulated iOS Device preview */}
          <div className="lg:col-span-4 flex flex-col justify-center items-center">
            <div className="w-full max-w-[270px] relative bg-slate-950 border-[6px] border-slate-800 rounded-[35px] shadow-2xl p-4 aspect-[9/18] overflow-hidden flex flex-col items-center justify-between text-center select-none ring-1 ring-slate-800/50">
              
              {/* Dynamic status phone header */}
              <div className="w-full flex items-center justify-between px-1.5 text-[10px] font-mono text-slate-400 font-bold">
                <span>09:41 AM</span>
                <div className="w-14 h-3.5 bg-slate-800 rounded-full shrink-0 flex items-center justify-center border border-slate-700/50">
                  <div className="w-2.5 h-2.5 bg-slate-950 rounded-full" />
                </div>
                <span>100% 🔋</span>
              </div>

              {/* iPhone screen center contents mockup */}
              <div className="space-y-4 my-auto pt-4 flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-white shadow-xl shadow-blue-500/20 border border-blue-400/20">
                  <Smartphone className="w-10 h-10 text-white" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-white text-xs font-sans font-bold">HubLeads CRM</h4>
                  <p className="text-[9px] text-slate-400 font-mono">Modo Standalone Standby</p>
                </div>
                <div className="bg-[#1e293b]/70 border border-slate-800 text-[9px] leading-tight text-slate-300 p-2.5 rounded-lg font-sans max-w-[200px]">
                  🔒 Faça Login seguro no seu celular com usuário e senha para iniciar seu dia de visitas!
                </div>
              </div>

              {/* IOS home screen indicators navigation bar */}
              <div className="w-20 h-1 bg-slate-800 rounded-full mt-auto mb-0.5 shrink-0" />
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
