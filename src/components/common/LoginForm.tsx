"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Coffee } from "lucide-react";
import { homeFor } from "@/lib/nav";
import { ROLE_LABEL } from "@/lib/types";
import { useStore } from "@/store/AppStore";

export function LoginForm() {
  const { ready, currentUser, data, login } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (ready && currentUser) router.replace(homeFor(currentUser.role));
  }, [ready, currentUser, router]);

  async function submitLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");
    if (!(await login(username, password))) setError("Sai tên đăng nhập/mật khẩu, hoặc server database chưa sẵn sàng.");
    else setError("");
  }

  function submitPasswordReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("Chưa thể gửi email khôi phục: ứng dụng demo chưa kết nối dịch vụ xác thực.");
  }

  function switchMode(nextMode: "login" | "reset") {
    setMode(nextMode);
    setError("");
    setNotice("");
  }

  return (
    <main className="login-wrap">
      <section className="login-panel">
        <div className="login-brand">
          <span className="brand-mark">
            <Coffee size={19} />
          </span>
          Café Manager
        </div>
        {mode === "login" ? (
          <form className="login-card" onSubmit={submitLogin}>
            <h1 className="login-title">Đăng nhập</h1>
            <p className="login-description">Chào mừng trở lại!</p>
            <div className="field">
              <label htmlFor="login-username">Tên đăng nhập</label>
              <input id="login-username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
            </div>
            <div className="field">
              <label htmlFor="login-password">Mật khẩu</label>
              <input id="login-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            <div className="login-forgot">
              <button className="login-link" type="button" onClick={() => switchMode("reset")}>
                Quên mật khẩu?
              </button>
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            {notice && <div className="login-notice" role="status">{notice}</div>}
            <button className="btn btn-primary btn-block" type="submit">
              Đăng nhập
            </button>

            <div className="login-separator"><span>hoặc</span></div>
            <button
              className="btn btn-google btn-block"
              type="button"
              onClick={() => {
                setError("");
                setNotice("Đăng nhập Google chưa được kết nối trong phiên bản demo.");
              }}
            >
              <span className="google-mark" aria-hidden="true">G</span>
              Tiếp tục với Google
            </button>

            {process.env.NEXT_PUBLIC_DATA_MODE !== "database" && <div className="demo-accounts">
              <div className="strong" style={{ marginBottom: 6 }}>Tài khoản dùng thử (mật khẩu 123456)</div>
              {data.users
                .filter((u) => u.active)
                .map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => {
                      setUsername(u.username);
                      setPassword(u.password);
                      setError("");
                      setNotice("");
                    }}
                  >
                    <span>{u.username}</span>
                    <span className="muted">{ROLE_LABEL[u.role]}</span>
                  </button>
                ))}
            </div>}
          </form>
        ) : (
          <form className="login-card" onSubmit={submitPasswordReset}>
            <h1 className="login-title">Quên mật khẩu</h1>
            <p className="login-description">
              Nhập email để nhận hướng dẫn đặt lại mật khẩu.
            </p>
            <div className="field">
              <label htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                autoComplete="email"
                required
              />
            </div>
            {notice && <div className="login-notice" role="status">{notice}</div>}
            <button className="btn btn-primary btn-block" type="submit">
              Gửi hướng dẫn đặt lại mật khẩu
            </button>
            <button className="login-link login-back" type="button" onClick={() => switchMode("login")}>
              Quay lại đăng nhập
            </button>
          </form>
        )}
      </section>
      <small className="login-copyright">© Café Manager</small>
    </main>
  );
}
