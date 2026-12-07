import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import LootApp from "./pages/LootApp.jsx";
import Login from "./pages/Login.jsx";
import {
  AuthApiError,
  clearAccessToken,
  login,
  logout,
  refreshSession,
  register,
} from "./services/authApi.js";
import "./styles/global.css";

function Root() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startupMessage, setStartupMessage] = useState("");

  useEffect(() => {
    let active = true;
    refreshSession()
      .then((value) => {
        if (active) setSession(value);
      })
      .catch((error) => {
        if (!active) return;
        if (!(error instanceof AuthApiError) || error.status !== 401) {
          setStartupMessage(
            "Não foi possível validar a sessão. Verifique se a API está disponível.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!session) return undefined;
    const timer = window.setTimeout(
      () => {
        refreshSession()
          .then(setSession)
          .catch(() => {
            clearAccessToken();
            setSession(null);
          });
      },
      14 * 60 * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [session]);

  if (loading) {
    return (
      <main
        className="grid min-h-screen place-items-center bg-[#111216] p-5 text-[#eeeae3]"
        aria-live="polite"
      >
        Validando sessão…
      </main>
    );
  }

  if (!session) {
    return (
      <Login
        startupMessage={startupMessage}
        onLogin={(email, password) => login(email, password).then(setSession)}
        onRegister={(displayName, email, password) =>
          register(displayName, email, password).then(setSession)
        }
      />
    );
  }

  return (
    <LootApp
      user={session.user}
      onLogout={async () => {
        try {
          await logout();
        } finally {
          setSession(null);
        }
      }}
    />
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
