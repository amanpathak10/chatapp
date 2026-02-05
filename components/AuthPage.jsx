"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { MessageCircle } from "lucide-react";

export default function AuthPage({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center bg-gray-100 dark:bg-[#111b21] relative">
      {/* Green Header Strip */}
      <div className="absolute top-0 w-full h-[220px] bg-[#00a884] z-0"></div>

      <div className="z-10 w-full max-w-4xl flex items-center gap-3 px-5 py-5 text-white md:px-0 md:justify-start md:ml-20">
        <MessageCircle className="h-8 w-8 opacity-0" fill="white" />
        <span className="font-semibold opacity-0 tracking-wide text-sm uppercase text-center">A-Chat</span>
      </div>

      <Card className="z-10 w-full max-w-[1000px] h-[70vh] flex overflow-hidden shadow-xl rounded-none md:rounded-lg border-0 bg-white dark:bg-[#111b21] md:flex-row flex-col">
        {/* Left / Top Info Area */}
        <div className="md:w-1/2 p-10 md:p-14 flex flex-col justify-center bg-white dark:bg-[#111b21] relative ">
          <div className="z-10 w-full max-w-4xl flex items-center gap-3 px-5 py-5 text-white justify-center">
            <MessageCircle className="h-8 w-8" fill="white" />
            <span className="font-semibold tracking-wide text-5xl">A-Chat</span>
          </div>

          {/* <h1 className="text-3xl font-light text-gray-700 dark:text-gray-200 mb-8">
               {isLogin ? "Use WhatsApp on your computer" : "Create your account"}
             </h1>
             <ol className="list-decimal pl-5 space-y-4 text-lg text-gray-600 dark:text-gray-300">
               <li>{isLogin ? "Open WhatsApp on your phone" : "Enter your desired username"}</li>
               <li>{isLogin ? "Tap Menu on Android, or Settings on iPhone" : "Choose a strong password"}</li>
               <li>{isLogin ? "Tap Linked devices and then Link a device" : "Enter your full name for display"}</li>
               <li>{isLogin ? "Point your phone to this screen to capture the code" : "Click Sign Up to start chatting"}</li>
             </ol> */}
          <img className="absolute bottom-0 left-0 right-0  hidden md:block" src="chat2.png" alt="chat" />

        </div>

        {/* Right / Bottom Form Area */}
        <div className="md:w-1/2 p-10 md:p-14 flex flex-col justify-center items-center bg-white dark:bg-[#111b21] border-l border-gray-100 dark:border-gray-800">
          <CardTitle className="mb-6 text-2xl font-light text-center w-full">
            {isLogin ? "Login" : "Sign Up"}
          </CardTitle>

          <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase">Full Name</label>
                <Input
                  name="fullName"
                  placeholder="Aman Pathak"
                  value={formData.fullName}
                  onChange={handleChange}
                  required={!isLogin}
                  className="bg-gray-50 border-gray-200 focus:border-[#00a884] focus:ring-0 rounded-none border-0 border-b-2 px-0 shadow-none"
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Username</label>
              <Input
                name="username"
                placeholder="amanpathak"
                value={formData.username}
                onChange={handleChange}
                required
                className="bg-transparent border-gray-200 focus:border-[#00a884] focus:ring-0 rounded-none border-0 border-b-2 px-0 shadow-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Password</label>
              <Input
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
                className="bg-transparent border-gray-200 focus:border-[#00a884] focus:ring-0 rounded-none border-0 border-b-2 px-0 shadow-none"
              />
            </div>

            {error && <p className="text-sm text-red-500 text-center pt-2">{error}</p>}

            <Button type="submit" className="w-full mt-6 bg-[#00a884] hover:bg-[#008f6f] rounded-full" disabled={loading}>
              {loading ? "Please wait..." : (isLogin ? "Login" : "Sign Up")}
            </Button>
            <div className="mt-8 text-primary font-medium hover:underline cursor-pointer text-right" onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? "Need an account? Sign up" : "Already have an account? Login"}
            </div>

          </form>
          
        </div>
      </Card>
   

    </div>
  );
}