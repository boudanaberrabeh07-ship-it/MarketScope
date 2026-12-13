(() => {
  const SUPABASE_URL = "https://bznjmjyjnzhjkqqbofnr.supabase.co";
  const SUPABASE_KEY = "sb_publishable_9kq0C89AXjWGpX88TNInDA_oeoVs0Bz";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.marketScopeSupabase = client;
  const $ = (id) => document.getElementById(id);
  const form = $("authForm"), emailInput = $("authEmail"), passwordInput = $("authPassword");
  const message = $("authMessage"), signupButton = $("signupBtn"), loginButton = $("loginBtn");
  const statusBox = $("accountStatus"), workspace = $("workspace");
  let rendering = false;
  function say(text, kind = "") { message.textContent = text; message.className = "account-message " + kind; }
  function setWorkspaceAccess(allowed) { workspace.hidden = !allowed; workspace.classList.toggle("locked", !allowed); }
  async function showSession(session) {
    if (rendering) return;
    rendering = true;
    try {
      if (!session) {
        statusBox.hidden = true; form.hidden = false; setWorkspaceAccess(false);
        await window.MarketScopeApp.setSession(null, false);
        return;
      }
      form.hidden = true; statusBox.hidden = false;
      $("accountEmail").textContent = session.user.email || "حساب MarketScope";
      const { data, error } = await client.from("profiles")
        .select("trial_started_at,trial_ends_at,subscription_status,subscription_ends_at")
        .eq("id", session.user.id).maybeSingle();
      if (error || !data) {
        $("trialStatus").textContent = "تعذر قراءة حالة الحساب. راجع إعدادات قاعدة البيانات.";
        setWorkspaceAccess(false); await window.MarketScopeApp.setSession(session.user, false);
        return;
      }
      const now = Date.now(), trialEnd = new Date(data.trial_ends_at).getTime();
      const paidEnd = data.subscription_ends_at ? new Date(data.subscription_ends_at).getTime() : 0;
      const paidActive = data.subscription_status === "active" && (!paidEnd || paidEnd > now);
      const trialActive = data.subscription_status === "trial" && trialEnd > now;
      const allowed = paidActive || trialActive;
      if (paidActive) $("trialStatus").textContent = "اشتراكك نشط. يمكنك استخدام مساحة العمل.";
      else if (trialActive) $("trialStatus").textContent = "تجربتك المجانية نشطة — متبقي " + Math.max(1, Math.ceil((trialEnd-now)/86400000)) + " يوم تقريبًا.";
      else $("trialStatus").textContent = "انتهت التجربة المجانية. يلزم تفعيل اشتراك مدفوع للوصول إلى مساحة العمل.";
      setWorkspaceAccess(allowed);
      await window.MarketScopeApp.setSession(session.user, allowed);
    } finally { rendering = false; }
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); loginButton.disabled = true; signupButton.disabled = true;
    say("جارٍ تسجيل الدخول...");
    const { data, error } = await client.auth.signInWithPassword({ email: emailInput.value.trim(), password: passwordInput.value });
    loginButton.disabled = false; signupButton.disabled = false;
    if (error) { say("تعذر تسجيل الدخول: " + error.message, "error"); return; }
    say("تم تسجيل الدخول بنجاح.", "success"); await showSession(data.session);
  });
  signupButton.addEventListener("click", async () => {
    const email = emailInput.value.trim(), password = passwordInput.value;
    if (!email || password.length < 8) { say("أدخل بريدًا إلكترونيًا صحيحًا وكلمة مرور من 8 أحرف على الأقل.", "error"); return; }
    loginButton.disabled = true; signupButton.disabled = true; say("جارٍ إنشاء الحساب...");
    const { data, error } = await client.auth.signUp({ email, password });
    loginButton.disabled = false; signupButton.disabled = false;
    if (error) { say("تعذر إنشاء الحساب: " + error.message, "error"); return; }
    if (data.session) { say("تم إنشاء الحساب والدخول مباشرة. بدأت فترة التجربة.", "success"); await showSession(data.session); }
    else { say("تم إنشاء الحساب، لكن Supabase ما زال يطلب تأكيد البريد. راجع خيار Confirm email في إعدادات Email ثم أعد المحاولة.", "error"); }
  });
  $("logoutBtn").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) { say("تعذر تسجيل الخروج: " + error.message, "error"); return; }
    say("تم تسجيل الخروج."); await showSession(null);
  });
  client.auth.onAuthStateChange((_event, session) => { showSession(session); });
  client.auth.getSession().then(({ data, error }) => {
    if (error) say("تعذر استعادة الجلسة: " + error.message, "error");
    showSession(data?.session || null);
  });
  setWorkspaceAccess(false);
})();