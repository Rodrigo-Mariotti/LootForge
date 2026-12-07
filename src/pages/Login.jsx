import React, { useState } from "react";

const control =
  "min-h-11 rounded-md border border-[#44434a] px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dcad6b]";

export default function Login({ onLogin, onRegister, startupMessage = "" }) {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    try {
      if (registering) {
        if (new TextEncoder().encode(password).length > 1024) {
          setMessage("A senha deve conter no máximo 1024 bytes.");
          return;
        }
        await onRegister(form.get("displayName"), form.get("email"), password);
      } else {
        await onLogin(form.get("email"), password);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível autenticar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#111216] p-5 font-sans text-[#eeeae3]">
      <section
        aria-labelledby="login-title"
        className="w-full max-w-md rounded-xl border border-[#303035] bg-[#191a1f] p-6 sm:p-9"
      >
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg border border-[#745832] bg-[#2b231a] text-[#dcad6b]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 0v10m9-5-9 5-9-5m9 5v10M3 17l9-5 9 5" />
            </svg>
          </div>
          <span className="font-display text-xl font-semibold">
            LootForge <span className="text-sm text-[#dcad6b]">5.5e</span>
          </span>
        </div>
        <h1 id="login-title" className="font-display text-2xl">
          Entrar na mesa
        </h1>
        <p className="mt-2 text-sm text-[#b9b8bf]">
          {registering
            ? "Crie uma conta de jogador para entrar na mesa."
            : "Entre para acessar a mesa de jogo."}
        </p>
        <form className="mt-6 space-y-4" onChange={() => setMessage("")} onSubmit={submit}>
          {registering && (
            <label className="block space-y-2 text-sm">
              <span>Nome de exibição</span>
              <input
                name="displayName"
                required
                maxLength={100}
                autoComplete="name"
                className={`${control} block w-full bg-[#141519]`}
              />
            </label>
          )}
          <label className="block space-y-2 text-sm">
            <span>E-mail</span>
            <input
              name="email"
              required
              type="email"
              autoComplete="username"
              placeholder="voce@exemplo.com"
              maxLength={255}
              className={`${control} block w-full bg-[#141519]`}
            />
          </label>
          <div className="space-y-2">
            <label htmlFor="login-password" className="text-sm">
              Senha
            </label>
            <div className="flex gap-2">
              <input
                id="login-password"
                name="password"
                required
                minLength={registering ? 12 : undefined}
                maxLength={1024}
                type={visible ? "text" : "password"}
                autoComplete={registering ? "new-password" : "current-password"}
                className={`${control} min-w-0 flex-1 bg-[#141519]`}
              />
              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-controls="login-password"
                className={`${control} hover:bg-[#26272d]`}
              >
                {visible ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className={`${control} w-full border-transparent bg-[#dcad6b] font-semibold text-[#21180d] hover:bg-[#ebbd7e] disabled:cursor-wait disabled:opacity-60`}
          >
            {busy ? "Aguarde…" : registering ? "Criar conta" : "Entrar"}
          </button>
          {startupMessage && (
            <p
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm"
            >
              {startupMessage}
            </p>
          )}
          {message && (
            <p
              role="alert"
              className="rounded-md border border-[#745832] bg-[#2b231a] p-3 text-sm"
            >
              {message}
            </p>
          )}
        </form>
        <div className="mt-6 border-t border-[#303035] pt-4 text-sm text-[#b9b8bf]">
          <p>{registering ? "Já possui uma conta?" : "Ainda não tem uma conta de jogador?"}</p>
          <button
            type="button"
            className="mt-1 inline-flex min-h-11 items-center rounded text-[#dcad6b] underline underline-offset-4 focus-visible:outline-2"
            disabled={busy}
            onClick={() => {
              setRegistering((value) => !value);
              setMessage("");
            }}
          >
            {registering ? "Voltar para entrar" : "Criar conta de jogador"}
          </button>
        </div>
      </section>
    </main>
  );
}
