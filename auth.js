(() => {
  const SUPABASE_URL = "https://bznjmjyjnzhjkqqbofnr.supabase.co";
  const SUPABASE_KEY = "sb_publishable_9kq0C89AXjWGpX88TNInDA_oeoVs0Bz";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.marketScopeSupabase = client;
  const $ = (id) => document.getElementById(id);
  const form = $("authForm"), emailInput = $("authEmail"), passwordInput = $("authPassword");
  const message = $("authMessage"), signupButton = $("signupBtn"), loginButton = $("loginBtn");
  const statusBox = $("accountStatus"), workspace = $("workspace"), paymentPanel = $("paymentPanel");
  let rendering = false, currentUser = null;
  function say(text, kind = "") { message.textContent = text; message.className = "account-message " + kind; }
  function paymentSay(text, kind = "") { $("paymentMessage").textContent = text; $("paymentMessage").className = "account-message " + kind; }
  function setWorkspaceAccess(allowed) { workspace.hidden = !allowed; workspace.classList.toggle("locked", !allowed); }
  function moneyStatus(status) {
    return status === "pending" ? "قيد المراجعة" : status === "confirmed" ? "تم تأكيد الدفع" : status === "rejected" ? "مرفوض — تواصل مع الدعم" : status;
  }
  async function loadPaymentHistory() {
    if (!currentUser) return;
    const {data,error}=await client.from("market_payment_requests")
      .select("id,amount,currency,status,reference,created_at")
      .eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(5);
    const box=$("paymentHistory"); box.replaceChildren();
    if(error){box.textContent="تعذر تحميل طلبات الدفع. تأكد من تشغيل ملف إعداد الدفع في Supabase.";return;}
    if(!data?.length){box.textContent="لا توجد طلبات دفع سابقة.";return;}
    const heading=document.createElement("b");heading.textContent="طلبات الدفع";box.append(heading);
    data.forEach(item=>{const row=document.createElement("p");row.textContent=moneyStatus(item.status)+" · "+item.amount+" دج · "+new Date(item.created_at).toLocaleDateString("ar-DZ")+" · المرجع: "+item.reference;box.append(row);});
    if(data.some(x=>x.status==="pending")) { $("paymentSubmit").disabled=true; paymentSay("لديك طلب دفع قيد المراجعة. انتظر التحقق قبل إرسال طلب آخر."); }
    else $("paymentSubmit").disabled=false;
  }
  async function showSession(session) {
    if (rendering) return;
    rendering = true;
    try {
      if (!session) {
        currentUser=null; statusBox.hidden = true; form.hidden = false; paymentPanel.hidden=true; setWorkspaceAccess(false);
        await window.MarketScopeApp.setSession(null, false); return;
      }
      currentUser=session.user; form.hidden = true; statusBox.hidden = false;
      $("accountEmail").textContent = session.user.email || "حساب MarketScope";
      const { data, error } = await client.from("profiles")
        .select("trial_started_at,trial_ends_at,subscription_status,subscription_ends_at")
        .eq("id", session.user.id).maybeSingle();
      if (error || !data) {
        $("trialStatus").textContent = "تعذر قراءة حالة الحساب. راجع إعدادات قاعدة البيانات.";
        setWorkspaceAccess(false); paymentPanel.hidden=true; await window.MarketScopeApp.setSession(session.user, false); return;
      }
      const now=Date.now(), trialEnd=new Date(data.trial_ends_at).getTime();
      const paidEnd=data.subscription_ends_at?new Date(data.subscription_ends_at).getTime():0;
      const paidActive=data.subscription_status==="active"&&(!paidEnd||paidEnd>now);
      const trialActive=data.subscription_status==="trial"&&trialEnd>now;
      const allowed=paidActive||trialActive;
      if(paidActive) $("trialStatus").textContent="اشتراكك نشط. يمكنك استخدام مساحة العمل.";
      else if(trialActive) $("trialStatus").textContent="تجربتك المجانية نشطة — متبقي "+Math.max(1,Math.ceil((trialEnd-now)/86400000))+" يوم تقريبًا.";
      else $("trialStatus").textContent="انتهت التجربة المجانية. يلزم تفعيل اشتراك سنوي مدفوع للوصول إلى مساحة العمل.";
      setWorkspaceAccess(allowed); paymentPanel.hidden=paidActive;
      await window.MarketScopeApp.setSession(session.user, allowed);
      if(!paidActive) await loadPaymentHistory();
    } finally { rendering=false; }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault(); loginButton.disabled=true; signupButton.disabled=true; say("جارٍ تسجيل الدخول...");
    const {data,error}=await client.auth.signInWithPassword({email:emailInput.value.trim(),password:passwordInput.value});
    loginButton.disabled=false; signupButton.disabled=false;
    if(error){say("تعذر تسجيل الدخول: "+error.message,"error");return;}
    say("تم تسجيل الدخول بنجاح.","success");await showSession(data.session);
  });
  signupButton.addEventListener("click",async()=>{
    const email=emailInput.value.trim(),password=passwordInput.value;
    if(!email||password.length<8){say("أدخل بريدًا إلكترونيًا صحيحًا وكلمة مرور من 8 أحرف على الأقل.","error");return;}
    loginButton.disabled=true;signupButton.disabled=true;say("جارٍ إنشاء الحساب...");
    const {data,error}=await client.auth.signUp({email,password});
    loginButton.disabled=false;signupButton.disabled=false;
    if(error){say("تعذر إنشاء الحساب: "+error.message,"error");return;}
    if(data.session){say("تم إنشاء الحساب والدخول مباشرة. بدأت فترة التجربة.","success");await showSession(data.session);}
    else say("تم إنشاء الحساب، لكن Supabase ما زال يطلب تأكيد البريد. راجع خيار Confirm email في إعدادات Email ثم أعد المحاولة.","error");
  });
  $("paymentForm").addEventListener("submit",async event=>{
    event.preventDefault(); if(!currentUser)return;
    const reference=$("paymentReference").value.trim();
    if(reference.length<3){paymentSay("أدخل مرجع عملية صحيحًا.","error");return;}
    $("paymentSubmit").disabled=true;paymentSay("جارٍ إرسال طلب الدفع...");
    const {error}=await client.from("market_payment_requests").insert({
      user_id:currentUser.id,amount:1500,currency:"DZD",provider:"baridimob",
      status:"pending",reference
    });
    if(error){$("paymentSubmit").disabled=false;paymentSay("تعذر إرسال الطلب: "+error.message+" — تأكد من تشغيل ملف SQL الخاص بالدفع.","error");return;}
    $("paymentReference").value="";paymentSay("تم إرسال طلبك. سيُفعّل الاشتراك بعد التحقق اليدوي من وصول المبلغ.","success");
    await loadPaymentHistory();
  });
  $("copyCcp").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText("00799999001958984367");$("copyCcp").textContent="تم النسخ";}
    catch(_){paymentSay("تعذر النسخ تلقائيًا. انسخ رقم CCP يدويًا.","error");}
  });
  $("logoutBtn").addEventListener("click",async()=>{const {error}=await client.auth.signOut();if(error){say("تعذر تسجيل الخروج: "+error.message,"error");return;}say("تم تسجيل الخروج.");await showSession(null);});
  client.auth.onAuthStateChange((_event,session)=>{showSession(session);});
  client.auth.getSession().then(({data,error})=>{if(error)say("تعذر استعادة الجلسة: "+error.message,"error");showSession(data?.session||null);});
  setWorkspaceAccess(false);
})();