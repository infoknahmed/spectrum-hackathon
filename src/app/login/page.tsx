"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { XIcon } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate login
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setSuccess(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sidebar via-accent-50 to-background">
      {success ? (
        <motion.div
          className="flex items-center justify-center min-h-screen"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1, transition: { duration: 0.5 } }}
          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
        >
          <div className="text-center text-green-500">
            <motion.XIcon
              className="w-12 h-12 mb-4"
              initial={{ rotate: 0, opacity: 0 }}
              animate={{ rotate: 360, opacity: 1, transition: { duration: 0.5, ease: "linear" } }}
              exit={{ rotate: 360, opacity: 0, transition: { duration: 0.3 } }}
            />
            <p className="text-lg font-medium">Welcome back!</p>
            <p className="text-muted-foreground">You've successfully logged in.</p>
          </div>
        </motion.div>
      ) : (
        <Card className="w-full max-w-md p-8">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Sign in</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              {/* Email Input */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                  Email address
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={cn(
                    "w-full",
                    "data-[state=focus]:outline-none data-[state=focus]:ring-2 data-[state=focus]:ring-emerald-500/40",
                    "transition-colors"
                  )}
                />
              </div>

              {/* Password Input */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(
                    "w-full",
                    "data-[state=focus]:outline-none data-[state=focus]:ring-2 data-[state=focus]:ring-emerald-500/40",
                    "transition-colors"
                  )}
                />
              </div>

              {/* Remember me */}
              <div className="flex items-center gap-2">
                <Input
                  type="checkbox"
                  className="rounded border border-current bg-transparent py-1 px-1 cursor-pointer"
                />
                <span className="text-sm text-muted-foreground">Remember me</span>
              </div>

              {/* Action button */}
              <Button
                type="submit"
                className="w-full py-3 px-4 rounded-md font-medium text-background transition-all hover:bg-emerald-600/90"
              >
                Sign in
              </Button>
            </form>
          </CardContent>

          <CardFooter className="text-center text-sm">
            <a
              href="#"
              className="underline underline-offset-2 text-muted-foreground hover:text-foreground"
            >
              Forgot password?
            </a>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}