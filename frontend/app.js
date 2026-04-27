const API = "http://127.0.0.1:8000";

const qs = s => document.querySelector(s);

const getToken = () => localStorage.getItem("token");
const setToken = t => localStorage.setItem("token", t);
const clearToken = () => localStorage.removeItem("token");

const authDiv = qs("#auth");
const appDiv = qs("#app");
const headerDiv = qs(".header");

/* ---------- TOAST SYSTEM ---------- */
function showToast(msg, type="success") {
  const t = document.getElementById("toast");
  t.innerText = msg;
  t.className = type === "error" ? "toast error show" : "toast show";
  setTimeout(()=> t.className = "toast", 3000);
}

/* ---------- LOADER ---------- */
function showLoader(){
  qs("#loader").classList.remove("hidden");
  qs("#postTextBtn").classList.add("hidden");
}
function hideLoader(){
  qs("#loader").classList.add("hidden");
  qs("#postTextBtn").classList.remove("hidden");
}

/* ---------- FORM SWITCH ---------- */
function showForm(id){
  ["loginForm","signupForm","otpForm"].forEach(f=>{
    document.getElementById(f).classList.add("hidden");
  });
  document.getElementById(id).classList.remove("hidden");
}

function showAuth(){
  authDiv.classList.remove("hidden");
  appDiv.classList.add("hidden");
  headerDiv.classList.add("hidden");
}

function showApp(){
  authDiv.classList.add("hidden");
  appDiv.classList.remove("hidden");
  headerDiv.classList.remove("hidden");
  loadFeed();
}

/* ---------- OTP TEMP STORAGE ---------- */
let pendingSignup = null;

/* ---------- TOGGLE ---------- */
qs("#toggleLink").onclick = ()=> showForm("signupForm");
qs("#toggleLinkSignup").onclick = ()=> showForm("loginForm");

/* ---------- LOGIN ---------- */
qs("#loginForm").onsubmit = async e=>{
  e.preventDefault();

  const res = await fetch(API+"/login/",{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body:JSON.stringify({
      username:qs("#loginUser").value,
      password:qs("#loginPass").value
    })
  });

  const data = await res.json();

  if(!res.ok){
    showToast(data.detail || "Login failed","error");
    return;
  }

  setToken(data.access_token);
  showToast("Login successful 🚀");
  showApp();
};

/* ---------- SIGNUP ---------- */
qs("#signupForm").onsubmit = async e=>{
  e.preventDefault();

  pendingSignup = {
    username:qs("#signUser").value,
    email:qs("#signEmail").value,
    password:qs("#signPass").value
  };

  const res = await fetch(API+"/signup/",{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body:JSON.stringify(pendingSignup)
  });

  const data = await res.json();

  if(!res.ok){
    showToast(data.detail || "Signup failed","error");
    return;
  }

  showToast("OTP sent to email 📩");
  showForm("otpForm");
};

/* ---------- VERIFY OTP ---------- */
qs("#otpForm").onsubmit = async e=>{
  e.preventDefault();

  const otp = qs("#otpCode").value;

  const res = await fetch(API+"/verify-otp/?otp="+otp,{
    method:"POST",
    headers:{ "Content-Type":"application/json"},
    body:JSON.stringify(pendingSignup)
  });

  const data = await res.json();

  if(!res.ok){
    showToast(data.detail || "OTP invalid","error");
    return;
  }

  showToast("Account verified ✅");
  showForm("loginForm");
};

