# 🌐 Arquitetura de Segurança, Autenticação e Integração Supabase
## SaaS & Fintech Enterprise Blueprint

Este documento descreve a modelagem técnica de segurança física, lógica e lógica relacional de nível bancário e de larga escala, preparada para a migração para a infraestrutura do **Supabase**. Ele aborda detalhadamente todos os pontos regulatórios, melhores práticas da **OWASP Top 10 / ASVS**, em total conformidade com a **LGPD** e **GDPR**.

---

## 🛡️ 1. Princípios de Segurança e Proteção de Dados

### 1.1 Armazenamento Seguro de Senhas
*   **Argon2id** (Perfil Recomendado): Configuração de memória `m=65536` (64MB), fator de tempo `t=3`, e grau de paralelismo `p=4`. Oferece resistência máxima contra ataques de GPU/ASIC altamente paralelizados e ataques de canal lateral ("Side-channel attacks").
*   **bcrypt** (Alternativa Legada): Utilização recomendada com fator de custo `Work Factor = 12` (mínimo aceitável para mitigar ataques offline por força bruta sem sobrecarregar excessivamente o thread pooling do servidor).

### 1.2 Mecanismo de Sessão e Rotação de Tokens
*   **Arquitetura baseada em JWT Duplo**:
    *   **Access Token**: JWT curto (15 minutos de expiração) armazenado em memória volátil (`React State`), mitigando ataques XSS.
    *   **Refresh Token**: Longa duração (7 dias), com flag `HttpOnly`, `Secure` e `SameSite=Strict`.
*   **Roteamento & Rotação de Tokens (RTR - Refresh Token Rotation)**: Cada vez que um token novo é requisitado através de um Refresh Token, o token antigo é invalidado imediatamente. Se um Refresh Token inválido ou reaproveitado for detectado, a árvore inteira de chaves oriundas daquele login é invalidada, prevenindo roubos e ataques de replay (*Session Hijacking*).

---

## 📊 2. Modelagem do Banco de Dados (PostgreSQL / Supabase Schema)

Abaixo está o script completo SQL com suporte nativo a constraints, chaves estrangeiras, índices de alta performance e mecanismos de MFA e logs de auditoria.

```sql
-- Habilitar Extensões Necessárias no PostgreSQL do Supabase
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABELA DE ROLES (Papéis)
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABELA DE PERMISSÕES
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABELA DE USUÁRIOS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    photo_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    failed_login_attempts INT DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. MAPEAMENTO DE USUÁRIOS E PAPÉIS (RBAC)
CREATE TABLE user_roles (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 5. TABELA DE AUDITORIA E LOGS (Fins de conformidade ASVS / LGPD)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    status VARCHAR(20) NOT NULL, -- 'SUCCESS', 'FAILED'
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. TABELA DE DISPOSITIVOS E SESSÕES ATIVAS
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_jti VARCHAR(255) UNIQUE NOT NULL, -- Identificador Único do JWT (JSON Web Token ID)
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    is_valid BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. TABELA DE REFRESH TOKENS (Com suporte à Rotação RTR)
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    parent_token_id UUID REFERENCES refresh_tokens(id) ON DELETE SET NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. CONFIGURAÇÕES MFA/2FA (TOTP)
CREATE TABLE mfa_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    secret_key VARCHAR(255) NOT NULL, -- Criptografado reversivelmente no App com AES-256-GCM
    is_enabled BOOLEAN DEFAULT FALSE,
    backup_codes VARCHAR(255)[] NOT NULL, -- Hashes Bcrypt de códigos descartáveis
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. TOKENS DE RECUPERAÇÃO DE CONTA E VERIFICAÇÃO
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE email_verification_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 🌟 ÍNDICES DE ALTA PERFORMANCE E BUSCA RÁPIDA
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_audit_logs_user_at ON audit_logs(user_id, created_at);
CREATE INDEX idx_sessions_token_jti ON sessions(token_jti);
```

---

## 📈 3. Fluxograma Textual das Rotinas Críticas

### 3.1 Fluxo de Login com Autenticação de Dois Fatores (MFA)
1.  **Usuário submete credenciais**: Envia `email` e `password` via payload HTTPS criptografado.
2.  **Verificação Básica**: Backend valida o hash do password e se a conta não está temporariamente bloqueada.
3.  **Checagem de MFA**:
    *   *Se MFA Desabilitado*: Emite diretamente o Access Token e o Refresh Token.
    *   *Se MFA Habilitado*: Retorna código HTTP `202 Accepted` acompanhado de um token de sessão pré-autenticada temporário (`pre_auth_token`, 5 min de validade).
4.  **Verificação do Segundo Fator**: O usuário submete o código de 6 dígitos gerado no Google Authenticator ou similar.
5.  **Finalização**: Backend decodifica a chave e valida o código TOTP. Caso correto, emite os Access/Refresh tokens em definitivo.

### 3.2 Fluxo de Sanitização de Token e Logout Remoto Global
1.  **Requisição de Invalidação**: O usuário aciona o botão "Desconectar todos os dispositivos".
2.  **Processando Invalidação**:
    *   Define `is_valid = false` para todas as tuplas referentes àquele `user_id` na tabela `sessions`.
    *   Define `is_revoked = true` para todos os registros em `refresh_tokens`.
3.  **Efetivação**: Na próxima verificação (seja ela via middleware ou autenticação direta), os tokens antigos serão rejeitados imediatamente.

---

## 🚀 4. APIs e Endpoints REST de Controle (Implementação Supabase)

O Supabase gerencia essa autenticação de forma embarcada, porém em uma arquitetura de API Gateway própria, os endpoints se correlacionam de forma ideal:

*   `POST /auth/register` (Registra um novo herói administrador)
*   `POST /auth/login` (Autenticação robusta de primeiro nível)
*   `POST /auth/verify-mfa` (Confirmação segura do código TOTP)
*   `POST /auth/logout` (Deleção de sessão ativa do usuário atual)
*   `POST /auth/refresh` (Geração de novas credenciais via RTR)

---

## 🛡️ 5. Conformidade e Checklist de Produção (OWASP & LGPD)

1.  **Data Minimization**: Armazenamos apenas o necessário para a operação (Nome, e-mail, foto optativa e chaves de sessão).
2.  **Rate Limiting**: Configurado por padrão no Supabase API Gateway para até 150 requisições por janela de 5 minutos por IP na rota de login.
3.  **Strict Security Headers**: Cabecalhos de proteção como `Content-Security-Policy`, `X-Frame-Options: DENY`, e `Strict-Transport-Security`.
4.  **Row Level Security (RLS)**: Cada linha no PostgreSQL do Supabase é protegida individualmente impedindo vazamento de dados inter-usuários ou violação horizontal de privilégios.
