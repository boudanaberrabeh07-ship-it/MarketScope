(() => {
"use strict";
const URL="https://bznjmjyjnzhjkqqbofnr.supabase.co";
const KEY="sb_publishable_9kq0C89AXjWGpX88TNInDA_oeoVs0Bz";
const db=window.supabase.createClient(URL,KEY);
const $=id=>document.getElementById(id);
const loginBox=$("loginBox"),dashboard=$("dashboard"),loginMsg=$("loginMsg");
const date=v=>v?new Date(v).toLocaleDateString("ar-DZ"):"—";
const status=s=>s==="pending"?"قيد المراجعة":s==="confirmed"?"مؤكد":s==="rejected"?"مرفوض":s||"—";
function message(t){$("dashMsg").textContent=t||""}
function escapeHTML(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function load(){
 message("جارٍ تحميل البيانات...");
 const [p,u]=await Promise.all([
  db.from("market_payment_requests").select("id,user_id,amount,reference,status,created_at").order("created_at",{ascending:false}),
  db.from("profiles").select("id,email,trial_ends_at,subscription_status,subscription_ends_at").order("created_at",{ascending:false})
 ]);
 if(p.error||u.error){message("تعذر تحميل البيانات: "+(p.error?.message||u.error?.message));return}
 const users=new Map((u.data||[]).map(x=>[x.id,x]));
 $("customerCount").textContent=(u.data||[]).length;
 $("pendingCount").textContent=(p.data||[]).filter(x=>x.status==="pending").length;
 $("activeCount").textContent=(u.data||[]).filter(x=>x.subscription_status==="active"&&(!x.subscription_ends_at||new Date(x.subscription_ends_at)>new Date())).length;
 $("paymentsBody").innerHTML=(p.data||[]).map(x=>{
  const user=users.get(x.user_id),actions=x.status==="pending"?'<button data-id="'+x.id+'" data-status="confirmed">تأكيد وتفعيل سنة</button> <button class="secondary" data-id="'+x.id+'" data-status="rejected">رفض</button>':"—";
  return '<tr><td>'+escapeHTML(user?.email||"غير معروف")+'</td><td>'+escapeHTML(x.amount)+' دج</td><td>'+escapeHTML(x.reference)+'</td><td>'+date(x.created_at)+'</td><td>'+status(x.status)+'</td><td><div class="actions">'+actions+'</div></td></tr>'
 }).join("")||'<tr><td colspan="6">لا توجد طلبات دفع.</td></tr>';
 $("customersBody").innerHTML=(u.data||[]).map(x=>'<tr><td>'+escapeHTML(x.email||x.id)+'</td><td>'+escapeHTML(x.subscription_status)+'</td><td>'+date(x.trial_ends_at)+'</td><td>'+date(x.subscription_ends_at)+'</td></tr>').join("")||'<tr><td colspan="4">لا يوجد عملاء.</td></tr>';
 message("تم تحديث البيانات.");
}
async function checkSession(){
 const {data,error}=await db.auth.getSession();
 if(error){loginMsg.textContent=error.message;return}
 const user=data.session?.user;
 if(user?.app_metadata?.role==="admin"){loginBox.classList.add("hidden");dashboard.classList.remove("hidden");$("logout").classList.remove("hidden");await load()}
 else if(user){loginMsg.textContent="هذا الحساب لا يملك صلاحية الإدارة. سجّل الخروج واستخدم حساب المالك بعد منحه الصلاحية."}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();loginMsg.textContent="جارٍ تسجيل الدخول...";
 const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){loginMsg.textContent=error.message;return}
 if(data.user?.app_metadata?.role!=="admin"){await db.auth.signOut();loginMsg.textContent="تم تسجيل الدخول لكن الحساب ليس مخولًا للإدارة. تحقق من صلاحية admin في Supabase ثم أعد تسجيل الدخول.";return}
 loginBox.classList.add("hidden");dashboard.classList.remove("hidden");$("logout").classList.remove("hidden");await load();
});
$("paymentsBody").addEventListener("click",async e=>{
 const b=e.target.closest("button[data-id]");if(!b)return;
 if(b.dataset.status==="confirmed"&&!confirm("هل تحققت من وصول 1,500 دج؟ سيتم تفعيل اشتراك العميل لمدة سنة."))return;
 b.disabled=true;message("جارٍ تنفيذ الإجراء...");
 const {error}=await db.rpc("admin_set_payment_status",{p_request_id:b.dataset.id,p_new_status:b.dataset.status});
 if(error){message("فشل الإجراء: "+error.message);b.disabled=false;return}
 await load();
});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();location.reload()});
db.auth.onAuthStateChange(()=>{setTimeout(checkSession,0)});
checkSession();
})();