/* ---------- CREATE POST ---------- */
qs("#postForm").onsubmit = async e => {
  e.preventDefault();

  const postBtn = document.getElementById("postBtn");
  const postTextBtn = document.getElementById("postTextBtn");
  const loader = document.getElementById("loader");

  const aiBar = document.getElementById("aiBar");        // progress bar
  const toxicMeter = document.getElementById("toxicMeter"); // score text

  /* ⭐ START UI LOADING */
  postBtn.classList.add("loading");
  postTextBtn.style.display = "none";
  loader.classList.remove("hidden");

  document.body.classList.add("ai-thinking");   // blur animation

  if (aiBar) {
    aiBar.style.width = "10%";
    aiBar.style.opacity = "1";
  }

  if (toxicMeter) {
    toxicMeter.innerText = "AI analysing…";
    toxicMeter.style.opacity = "1";
  }

  /* ⭐ fake smooth progress animation */
  let progress = 10;
  const interval = setInterval(() => {
    progress += Math.random() * 15;
    if (progress < 90 && aiBar) aiBar.style.width = progress + "%";
  }, 300);

  const form = new FormData();

  const textValue = qs("#postText").value.trim();

  if (textValue !== "") {
    form.append("text", textValue);
  }

  if (qs("#postImage").files[0]) {
    form.append("image", qs("#postImage").files[0]);
  }

  try {

    const res = await fetch(API + "/posts/", {
      method: "POST",
      headers: { Authorization: "Bearer " + getToken() },
      body: form
    });

    const data = await res.json();

    /* ⭐ STOP PROGRESS */
    clearInterval(interval);
    if (aiBar) aiBar.style.width = "100%";

    setTimeout(() => {
      if (aiBar) aiBar.style.opacity = "0";
    }, 400);

    /* ⭐ STOP LOADING UI */
    postBtn.classList.remove("loading");
    postTextBtn.style.display = "inline";
    loader.classList.add("hidden");

    document.body.classList.remove("ai-thinking");

    if (!res.ok) {

      if (toxicMeter) {
        toxicMeter.innerText = "🚨 Toxic score high";
        toxicMeter.style.color = "red";
      }

      showToast(data.detail || "🚫 Toxic content blocked", "error");
      return;
    }

    /* ⭐ SUCCESS */
    if (toxicMeter) {
      toxicMeter.innerText = "✅ Clean content";
      toxicMeter.style.color = "lime";
    }

    showToast("Post uploaded 🎉", "success");

    qs("#postText").value = "";
    qs("#postImage").value = "";

    loadFeed();

  } catch (err) {

    clearInterval(interval);

    postBtn.classList.remove("loading");
    postTextBtn.style.display = "inline";
    loader.classList.add("hidden");

    document.body.classList.remove("ai-thinking");

    showToast("⚠️ Server not responding", "error");
  }
};
/* ---------- LOAD FEED ---------- */
async function loadFeed(){
  const res = await fetch(API+"/posts/",{
    headers:{ Authorization:"Bearer "+getToken()}
  });

  const posts = await res.json();
  const feed = qs("#feed");
  feed.innerHTML="";

  posts.forEach(p=>{
    const d = document.createElement("div");
    d.className="feed-item fade-in";

  d.innerHTML = `
  ${p.text ? `<p class="post-text">${p.text}</p>` : ""}

  ${p.image_path ? `
    <div class="img-wrap">
      <img src="${API}/${p.image_path}" class="feed-img"/>
    </div>
  ` : ""}

  <small class="post-meta">
    by ${p.author.username}
    on ${new Date(p.created_at + "Z").toLocaleString()}
  </small>

  <br/>
  <button class="del" data-id="${p.id}">Delete</button>
`;

    feed.appendChild(d);
  });

  document.querySelectorAll(".del").forEach(btn=>{
    btn.onclick = async ()=>{
      const id = btn.dataset.id;

      const res = await fetch(API+"/posts/"+id,{
        method:"DELETE",
        headers:{ Authorization:"Bearer "+getToken()}
      });

      if(res.ok){
        btn.parentElement.style.opacity="0";
        setTimeout(loadFeed,300);
        showToast("Post deleted");
      }else{
        showToast("Delete failed","error");
      }
    };
  });
}

/* ---------- LOGOUT ---------- */
qs("#logoutBtn").onclick = ()=>{
  clearToken();
  showToast("Logged out");
  showAuth();
};

/* ---------- INIT ---------- */
getToken()? showApp() : showAuth();
function showToast(msg, type="success") {
  const t = document.getElementById("toast");
  t.innerText = msg;
  t.className = "";
  t.classList.add("show");
  if(type==="error") t.classList.add("error");
  if(type==="warn") t.classList.add("warn");

  setTimeout(()=>{
    t.classList.remove("show");
  }, 3000);
}