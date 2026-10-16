import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users, type User } from "../db/schema";

const JWT_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "koperasi-dinkes-pos-secret-offline-key-2026"
);
const COOKIE_NAME = "koperasi_session";

export interface SessionPayload {
  userId: number;
  username: string;
  nama: string;
  role: "kasir" | "admin_gudang" | "bendahara" | "pengurus" | "superadmin";
}

// Otentikasi username dan password
export async function authenticateUser(
  username: string,
  plainPassword: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  const [user] = db
    .select()
    .from(users)
    .where(eq(users.username, username.trim().toLowerCase()))
    .limit(1)
    .all();

  if (!user) {
    return { success: false, error: "Username tidak ditemukan" };
  }

  if (user.isActive !== 1) {
    return { success: false, error: "Akun pengguna tidak aktif" };
  }

  const isValidPassword = await bcrypt.compare(plainPassword, user.passwordHash);
  if (!isValidPassword) {
    return { success: false, error: "Kata sandi salah" };
  }

  return { success: true, user };
}

// Buat JWT token dan set ke cookie
export async function createSession(user: User): Promise<string> {
  const payload: SessionPayload = {
    userId: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role as SessionPayload["role"],
  };

  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 jam
  });

  return token;
}

// Dapatkan sesi saat ini
export async function getCurrentUser(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

// Hapus sesi / logout
export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// Helper otorisasi peran
export function hasRole(
  userRole: string,
  allowedRoles: Array<"kasir" | "admin_gudang" | "bendahara" | "pengurus" | "superadmin">
): boolean {
  if (userRole === "superadmin") return true;
  return allowedRoles.includes(userRole as SessionPayload["role"]);
}
