import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { v2 as cloudinary } from "cloudinary";
import { auth, db, firebaseEnabled } from "../firebase-config.js";

export type Role = "customer" | "seller" | "admin";
export type CollectionName =
  | "products"
  | "orders"
  | "vendors"
  | "refunds"
  | "promotions"
  | "walletTransactions"
  | "users"
  | "favorites"
  | "reviews"
  | "messages"
  | "savedItems"
  | "notifications";

export type UserData = {
  email: string;
  role: Role;
  displayName?: string;
  sellerName?: string;
  phone?: string;
  verificationStatus?: "not_submitted" | "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt?: any;
};

export async function signIn(email: string, password: string) {
  if (!auth) return null;
  return signInWithEmailAndPassword(auth, email, password);
}

export async function register(email: string, password: string, role: Role) {
  if (!auth || !db) return null;
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", credential.user.uid), {
    email,
    role,
    ...(role === "seller" ? { verificationStatus: "not_submitted" } : {}),
    createdAt: serverTimestamp(),
  });
  return credential;
}

export async function getUserRole(user: User): Promise<Role> {
  if (!db) return "customer";
  const snapshot = await getDoc(doc(db, "users", user.uid));
  const role = snapshot.data()?.role;
  return role === "admin" || role === "seller" ? role : "customer";
}

export async function getUserData(user: User): Promise<UserData | null> {
  if (!db) return null;
  try {
    const snapshot = await getDoc(doc(db, "users", user.uid));
    if (snapshot.exists()) {
      return snapshot.data() as UserData;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
}

export async function updateUserData(uid: string, data: Partial<UserData>) {
  if (!db) return;
  try {
    await updateDoc(doc(db, "users", uid), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating user data:", error);
    throw error;
  }
}

export async function logOut() {
  if (auth) await signOut(auth);
}

export async function resetPassword(email: string) {
  if (!auth) return null;
  try {
    await sendPasswordResetEmail(auth, email);
    return true;
  } catch (error) {
    console.error("Error sending password reset email:", error);
    throw error;
  }
}

export function watchAuth(callback: (user: User | null) => void): Unsubscribe {
  return auth ? onAuthStateChanged(auth, callback) : () => undefined;
}

export function subscribeToCollection<T extends { id: string }>(
  name: CollectionName,
  callback: (items: T[]) => void,
): Unsubscribe {
  if (!db) return () => undefined;
  const ref = query(collection(db, name), orderBy("createdAt", "desc"));
  return onSnapshot(ref, (snapshot) => {
    callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as T));
  });
}

export async function createRecord(name: CollectionName, value: DocumentData) {
  if (!db) return null;
  try {
    return addDoc(collection(db, name), {
      ...value,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(`Error creating record in ${name}:`, error);
    throw error;
  }
}

export async function updateRecord(name: CollectionName, id: string, value: DocumentData) {
  if (!db) return;
  try {
    await updateDoc(doc(db, name, id), {
      ...value,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(`Error updating record ${id} in ${name}:`, error);
    throw error;
  }
}

export async function deleteRecord(name: CollectionName, id: string) {
  if (!db) return;
  try {
    await deleteDoc(doc(db, name, id));
  } catch (error) {
    console.error(`Error deleting record ${id} from ${name}:`, error);
    throw error;
  }
}

export async function uploadMedia(file: File, folder: string): Promise<string | null> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    console.error("Cloudinary configuration missing. Please set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET environment variables.");
    return null;
  }

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();
    if (data.secure_url) {
      return data.secure_url;
    }
    console.error("Cloudinary upload failed:", data);
    return null;
  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    return null;
  }
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>"'&]/g, "");
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePhone(phone: string): boolean {
  const phoneRegex = /^\+?[0-9]{10,15}$/;
  return phoneRegex.test(phone.replace(/\s/g, ""));
}

export { firebaseEnabled };
