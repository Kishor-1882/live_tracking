"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Check, MapPin } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Authenticate with Firebase Auth
      console.log("Signing in with email and password...");
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log("User signed in:", user.uid, user.email);

      // 2. Check if the user is an admin in Firestore
      console.log("Checking admin status for email:", user.email);
      const adminsRef = collection(db, "admins");
      const q = query(adminsRef, where("emailId", "==", user.email));
      const querySnapshot = await getDocs(q);
      console.log("Admin query snapshot size:", querySnapshot.size);

      if (querySnapshot.empty) {
        // Not an admin
        console.log("Not an admin, signing out.");
        await auth.signOut();
        setError("Access Denied. You are not authorized as an admin.");
        setLoading(false);
        return;
      }

      // Valid admin
      console.log("Admin valid. Navigating to /dashboard.");
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Login error:", err);
      
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError("Incorrect email and password");
      } else {
        setError(err.message || "Failed to sign in. Please check your credentials.");
      }
      
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-white font-sans text-gray-800">
      {/* Left Panel */}
      <div className="relative hidden w-1/2 flex-col items-center justify-center p-8 lg:flex rounded-r-3xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.1)] z-10 m-4 ml-4 mr-0">
        <div className="absolute inset-0 z-0">
          <Image
            src="/assets/sign_up.jpg"
            alt="Background"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-blue-600/20 mix-blend-multiply"></div>
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-8">
            {/* The laptop with map pin icon is a bit tricky, relying on Group.png if it is that icon */}
            <Image
              src="/assets/logo.png"
              alt="Live Tracker Icon"
              width={150}
              height={150}
              className="object-contain"
            />
          </div>

          <div className="text-center">
            <h1 className="mb-2 text-4xl font-bold text-white drop-shadow-md">
              Welcome to Live Tracker
            </h1>
            <p className="text-xl text-white drop-shadow-md">
              Track Live, Move Smart!
            </p>
          </div>
        </div>

        <div className="absolute bottom-10 z-10 flex w-full justify-center gap-8 px-10">
          <div className="flex h-16 w-32 items-center justify-center rounded-sm bg-white p-2 shadow-md">
            <Image
              src="/assets/velsoft.png"
              alt="Vel Soft"
              width={100}
              height={40}
              className="object-contain"
            />
          </div>
          <div className="flex h-16 w-32 items-center justify-center rounded-sm bg-white p-2 shadow-md">
            <Image
              src="/assets/mgm.png"
              alt="MGM"
              width={100}
              height={40}
              className="object-contain"
            />
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex w-full flex-col items-center justify-center p-8 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <div className="mb-4 inline-flex items-center justify-center border-b-2 border-blue-600 pb-1">
              <div className="flex h-10 w-12 items-center justify-center bg-blue-600 text-white rounded-t-md">
                <MapPin className="h-6 w-6" fill="white" stroke="white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-blue-500">Sign In</h2>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Email Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700" htmlFor="email">
                Email Id
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white rounded-md border border-gray-300 p-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700" htmlFor="password">
                  Password
                </label>
                <a href="#" className="text-xs text-gray-400 hover:text-gray-600 hover:underline">
                  Forgot Password?
                </a>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white rounded-md border border-gray-300 p-2.5 pr-10 text-sm text-gray-900 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Password Strength UI (Matching the image) */}
            <div className="flex flex-col gap-2 mt-2">
              <p className="text-sm text-gray-700">
                Password Strength : <span className="text-red-500">Weak</span>
              </p>
              <ul className="flex flex-col gap-2 text-xs">
                <li className="flex items-start gap-2 text-gray-600">
                  <Check className="h-4 w-4 text-blue-400 mt-0.5 shrink-0" />
                  <span>Cannot contain your name or email<br />address</span>
                </li>
                <li className="flex items-center gap-2 text-gray-400">
                  <Check className="h-4 w-4 text-gray-300" />
                  <span>At least 8 characters</span>
                </li>
                <li className="flex items-center gap-2 text-gray-400">
                  <Check className="h-4 w-4 text-gray-300" />
                  <span>Contains a number or symbol</span>
                </li>
              </ul>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-md bg-[#4154F1] py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-70 transition-colors"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Bottom Text */}
          <div className="mt-16 text-center text-xs text-gray-400">
            <p>By signing up to create an account I accept Company's</p>
            <p className="text-gray-600">Terms of use & Privacy Policy</p>
          </div>
        </div>
      </div>
    </div>
  );
}
