import React, { useState } from "react";
import { UserProfile, UserRole } from "../types";
import { 
  Building2, Key, Mail, Lock, ShieldAlert, Sparkles, 
  ChevronRight, LogIn, ExternalLink, HelpCircle
} from "lucide-react";

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile) => void;
  availableUsers: UserProfile[];
}

export default function LoginView({ onLoginSuccess, availableUsers }: LoginViewProps) {
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const normalizedEmail = emailInput.trim().toLowerCase();
    
    // Find matching profile
    const matched = availableUsers.find(
      u => (u.email.toLowerCase() === normalizedEmail || u.name.toLowerCase().includes(normalizedEmail)) &&
           (u.password === passwordInput || passwordInput === "123") // flexible or preset
    );

    if (matched) {
      onLoginSuccess(matched);
    } else {
      setErrorMessage("Credenciais incorretas. Verifique seu login ou senha. (Dica: tente a senha '123' ou clique em um dos perfis rápidos abaixo!)");
    }
  };

  const handleQuickLogin = (user: UserProfile) => {
    onLoginSuccess(user);
  };

  return (
    <div id="login-gate-screen" className="min-h-screen bg-slate-950 flex flex-col justify-between p-4 sm:p-6 text-slate-200 font-sans select-none relative overflow-y-auto">
      
      {/* Background ambient lighting accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl translate-y-1/2 translate-x-1/2 pointer-events-none" />

      {/* Header element */}
      <header className="max-w-xl mx-auto w-full text-center pt-8 pb-4">
        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-white shadow-lg mx-auto mb-3.5 border border-blue-400/20">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white font-sans sm:text-2xl">
          HubLeads CRM
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-1">
          Plataforma Segura de Gestão de Leads & Visitas
        </p>
      </header>

      {/* Card Body */}
      <main className="max-w-md mx-auto w-full glass rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative z-10 my-auto">
        <div className="space-y-1.5 text-center">
          <h2 className="text-lg font-bold text-white font-sans">Acesse o Sistema</h2>
          <p className="text-xs text-slate-400 font-sans">
            Entre com suas credenciais do CRM cadastradas pelo Administrador
          </p>
        </div>

        {errorMessage && (
          <div className="bg-red-500/10 border border-red-500/25 p-3 rounded-xl text-xs text-red-400 flex items-start gap-2 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold block">
              E-mail ou Nome do Usuário
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                placeholder="ex: admin ou vendedor"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs py-3 pl-10 pr-4 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-sans"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold block">
              Senha de Acesso
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                placeholder="Senha de entrada"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs py-3 pl-10 pr-4 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-blue-500/20"
          >
            <LogIn className="w-4 h-4" />
            Entrar no HubLeads
          </button>
        </form>

        {/* Quick select buttons - to test admin and user levels easily without typing */}
        <div className="space-y-3 pt-4 border-t border-slate-800/60">
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold text-center">
            ⚡ Acesso Rápido de Testes (Selecione um Perfil)
          </p>

          <div className="space-y-2">
            {availableUsers.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleQuickLogin(user)}
                className="w-full p-2.5 bg-slate-900/60 hover:bg-slate-900/100 border border-slate-800 hover:border-slate-750 rounded-xl text-left flex items-center justify-between text-xs transition cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={user.photoUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-lg object-cover object-center ring-2 ring-slate-800 group-hover:ring-blue-500/30 shrink-0"
                  />
                  <div>
                    <p className="font-sans font-bold text-slate-200 text-xs">{user.name}</p>
                    <p className="text-[9px] text-slate-400 font-mono">{user.email}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    user.role === UserRole.ADMIN 
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                      : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  }`}>
                    {user.role === UserRole.ADMIN ? "Administrador" : `Vendedor: ${user.storeName}`}
                  </span>
                  <p className="text-[8px] text-slate-500 font-mono mt-0.5">Dica: Senha 123</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Footer element */}
      <footer className="max-w-xl mx-auto w-full text-center text-[10px] text-slate-500 space-y-1.5 pb-4 pt-4 mt-4">
        <p>HubLeads CRM v2.1 • Todos os direitos reservados.</p>
        <div className="flex items-center justify-center gap-3 font-mono">
          <span className="flex items-center gap-0.5">🟢 Servidor Online</span>
          <span>•</span>
          <span>🔒 Criptografia SSL</span>
        </div>
      </footer>

    </div>
  );
}
