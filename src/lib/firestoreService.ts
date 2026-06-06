import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc,
  DocumentData
} from "firebase/firestore";
import { app, auth } from "./firebaseAuth";
import { Lead, UserProfile } from "../types";

// Initialize Firestore
export const db = getFirestore(app);

// Skill Compliant Error Handlers
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };

  const isOffline = errInfo.error.toLowerCase().includes("offline") || 
                    errInfo.error.toLowerCase().includes("unreachable") ||
                    errInfo.error.toLowerCase().includes("network-request-failed") ||
                    errInfo.error.toLowerCase().includes("unavailable");

  if (isOffline) {
    console.warn('Firestore info (offline handle): ', JSON.stringify(errInfo));
    return; // Gracefully swallow offline/network transient errors to support fully functional offline cached mode
  }

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to recursively remove all 'undefined' properties to prevent Firestore serialization crashes
export function cleanUndefined<T>(obj: T): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item));
  }
  if (typeof obj === "object") {
    const cleaned: Record<string, any> = {};
    for (const key of Object.keys(obj as any)) {
      const val = (obj as any)[key];
      if (val !== undefined) {
        cleaned[key] = cleanUndefined(val);
      }
    }
    return cleaned;
  }
  return obj;
}

// 1. Leads Operations
export async function saveLeadToFirestore(lead: Lead): Promise<void> {
  const path = `leads/${lead.id}`;
  try {
    const leadRef = doc(db, "leads", lead.id);
    await setDoc(leadRef, cleanUndefined(lead));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteLeadFromFirestore(leadId: string): Promise<void> {
  const path = `leads/${leadId}`;
  try {
    const leadRef = doc(db, "leads", leadId);
    await deleteDoc(leadRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadLeadsFromFirestore(): Promise<Lead[]> {
  const path = "leads";
  try {
    const leadsRef = collection(db, "leads");
    const querySnapshot = await getDocs(leadsRef);
    const leadsList: Lead[] = [];
    querySnapshot.forEach((doc) => {
      leadsList.push(doc.data() as Lead);
    });
    return leadsList;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

// 2. User Profiles Operations
export async function saveUserProfileToFirestore(user: UserProfile): Promise<void> {
  const path = `users/${user.id}`;
  try {
    const userRef = doc(db, "users", user.id);
    await setDoc(userRef, cleanUndefined(user));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUsersFromFirestore(): Promise<UserProfile[]> {
  const path = "users";
  try {
    const usersRef = collection(db, "users");
    const querySnapshot = await getDocs(usersRef);
    const usersList: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      usersList.push(doc.data() as UserProfile);
    });
    return usersList;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

// 3. System Configuration Operations
interface SystemConfig {
  spreadsheetUrl?: string;
  autoRefreshInterval?: number;
  lastSyncTime?: string;
}

export async function saveSystemConfigToFirestore(config: SystemConfig): Promise<void> {
  const path = "config/global";
  try {
    const configRef = doc(db, "config", "global");
    await setDoc(configRef, cleanUndefined(config), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadSystemConfigFromFirestore(): Promise<SystemConfig | null> {
  const path = "config/global";
  try {
    const configRef = doc(db, "config", "global");
    const docSnap = await getDoc(configRef);
    if (docSnap.exists()) {
      return docSnap.data() as SystemConfig;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}
