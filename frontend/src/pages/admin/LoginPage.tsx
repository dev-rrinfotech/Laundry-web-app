import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { api, setAuthToken } from "../../api";
import { parseJwt } from "../../auth/token";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";
import bgImage from "../../assets/bgimage.png";
import { FaEye, FaEyeSlash } from 'react-icons/fa';



export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post("/admin/auth/login", {
        username: form.username.trim(),
        password: form.password,
      }, { skipAuth: true });
      const token =
        res.data?.token ?? res.data?.accessToken ?? res.data?.data?.token;
      if (!token) throw new Error("No token in response");
      return { token };
    },
    onSuccess: ({ token }) => {
      const claims = parseJwt(token);
      if (!claims) return setError("Invalid token");
      localStorage.setItem("authToken", token);
      setAuthToken(token);
      navigate("/admin/dashboard");
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || e?.message || "Login failed";
      setError(msg);
    },
  });

  const disabled = loginMutation.isPending || !form.username || !form.password;
return (
  <div className="min-h-screen w-screen flex items-center justify-center bg-cover bg-center overflow-hidden"
  style={{ backgroundImage: `url(${bgImage})` }}>
  <div className="flex flex-col place-items-center-safe w- max-w-md p-6 bg-white rounded-2xl shadow-md">
    
    {/* Logo */}
    <div className="flex justify-center mb-2">
      <img
        src={logo}
        alt="Store Logo"
        className="w-[192px] h-32 object-contain"
      />
    </div>

    <main className="flex-1 flex items-center justify-center w-full">
      <div className="w-full max-w-md px-24">
        <h1 className="text-4xl font-semibold text-blue-950 mb-4">
          Store Login
        </h1>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            loginMutation.mutate();
          }}
          className="space-y-6"
        >
          {/* Username */}
          <div>

            <div className="flex justify-center">
              <div className="relative">
              <input
              className="w-96 h-10 rounded-md border border-gray-300 bg-white text-gray-900 px-4 outline-none focus:border-gray-400 focus:ring-0"
              
                id="username"
                value={form.username}
                onChange={(e) =>
                  setForm((s) => ({ ...s, username: e.target.value }))
                }
                placeholder="Username"
                autoComplete="username"
                
              />
            </div>
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex justify-center">
              <div className="relative">
                <input
                className="w-96 h-10 rounded-md border border-gray-300 bg-white px-4 text-gray-900 outline-none focus:border-gray-400 focus:ring-0"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, password: e.target.value }))
                  }
                  placeholder="Password"
                  autoComplete="current-password"
                  
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-0 flex items-center px-2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? (
                    <FaEyeSlash className="h-5 w-5" />
                  ) : (
                    <FaEye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Remember me */}
          <div className="flex justify-center">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-0"
                defaultChecked
              />
              Remember me
            </label>
          </div>

          {/* Submit button */}
          <div className="flex justify-center">
            <div className="relative">          
            <motion.button
              whileHover={{ scale: disabled ? 1 : 1.02 }}
              whileTap={{ scale: disabled ? 1 : 0.98 }}
              type="submit"
              disabled={disabled}
              className={`w-96 h-10 rounded-full text-sm text-white font-medium transition ${
                disabled
                  ? "bg-blue-300 cursor-not-allowed"
                  : "bg-blue-800 hover:bg-blue-700"
              }`}
            >
              {loginMutation.isPending ? "Logging in..." : "Log in"}
            </motion.button>
            </div>
            </div>
         

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 text-center"
            >
              {error}
            </motion.div>
          )}
        </form>

      </div>
    </main>
            <div className="flex justify-center">
          <div className="relative">
        <p className="text-sm font-bold text-center text-gray-500 ">
            Manage all your laundry operations effortlessly — everything you need, in one place
        </p>
      </div>
      </div>
  </div>
   </div>

)};
