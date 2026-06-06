export enum VisitStatus {
  AGENDADA = "Agendada",
  PENDENTE = "Pendente",
  REALIZADA = "Realizada"
}

export enum UserRole {
  ADMIN = "admin",
  USER = "user"
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl: string;
  phone?: string;
  role: UserRole;
  password?: string;
  storeName?: string;
}

export interface Lead {
  id: string; // combination of sheetName_storeName_rowIndex
  storeName: string;
  name: string;
  link?: string;
  eventNo: string;
  date: string; // Format: YYYY-MM-DD
  status: VisitStatus;
  
  // Spreadsheet coordinate mapping for bidirection sync
  sheetName: string;
  rowIndex: number;
  colIndex: number; // Column index of 'Nome'
}

export interface Store {
  name: string;
  leadsCount: number;
  scheduledCount: number;
  pendingCount: number;
  completedCount: number;
}

export interface NotificationItem {
  id: string;
  leadId: string;
  leadName: string;
  storeName: string;
  visitDate: string;
  type: "7_days" | "3_days" | "1_day" | "today";
  sentAt: string;
  read: boolean;
  status: VisitStatus;
}

export interface SpreadsheetConfig {
  id: string;
  url: string;
  name: string;
}
