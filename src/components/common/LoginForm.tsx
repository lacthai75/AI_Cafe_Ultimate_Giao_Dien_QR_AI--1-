"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Coffee, Phone, Sparkles } from "lucide-react";
import { uid } from "@/lib/format";
import { homeFor } from "@/lib/nav";
import { ROLE_LABEL } from "@/lib/types";
import { useStore } from "@/store/AppStore";

export function LoginForm() {
  const { ready, currentUser, data, login, upsert } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset" | "phone" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerUsername, setRegisterUsername] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isDemo = process.env.NEXT_PUBLIC_DATA_MODE !== "database";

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

  function submitPhoneLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("Đăng nhập bằng OTP chưa được kết nối. Hiện bạn có thể đăng nhập bằng tài khoản và mật khẩu.");
  }

  function submitRegistration(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!isDemo) {
      setError("Đăng ký công khai chưa được bật cho chế độ database. Vui lòng liên hệ chủ quán.");
      return;
    }
    if (!ready) {
      setError("Ứng dụng đang tải dữ liệu. Vui lòng thử lại sau giây lát.");
      return;
    }

    const name = registerName.trim();
    const normalizedUsername = registerUsername.trim().toLowerCase();
    if (!name) {
      setError("Vui lòng nhập họ tên.");
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(normalizedUsername)) {
      setError("Tên đăng nhập cần dài 3–32 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.");
      return;
    }
    if (data.users.some((user) => user.username.toLowerCase() === normalizedUsername)) {
      setError("Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.");
      return;
    }
    if (registerPassword.length < 8) {
      setError("Mật khẩu cần có ít nhất 8 ký tự.");
      return;
    }
    if (registerPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }

    upsert("users", {
      id: uid("user"),
      name,
      username: normalizedUsername,
      password: registerPassword,
      role: "cashier",
      active: true,
    });
    setUsername(normalizedUsername);
    setPassword("");
    setRegisterPassword("");
    setConfirmPassword("");
    setMode("login");
    setNotice("Đăng ký thành công. Tài khoản Thu ngân chỉ được lưu trên trình duyệt này; hãy nhập mật khẩu để đăng nhập.");
  }

  function showProviderNotice(provider: string) {
    setError("");
    setNotice(`${provider} chưa được kết nối trong phiên bản này. Vui lòng đăng nhập bằng tài khoản và mật khẩu.`);
  }

  function switchMode(nextMode: "login" | "reset" | "phone" | "register") {
    setMode(nextMode);
    setError("");
    setNotice("");
  }

  return (
    <main className="login-wrap">
      <div className="login-shell">
        <section className="login-story">
          <div className="login-brand">
            <span className="brand-mark"><Coffee size={20} /></span>
            <span className="login-brand-copy"><strong>AURA CAFÉ</strong><small>CAFE MANAGEMENT</small></span>
          </div>
          <div className="login-story-copy">
            <span className="login-eyebrow"><Sparkles size={14} /> WORK SMARTER, SERVE BETTER</span>
            <h2>Quản lý quán,<br /><em>nhẹ nhàng hơn.</em></h2>
            <p>Doanh thu, đơn hàng và đội ngũ của bạn — gọn gàng trong một nơi.</p>
          </div>
          <div className="login-art" aria-hidden="true">
            <div className="login-art-orbit login-art-orbit-one" />
            <div className="login-art-orbit login-art-orbit-two" />
            <span className="login-art-bean login-art-bean-one" />
            <span className="login-art-bean login-art-bean-two" />
            <div className="login-cup-art"><Coffee size={76} strokeWidth={1.35} /></div>
            <span className="login-art-caption">FRESHLY BREWED · DAILY</span>
          </div>
          <div className="login-story-footer"><span>Đơn giản hoá vận hành mỗi ngày</span><span>AURA CAFÉ · EST. 2026</span></div>
        </section>

        <section className="login-panel">
          <div className="login-topline"><span className="login-status-dot" /> KHU VỰC ĐĂNG NHẬP</div>
          {mode === "login" ? (
            <div className="login-card">
              <h1 className="login-title">Chào mừng trở lại</h1>
              <p className="login-description">Đăng nhập để tiếp tục quản lý quán của bạn.</p>
              <form className="login-form" onSubmit={submitLogin}>
                <div className="field">
                  <label htmlFor="login-username">Tên đăng nhập</label>
                  <input id="login-username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" required />
                </div>
                <div className="field">
                  <label htmlFor="login-password">Mật khẩu</label>
                  <input id="login-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                </div>
                <div className="login-forgot">
                  <button className="login-link" type="button" onClick={() => switchMode("reset")}>Quên mật khẩu?</button>
                </div>
                {error && <div className="error" role="alert">{error}</div>}
                {notice && <div className="login-notice" role="status">{notice}</div>}
                <button className="btn btn-primary btn-block login-submit" type="submit">Đăng nhập <ArrowRight size={17} /></button>
              </form>

              <div className="login-separator"><span>hoặc tiếp tục với</span></div>
              <div className="login-provider-row">
                <button className="login-provider" type="button" onClick={() => showProviderNotice("Google")}><span className="google-mark" aria-hidden="true">G</span>Google</button>
                <button className="login-provider" type="button" onClick={() => showProviderNotice("Facebook")}><span className="facebook-mark" aria-hidden="true">f</span>Facebook</button>
              </div>
              <button className="login-phone-button" type="button" onClick={() => switchMode("phone")}><Phone size={16} /> Đăng nhập bằng số điện thoại <ArrowRight size={15} /></button>

              {isDemo && <div className="login-register-cta">
                <span>Chưa có tài khoản?</span>
                <button className="login-link" type="button" onClick={() => switchMode("register")}>Đăng ký</button>
              </div>}

              {isDemo && <details className="demo-accounts">
                <summary><span>Tài khoản dùng thử</span><span className="demo-accounts-hint">Mật khẩu: 123456</span></summary>
                <div className="demo-accounts-list">
                  {data.users.filter((user) => user.active).map((user) => (
                    <button type="button" key={user.id} onClick={() => { setUsername(user.username); setPassword(user.password); setError(""); setNotice(""); }}>
                      <span>{user.username}</span><span className="muted">{ROLE_LABEL[user.role]}</span>
                    </button>
                  ))}
                </div>
              </details>}
            </div>
          ) : mode === "register" ? (
            <form className="login-card" onSubmit={submitRegistration}>
              <button className="login-back-link" type="button" onClick={() => switchMode("login")}><ArrowLeft size={16} /> Quay lại đăng nhập</button>
              <div className="login-mode-icon"><Coffee size={22} /></div>
              <h1 className="login-title">Tạo tài khoản</h1>
              <p className="login-description">Đăng ký tài khoản dùng thử để bắt đầu sử dụng AURA CAFÉ.</p>
              <div className="field">
                <label htmlFor="register-name">Họ và tên</label>
                <input id="register-name" className="input" value={registerName} onChange={(e) => setRegisterName(e.target.value)} autoComplete="name" autoFocus required />
              </div>
              <div className="field">
                <label htmlFor="register-username">Tên đăng nhập</label>
                <input id="register-username" className="input" value={registerUsername} onChange={(e) => setRegisterUsername(e.target.value)} autoComplete="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" required />
              </div>
              <div className="field">
                <label htmlFor="register-password">Mật khẩu</label>
                <input id="register-password" className="input" type="password" value={registerPassword} onChange={(e) => setRegisterPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required />
              </div>
              <div className="field">
                <label htmlFor="register-confirm-password">Xác nhận mật khẩu</label>
                <input id="register-confirm-password" className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required />
              </div>
              <div className="login-registration-note">Quyền Thu ngân · Dữ liệu chỉ lưu trên trình duyệt hiện tại, không đồng bộ sang thiết bị khác.</div>
              {error && <div className="error" role="alert">{error}</div>}
              <button className="btn btn-primary btn-block login-submit" type="submit">Tạo tài khoản <ArrowRight size={17} /></button>
            </form>
          ) : mode === "phone" ? (
            <form className="login-card" onSubmit={submitPhoneLogin}>
              <button className="login-back-link" type="button" onClick={() => switchMode("login")}><ArrowLeft size={16} /> Quay lại đăng nhập</button>
              <div className="login-mode-icon"><Phone size={22} /></div>
              <h1 className="login-title">Đăng nhập bằng số điện thoại</h1>
              <p className="login-description">Nhập số điện thoại để nhận mã xác minh một lần.</p>
              <div className="field">
                <label htmlFor="login-phone">Số điện thoại</label>
                <input id="login-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus autoComplete="tel" placeholder="+84 90 123 4567" required />
              </div>
              {notice && <div className="login-notice" role="status">{notice}</div>}
              <button className="btn btn-primary btn-block login-submit" type="submit">Gửi mã OTP <ArrowRight size={17} /></button>
              <p className="login-provider-footnote">Xác thực OTP sẽ được bật sau khi kết nối nhà cung cấp.</p>
            </form>
          ) : (
            <form className="login-card" onSubmit={submitPasswordReset}>
              <button className="login-back-link" type="button" onClick={() => switchMode("login")}><ArrowLeft size={16} /> Quay lại đăng nhập</button>
              <div className="login-mode-icon"><Coffee size={22} /></div>
              <h1 className="login-title">Quên mật khẩu?</h1>
              <p className="login-description">Nhập email để nhận hướng dẫn đặt lại mật khẩu.</p>
              <div className="field">
                <label htmlFor="reset-email">Email</label>
                <input id="reset-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus autoComplete="email" required />
              </div>
              {notice && <div className="login-notice" role="status">{notice}</div>}
              <button className="btn btn-primary btn-block login-submit" type="submit">Gửi hướng dẫn <ArrowRight size={17} /></button>
            </form>
          )}
        </section>
      </div>
      <small className="login-copyright">© 2026 AURA CAFÉ · Quản lý quán thông minh</small>
    </main>
  );
}
