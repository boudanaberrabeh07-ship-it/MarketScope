(() => {
"use strict";
const URL="https://bznjmjyjnzhjkqqbofnr.supabase.co";
const KEY="sb_publishable_9kq0C89AXjWGpX88TNInDA_oeoVs0Bz";
const client=window.supabase.createClient(URL,KEY);
window.marketScopeSupabase=client;
const $=id=>document.getElementById(id);
const form=$("authForm"),email=$("authEmail"),password=$("authPassword");
const message=$("authMessage"),signup=$("signupBtn"),login=$("loginBtn");
const status=$("accountStatus"),workspace=$("workspace"),payment=$("paymentPanel");
let currentUser=null,busy=false,sessionQueue=Promise.resolve();
function say(t,k=""){message.textContent=t;message.className="account-message "+k}
function paymentSay(t,k=""){$("paymentMessage").textContent=t;$("paymentMessage").className="account-message "+k}
function access(v){workspace.hidden=!v;workspace.classList.toggle("locked",!v)}
function setBusy(v){busy=v;signup.disabled=v;login.disabled=v}
function errText(e){
 const s=e?.message||String(e||"خطأ غير معروف");
 if(/invalid login credentials/i.test(s))return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
 if(/email not confirmed/i.test(s))return "يجب تأكيد البريد من الرسالة المرسلة إليك قبل تسجيل الدخول.";
 if(/user already registered/i.test(s))return "هذا البريد مسجل مسبقًا. استخدم تسجيل الدخول.";
 if(/password should be at least/i.test(s))return "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
 if(/failed to fetch|network/i.test(s))return "تعذر الاتصال بالخادم. تحقق من الإنترنت.";
 return s;
}
function paymentStatus(s){return s==="pending"?"قيد المراجعة":s==="confirmed"?"تم تأكيد الدفع":s==="rejected"?"مرفوض — تواصل مع الدعم":s}
async function loadPayments(){
 if(!currentUser)return;
 const {data,error}=await client.from("market_payment_requests").select("id,amount,status,reference,created_at").eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(5);
 const box=$("paymentHistory");box.replaceChildren();
 if(error){box.textContent="تعذر تحميل سجل الدفع. تحقق من إعداد جدول الدفع.";return}
 if(!data?.length){box.textContent="لا توجد طلبات دفع سابقة.";$("paymentSubmit").disabled=false;return}
 const h=document.createElement("b");h.textContent="طلبات الدفع";box.append(h);
 data.forEach(x=>{const p=document.createElement("p");p.textContent=paymentStatus(x.status)+" · "+x.amount+" دج · "+new Date(x.created_at).toLocaleDateString("ar-DZ")+" · المرجع: "+x.reference;box.append(p)});
 const pending=data.some(x=>x.status==="pending");$("paymentSubmit").disabled=pending;
 if(pending)paymentSay("لديك طلب دفع قيد المراجعة. انتظر التحقق قبل إرسال طلب آخر.");
}
async function renderSession(session){
 if(!session){currentUser=null;status.hidden=true;form.hidden=false;payment.hidden=true;access(false);await window.MarketScopeApp.setSession(null,false);return}
 currentUser=session.user;form.hidden=true;status.hidden=false;$("accountEmail").textContent=session.user.email||"حساب MarketScope";
 const {data,error}=await client.from("profiles").select("trial_started_at,trial_ends_at,subscription_status,subscription_ends_at").eq("id",session.user.id).maybeSingle();
 if(error||!data){$("trialStatus").textContent="تم تسجيل الدخول، لكن ملف الحساب غير موجود أو لا يمكن قراءته. يلزم إصلاح إعداد profiles و trigger في Supabase.";access(false);payment.hidden=true;await window.MarketScopeApp.setSession(session.user,false);return}
 const now=Date.now(),trialEnd=new Date(data.trial_ends_at).getTime(),paidEnd=data.subscription_ends_at?new Date(data.subscription_ends_at).getTime():0;
 const paid=data.subscription_status==="active"&&(!paidEnd||paidEnd>now);
 const trial=data.subscription_status==="trial"&&Number.isFinite(trialEnd)&&trialEnd>now;
 const allowed=paid||trial;
 $("trialStatus").textContent=paid?"اشتراكك نشط. يمكنك استخدام مساحة العمل.":trial?"تجربتك المجانية نشطة — متبقي "+Math.max(1,Math.ceil((trialEnd-now)/86400000))+" يوم تقريبًا.":"انتهت التجربة المجانية. يلزم تفعيل اشتراك سنوي مدفوع للوصول إلى مساحة العمل.";
 access(allowed);payment.hidden=paid;await window.MarketScopeApp.setSession(session.user,allowed);if(!paid)await loadPayments();
}
function queueSession(session){sessionQueue=sessionQueue.then(()=>renderSession(session)).catch(e=>{console.error(e);say("حدث خطأ أثناء فتح الحساب: "+errText(e),"error")});return sessionQueue}
form.addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;
 if(!email.value.trim()||!password.value){say("أدخل البريد الإلكتروني وكلمة المرور.","error");return}
 setBusy(true);say("جارٍ تسجيل الدخول...");
 try{const {data,error}=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});if(error)throw error;await queueSession(data.session);say("تم تسجيل الدخول بنجاح.","success")}
 catch(e){say("تعذر تسجيل الدخول: "+errText(e),"error")}
 finally{setBusy(false)}
});
signup.addEventListener("click",async()=>{
 if(busy)return;
 const mail=email.value.trim(),pass=password.value;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){say("أدخل بريدًا إلكترونيًا صحيحًا.","error");email.focus();return}
 if(pass.length<8){say("كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.","error");password.focus();return}
 setBusy(true);say("جارٍ إنشاء الحساب...");
 try{
  const {data,error}=await client.auth.signUp({email:mail,password:pass,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)throw error;
  if(data.session){await queueSession(data.session);say("تم إنشاء الحساب وتسجيل الدخول. بدأت فترة التجربة المجانية.","success")}
  else if(data.user)say("تم إنشاء الحساب. افتح رسالة تأكيد البريد ثم ارجع لتسجيل الدخول. افحص البريد غير المرغوب فيه إذا لم تجد الرسالة.","success");
  else say("لم يؤكد الخادم إنشاء الحساب. أعد المحاولة.","error");
 }catch(e){say("تعذر إنشاء الحساب: "+errText(e),"error")}
 finally{setBusy(false)}
});
$("paymentForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!currentUser)return;const reference=$("paymentReference").value.trim();
 if(reference.length<3){paymentSay("أدخل مرجع عملية صحيحًا.","error");return}
 $("paymentSubmit").disabled=true;paymentSay("جارٍ إرسال طلب الدفع...");
 const {error}=await client.from("market_payment_requests").insert({user_id:currentUser.id,amount:1500,currency:"DZD",provider:"baridimob",status:"pending",reference});
 if(error){$("paymentSubmit").disabled=false;paymentSay("تعذر إرسال الطلب: "+errText(error),"error");return}
 $("paymentReference").value="";paymentSay("تم إرسال طلبك. سيُفعّل الاشتراك بعد التحقق اليدوي من وصول المبلغ.","success");await loadPayments();
});
$("copyCcp").addEventListener("click",async()=>{try{await navigator.clipboard.writeText("00799999001958984367");$("copyCcp").textContent="تم النسخ"}catch(_){paymentSay("تعذر النسخ تلقائيًا. انسخ رقم CCP يدويًا.","error")}});
$("logoutBtn").addEventListener("click",async()=>{const {error}=await client.auth.signOut();if(error){say("تعذر تسجيل الخروج: "+errText(error),"error");return}await queueSession(null);say("تم تسجيل الخروج.","success")});
// Defer all database work until Supabase has released its auth-state lock.
client.auth.onAuthStateChange((_event,session)=>{Promise.resolve().then(()=>queueSession(session))});
client.auth.getSession().then(({data,error})=>{if(error)say("تعذر استعادة الجلسة: "+errText(error),"error");return queueSession(data?.session||null)}).catch(e=>say("تعذر الاتصال بخدمة الحسابات: "+errText(e),"error"));
access(false);
})();