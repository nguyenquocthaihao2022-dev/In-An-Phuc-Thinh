import { Supabase as sb } from "./supabase.js";

const $ = (s) => document.querySelector(s),
  tabs = document.querySelectorAll("[data-mode]");
let mode = "in";
const up_fields = ["user_name", "phonenumber", "address"];
const say = (t, cls = "") => {
  $("#msg").textContent = t;
  $("#msg").className = cls;
};
const vi = (m) =>
  /invalid login/i.test(m)
    ? "Email hoặc mật khẩu không đúng."
    : /already/i.test(m)
      ? "Email này đã được đăng ký."
      : /password/i.test(m)
        ? "Mật khẩu cần tối thiểu 6 ký tự."
        : m;

document.getElementById("show-password").onchange = (e) => {
  const passwordInput = document.getElementById("pass");
  passwordInput.type = e.target.checked ? "text" : "password";
};

tabs.forEach(
  (b) =>
  (b.onclick = () => {
    mode = b.dataset.mode;
    tabs.forEach((x) => x.classList.toggle("on", x === b));
    $("#go").textContent = mode === "in" ? "Đăng nhập" : "Tạo tài khoản";
    mode === "up" ? up_fields.forEach((f) => {$(`#${f}`).hidden = false, $(`#${f} input`).required = true})
      : up_fields.forEach((f) => {$(`#${f}`).hidden = true, $(`#${f} input`).required = false});
    say("");
  }),
);

$("#auth-form").onsubmit = async (e) => {
  e.preventDefault();

  const submitBtn = e.target.querySelector('[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const { email, password } = Object.fromEntries(new FormData(e.target));

    // Nếu email chưa tồn tại hoặc đang ở chế độ đăng nhập -> Chạy tiếp luồng cũ
    const { data, error } = await (mode === "in"
      ? sb.auth.signInWithPassword({ email, password })
      : sb.auth.signUp({ email, password }));
    if (mode === "up") {
      const formData = new FormData(e.target);
      const { name, phone, address } = Object.fromEntries(formData);
      const picture = ""; // Set a default value or get from formData if available
      await sb.from('profiles').upsert({
        id: data.user?.id, name: name, phone: phone, address: address, picture, updated_at: new Date().toISOString(),
      });
      if (data.user?.identities?.length === 0)
        return say(
          "Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.",
          "err",
        );
    }
    if (error) return say(vi(error.message), "err");
  } catch (err) {
    console.error(err);
    say("Đã xảy ra lỗi hệ thống.", "err");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
};

$("#google").onclick = () =>
  sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: new URL("index.html", location.href).href },
  });
