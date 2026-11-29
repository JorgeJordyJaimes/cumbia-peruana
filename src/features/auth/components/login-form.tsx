"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useNativeValidation } from "../hooks/use-native-validation";
import {
  Lock,
  Mail,
  Disc3,
  ArrowRight,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  useNativeValidation(formRef);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage("Credenciales incorrectas. Verifica correo y contraseña.");
        setLoading(false);
        return;
      }

      if (data.user) {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setErrorMessage("Error de conexión con el servidor de autenticación.");
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-[#1F1305] bg-white p-8 sm:p-10 w-full max-w-md mx-auto shadow-[8px_8px_0px_#1F1305]">
      <div className="text-center space-y-2 mb-8">
        <div className="mx-auto h-12 w-12 border-2 border-[#1F1305] bg-[#F1730C] flex items-center justify-center shadow-[3px_3px_0px_#1F1305] mb-4">
          <Disc3 className="h-7 w-7 text-[#1F1305]" aria-hidden="true" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black font-cooper text-[#1F1305] tracking-tight">
          Acceso Administrativo
        </h2>
        <p className="font-mono text-xs text-[#5A5245] font-bold">
          Kumbia Sound // Gestión de Catálogo &amp; Multimedia
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 border-2 border-[#1F1305] bg-[#FEE2E2] p-3.5 flex items-center gap-3 text-[#991B1B] text-xs font-mono font-bold shadow-[2px_2px_0px_#1F1305]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#991B1B]" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" aria-busy={loading}>
        <p className="font-mono text-[11px] text-[#5A5245]">
          <span aria-hidden="true">*</span> Campos obligatorios.
        </p>

        <div className="auth-field">
          <label
            htmlFor="login-email"
            className="block font-mono text-xs text-[#5A5245] font-bold uppercase tracking-wider"
          >
            Correo Electrónico <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A5245]"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="next"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              data-error="login-email-error"
              className="auth-input w-full border-2 border-[#1F1305] bg-[#FAF8F5] py-3 pl-10 pr-4 text-base text-[#1F1305] placeholder-[#5A5245] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#E80000] transition-all font-mono"
            />
          </div>
          <div id="login-email-error" className="auth-error font-mono">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <span className="sr-only">Error: </span>
              Introduce un correo válido en formato correo@ejemplo.com.
            </span>
          </div>
        </div>

        <div className="auth-field">
          <label
            htmlFor="login-password"
            className="block font-mono text-xs text-[#5A5245] font-bold uppercase tracking-wider"
          >
            Contraseña Maestra <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A5245]"
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              enterKeyHint="done"
              placeholder="••••••••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              data-error="login-password-error"
              className="auth-input w-full border-2 border-[#1F1305] bg-[#FAF8F5] py-3 pl-10 pr-12 text-base text-[#1F1305] placeholder-[#5A5245] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#E80000] transition-all font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute right-0.5 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-[#1F1305] bg-white text-[#1F1305] hover:bg-[#EDE0D0] focus:outline-none focus:ring-2 focus:ring-[#E80000]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <div id="login-password-error" className="auth-error font-mono">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <span className="sr-only">Error: </span>
              Introduce tu contraseña.
            </span>
          </div>
        </div>

        <div className="text-right">
          <Link
            href="/admin/forgot-password"
            className="font-mono text-[11px] font-bold text-[#5A5245] underline underline-offset-2 hover:text-[#E80000] transition-colors"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-6 min-h-12 border-2 border-[#1F1305] bg-[#E80000] py-3 px-4 font-mono text-xs font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#1F1305] hover:bg-[#1F1305] transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
              <span>Verificando Credenciales...</span>
            </>
          ) : (
            <>
              <span>Iniciar Sesión</span>
              <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
