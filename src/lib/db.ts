import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where, 
  orderBy 
} from "firebase/firestore";
import { db } from "./firebase";
import { OvertimeRecord, UserProfile } from "../types";

// Get user profile
export async function getUserProfile(email: string): Promise<UserProfile | null> {
  try {
    const docRef = doc(db, "users", email.toLowerCase());
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error("Error getting user profile:", error);
    throw error;
  }
}

// Save user profile
export async function saveUserProfile(profile: UserProfile): Promise<void> {
  try {
    const docRef = doc(db, "users", profile.email.toLowerCase());
    await setDoc(docRef, {
      ...profile,
      email: profile.email.toLowerCase()
    });
  } catch (error) {
    console.error("Error saving user profile:", error);
    throw error;
  }
}

// Check and initialize user profile
export async function createOrUpdateUser(email: string, name: string): Promise<UserProfile | null> {
  try {
    const lowerEmail = email.toLowerCase();
    const existing = await getUserProfile(lowerEmail);
    if (existing) {
      return existing;
    }
    
    // Auto-bootstrap ONLY for specific test-admin 'dmecenv3@gmail.com' for initial setup
    if (lowerEmail === "dmecenv3@gmail.com") {
      const nowString = new Date().toISOString();
      const newProfile: UserProfile = {
        email: lowerEmail,
        name,
        role: "admin",
        active: true,
        createdAt: nowString,
        updatedAt: nowString
      };
      await saveUserProfile(newProfile);
      return newProfile;
    }
    
    // Otherwise, do not automatically create users, they must be pre-registered by admin.
    return null;
  } catch (error) {
    console.error("Error creating or updating user profile:", error);
    throw error;
  }
}

// Check if a duplicate record exists (same user, same date, same projectCode)
export async function checkDuplicateRecord(
  userEmail: string, 
  date: string, 
  projectCode: string,
  excludeId?: string
): Promise<boolean> {
  try {
    const q = query(
      collection(db, "overtimeRecords"),
      where("userEmail", "==", userEmail.toLowerCase()),
      where("date", "==", date),
      where("projectCode", "==", projectCode)
    );
    const snap = await getDocs(q);
    
    if (snap.empty) {
      return false;
    }
    
    if (excludeId) {
      // If updating, check if any duplicate is NOT the current record being edited
      return snap.docs.some(doc => doc.id !== excludeId);
    }
    
    return true;
  } catch (error) {
    console.error("Error checking duplicate record:", error);
    // Be safe, or let firestore security rules pass
    return false;
  }
}

// Add a new overtime record
export async function addOvertimeRecord(record: Omit<OvertimeRecord, "id">): Promise<string> {
  try {
    const normalizedRecord = {
      ...record,
      userEmail: record.userEmail.toLowerCase()
    };
    // Check duplicate first
    const isDuplicate = await checkDuplicateRecord(normalizedRecord.userEmail, normalizedRecord.date, normalizedRecord.projectCode);
    if (isDuplicate) {
      throw new Error("DUPLICATE_RECORD");
    }

    const docRef = await addDoc(collection(db, "overtimeRecords"), normalizedRecord);
    return docRef.id;
  } catch (error) {
    console.error("Error adding overtime record:", error);
    throw error;
  }
}

// Update an overtime record
export async function updateOvertimeRecord(id: string, record: Partial<OvertimeRecord>): Promise<void> {
  try {
    const normalizedRecord = { ...record };
    if (normalizedRecord.userEmail) {
      normalizedRecord.userEmail = normalizedRecord.userEmail.toLowerCase();
    }
    // If updating date or project code, check duplicate
    if (normalizedRecord.userEmail && normalizedRecord.date && normalizedRecord.projectCode) {
      const isDuplicate = await checkDuplicateRecord(normalizedRecord.userEmail, normalizedRecord.date, normalizedRecord.projectCode, id);
      if (isDuplicate) {
        throw new Error("DUPLICATE_RECORD");
      }
    }

    const docRef = doc(db, "overtimeRecords", id);
    await updateDoc(docRef, normalizedRecord as any);
  } catch (error) {
    console.error("Error updating overtime record:", error);
    throw error;
  }
}

// Delete an overtime record
export async function deleteOvertimeRecord(id: string): Promise<void> {
  try {
    const docRef = doc(db, "overtimeRecords", id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting overtime record:", error);
    throw error;
  }
}

// Get overtime records for employee
export async function getOvertimeRecordsForUser(email: string): Promise<OvertimeRecord[]> {
  try {
    const q = query(
      collection(db, "overtimeRecords"),
      where("userEmail", "==", email.toLowerCase()),
      orderBy("date", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as OvertimeRecord[];
  } catch (error) {
    console.error("Error fetching user records:", error);
    // If orderBy complains about missing index, fetch and sort in memory
    try {
      const fallbackQuery = query(
        collection(db, "overtimeRecords"),
        where("userEmail", "==", email.toLowerCase())
      );
      const fallbackSnap = await getDocs(fallbackQuery);
      const records = fallbackSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as OvertimeRecord[];
      return records.sort((a, b) => b.date.localeCompare(a.date));
    } catch (fallbackError) {
      console.error("Fallback fetching user records failed:", fallbackError);
      throw error;
    }
  }
}

// Get all overtime records (for Admin)
export async function getAllOvertimeRecords(): Promise<OvertimeRecord[]> {
  try {
    const q = query(
      collection(db, "overtimeRecords"),
      orderBy("date", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as OvertimeRecord[];
  } catch (error) {
    console.error("Error fetching all records:", error);
    // In memory fallback sorting if index is missing
    try {
      const fallbackSnap = await getDocs(collection(db, "overtimeRecords"));
      const records = fallbackSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as OvertimeRecord[];
      return records.sort((a, b) => b.date.localeCompare(a.date));
    } catch (fallbackError) {
      console.error("Fallback fetching all records failed:", fallbackError);
      throw error;
    }
  }
}

// Get all users in the system
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, "users"));
    return snap.docs.map(doc => doc.data() as UserProfile);
  } catch (error) {
    console.error("Error fetching all users:", error);
    return [];
  }
}
