
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
const PORT = 3000;
const SECRET = "RAFLY_NETWORK_ENGINEER_SECRET";

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const db = new sqlite3.Database("./portfolio_rafly.db");

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    message TEXT,
    created_at TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS projects(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    category TEXT,
    description TEXT
  )`);

  const adminPass = bcrypt.hashSync("admin123", 10);
  db.run(
    `INSERT OR IGNORE INTO users(name,email,password,role) VALUES(?,?,?,?)`,
    ["Muhammad Rafly Isman", "admin@raflyportfolio.com", adminPass, "admin"]
  );

  const defaultProjects = [
    ["Network Infrastructure Design", "Network Engineering", "Perancangan topologi jaringan kantor menggunakan konsep TCP/IP, subnetting, VLAN, routing, switching, dan dokumentasi jaringan."],
    ["Cisco Packet Tracer Simulation", "Simulation", "Simulasi jaringan dengan router, switch, VLAN, DHCP, static routing, dan pengujian konektivitas antar perangkat."],
    ["MikroTik Basic Configuration", "MikroTik", "Konfigurasi dasar MikroTik menggunakan Winbox, IP address, DHCP server, NAT, firewall basic, dan monitoring trafik."],
    ["Portfolio Website Fullstack", "Web Development", "Website portfolio pribadi dengan backend Node.js, Express, database SQLite, login JWT, dashboard admin, dan form kontak."]
  ];

  defaultProjects.forEach(p => {
    db.run(`INSERT OR IGNORE INTO projects(id,title,category,description) VALUES((SELECT id FROM projects WHERE title=?),?,?,?)`, [p[0], p[0], p[1], p[2]]);
  });
});

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Token tidak ada" });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(403).json({ message: "Token tidak valid" });
  }
}

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  db.get(`SELECT * FROM users WHERE email=?`, [email], (err, user) => {
    if (!user) return res.status(404).json({ message: "User tidak ditemukan" });
    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ message: "Password salah" });
    const token = jwt.sign({ id:user.id, name:user.name, email:user.email, role:user.role }, SECRET, { expiresIn:"1d" });
    res.json({ message:"Login berhasil", token, user:{ name:user.name, email:user.email, role:user.role } });
  });
});

app.get("/api/projects", (req, res) => {
  db.all(`SELECT * FROM projects ORDER BY id DESC`, [], (err, rows) => res.json(rows || []));
});

app.post("/api/contact", (req, res) => {
  const { name, email, message } = req.body;
  db.run(
    `INSERT INTO messages(name,email,message,created_at) VALUES(?,?,?,?)`,
    [name, email, message, new Date().toLocaleString("id-ID")],
    () => res.json({ message: "Pesan berhasil dikirim dan tersimpan di database." })
  );
});

app.get("/api/dashboard", auth, (req, res) => {
  db.all(`SELECT * FROM messages ORDER BY id DESC`, [], (e1, messages) => {
    db.all(`SELECT * FROM projects ORDER BY id DESC`, [], (e2, projects) => {
      res.json({
        user: req.user,
        totalMessages: messages.length,
        totalProjects: projects.length,
        messages,
        projects
      });
    });
  });
});

app.post("/api/projects", auth, (req, res) => {
  const { title, category, description } = req.body;
  db.run(`INSERT INTO projects(title,category,description) VALUES(?,?,?)`, [title, category, description], () => {
    res.json({ message: "Project berhasil ditambahkan." });
  });
});

app.post("/api/ai", (req, res) => {
  const { message } = req.body;
  res.json({
    reply: "Halo, saya asisten portfolio Rafly. Rafly fokus pada Network Engineering, TCP/IP, subnetting, routing, switching, VLAN, Cisco Packet Tracer, MikroTik Winbox, Wireshark, dan Web Development dasar."
  });
});

app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Rafly Network</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#00d4ff">
<style>
:root{--bg:#05070c;--card:rgba(255,255,255,.08);--text:#fff;--muted:#a9b3c7;--accent:#00d4ff;--accent2:#7c3cff}
.light{--bg:#f4f8fb;--card:#fff;--text:#0b1220;--muted:#4b5563}
*{box-sizing:border-box;margin:0;padding:0;font-family:Inter,Segoe UI,Arial,sans-serif}
html{scroll-behavior:smooth} body{background:var(--bg);color:var(--text);overflow-x:hidden}
body:before{content:"";position:fixed;inset:0;background:radial-gradient(circle at 15% 20%,rgba(0,212,255,.20),transparent 30%),radial-gradient(circle at 85% 15%,rgba(124,60,255,.20),transparent 25%),radial-gradient(circle at 50% 95%,rgba(0,255,180,.12),transparent 35%);z-index:-2}
canvas{position:fixed;inset:0;z-index:-1}
nav{position:fixed;top:0;left:0;width:100%;z-index:99;display:flex;justify-content:space-between;align-items:center;padding:18px 7%;background:rgba(5,7,12,.72);backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,.10)}
.light nav{background:rgba(255,255,255,.75)}
.logo{font-size:22px;font-weight:900;color:var(--accent);letter-spacing:.5px}
nav a{color:var(--text);text-decoration:none;margin-left:18px;font-weight:700}
.btn{display:inline-block;border:0;border-radius:40px;padding:13px 23px;margin:6px;background:linear-gradient(135deg,var(--accent),var(--accent2));color:white;font-weight:900;cursor:pointer;text-decoration:none;box-shadow:0 15px 45px rgba(0,212,255,.22)}
.btn.out{background:transparent;border:1px solid var(--accent);color:var(--accent)}
section{padding:110px 7%}.hero{min-height:100vh;display:grid;grid-template-columns:1.15fr .85fr;gap:45px;align-items:center}
.badge{display:inline-block;border:1px solid rgba(0,212,255,.5);border-radius:40px;padding:9px 16px;color:var(--accent);background:rgba(0,212,255,.08);font-weight:800;margin-bottom:20px}
h1{font-size:clamp(42px,6vw,78px);line-height:1.02;font-weight:950} h1 span,.accent{color:var(--accent)}
p{color:var(--muted);line-height:1.8;margin:18px 0;font-size:17px}.card{background:var(--card);border:1px solid rgba(255,255,255,.12);border-radius:28px;padding:26px;backdrop-filter:blur(16px);box-shadow:0 25px 80px rgba(0,0,0,.25)}
.profile{position:relative;min-height:420px;overflow:hidden}.profile .photo{height:290px;border-radius:24px;background:linear-gradient(135deg,#101827,#0d4861);display:flex;align-items:center;justify-content:center;font-size:90px;color:var(--accent);border:1px solid rgba(0,212,255,.2)}
.profile:after{content:"NETWORK ENGINEER";position:absolute;right:-40px;bottom:35px;font-size:40px;font-weight:950;color:rgba(255,255,255,.06);transform:rotate(-12deg)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:22px}.title{font-size:42px;font-weight:950;margin-bottom:15px}
.skill{padding:14px 16px;border-radius:18px;background:rgba(0,212,255,.09);border:1px solid rgba(0,212,255,.18);margin:8px;display:inline-block;font-weight:800}
.project{transition:.35s}.project:hover{transform:translateY(-10px);border-color:var(--accent)}
input,textarea{width:100%;padding:14px;margin:8px 0;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.22);color:var(--text)}.light input,.light textarea{background:#f3f4f6}
.dashboard{display:none}table{width:100%;border-collapse:collapse;margin-top:15px}td,th{border:1px solid rgba(255,255,255,.18);padding:10px;text-align:left}.chat{position:fixed;right:22px;bottom:22px;width:330px;z-index:100}.chatlog{height:145px;overflow:auto;background:rgba(0,0,0,.3);border-radius:18px;padding:12px}
.reveal{opacity:0;transform:translateY(35px);transition:.9s}.reveal.active{opacity:1;transform:translateY(0)}
footer{text-align:center;padding:35px;border-top:1px solid rgba(255,255,255,.10)}
@media(max-width:900px){nav{position:static;display:block}nav a{display:inline-block;margin:8px}.hero{grid-template-columns:1fr}.chat{position:static;width:auto;margin:20px 7%}section{padding:70px 7%}}
</style>
</head>
<body>
<canvas id="bg"></canvas>

<nav>
  <div class="logo">RAFLY NETWORK</div>
  <div>
    <a href="#home">Home</a>
    <a href="#about">Tentang</a>
    <a href="#skills">Skill</a>
    <a href="#projects">Project</a>
    <a href="#contact">Kontak</a>
    <a href="#admin">Admin</a>
    <button class="btn" onclick="toggleTheme()">Mode</button>
  </div>
</nav>

<section class="hero" id="home">
  <div class="reveal">
    <div class="badge">Network Engineer Portfolio</div>
    <h1>Muhammad Rafly Isman<br><span>Network Engineer</span></h1>
    <p>
      Mahasiswa Informatika yang memiliki minat besar pada Network Engineering,
      IT Infrastructure, dan Web Development. Fokus belajar TCP/IP, subnetting,
      routing, switching, VLAN, Cisco Packet Tracer, MikroTik Winbox, dan Wireshark.
    </p>
    <a class="btn" href="#projects">Lihat Project</a>
    <a class="btn out" href="https://wa.me/6287849453748" target="_blank">WhatsApp Saya</a>
  </div>
  <div class="card profile reveal">
    <div class="photo"><img src="foto-rafly.jpg" style="width:100%;height:100%;object-fit:cover;border-radius:24px;"></div>
    <h2 style="margin-top:20px">Muhammad Rafly Isman</h2>
    <p>Informatics Student • Network Engineering Enthusiast • IT Infrastructure</p>
    <p><b>Email:</b> raflyisman19@gmail.com</p>
    <p><b>GitHub:</b> github.com/raflyisman19</p>
    <p><b>LinkedIn:</b> linkedin.com/in/raflyisman19</p>
  </div>
</section>

<section id="about">
  <h2 class="title reveal">Tentang <span class="accent">Saya</span></h2>
  <div class="grid">
    <div class="card reveal">
      <h3>Profil Singkat</h3>
      <p>
        Saya adalah Muhammad Rafly Isman, mahasiswa Informatika yang sedang membangun
        kemampuan di bidang jaringan komputer dan infrastruktur IT. Saya tertarik membuat
        solusi jaringan yang rapi, aman, terdokumentasi, dan mudah dikembangkan.
      </p>
    </div>
    <div class="card reveal">
      <h3>Target Karier</h3>
      <p>
        Target saya adalah menjadi Network Engineer yang mampu merancang, mengelola,
        menganalisis, dan melakukan troubleshooting jaringan menggunakan perangkat Cisco,
        MikroTik, serta tools analisis seperti Wireshark.
      </p>
    </div>
  </div>
</section>

<section id="skills">
  <h2 class="title reveal">Skill <span class="accent">Network & IT</span></h2>
  <div class="card reveal">
    <span class="skill">TCP/IP</span><span class="skill">Subnetting</span><span class="skill">Routing</span>
    <span class="skill">Switching</span><span class="skill">VLAN</span><span class="skill">Cisco Packet Tracer</span>
    <span class="skill">MikroTik Winbox</span><span class="skill">Wireshark</span><span class="skill">Firewall Basic</span>
    <span class="skill">HTML</span><span class="skill">CSS</span><span class="skill">JavaScript</span>
    <span class="skill">Node.js</span><span class="skill">Express.js</span><span class="skill">SQLite</span>
  </div>
</section>

<section id="projects">
  <h2 class="title reveal">Project <span class="accent">Portfolio</span></h2>
  <div class="grid" id="projectList"></div>
</section>

<section id="contact">
  <h2 class="title reveal">Kontak <span class="accent">Saya</span></h2>
  <div class="grid">
    <div class="card reveal">
      <h3>Informasi Kontak</h3>
      <p><b>WhatsApp:</b> 0878-4945-3748</p>
      <p><b>Email:</b> raflyisman19@gmail.com</p>
      <p><b>GitHub:</b> github.com/raflyisman19</p>
      <p><b>LinkedIn:</b> linkedin.com/in/raflyisman19</p>
    </div>
    <div class="card reveal">
      <h3>Kirim Pesan</h3>
      <input id="msgName" placeholder="Nama Anda">
      <input id="msgEmail" placeholder="Email Anda">
      <textarea id="msgText" rows="5" placeholder="Pesan Anda"></textarea>
      <button class="btn" onclick="sendMessage()">Kirim Pesan</button>
      <p id="msgStatus"></p>
    </div>
  </div>
</section>

<section id="admin">
  <h2 class="title reveal">Admin <span class="accent">Portfolio</span></h2>
  <div class="grid">
    <div class="card reveal">
      <h3>Login Admin</h3>
      <input id="email" value="admin@raflyportfolio.com" placeholder="Email">
      <input id="password" value="admin123" type="password" placeholder="Password">
      <button class="btn" onclick="login()">Login</button>
      <p id="loginStatus"></p>
    </div>
    <div class="card reveal">
      <h3>Tambah Project</h3>
      <input id="pTitle" placeholder="Judul Project">
      <input id="pCategory" placeholder="Kategori">
      <textarea id="pDesc" placeholder="Deskripsi Project"></textarea>
      <button class="btn" onclick="addProject()">Tambah Project</button>
    </div>
  </div>
  <div class="card dashboard" id="dashboardBox">
    <h3>Dashboard Admin</h3>
    <div id="dashContent"></div>
  </div>
</section>

<div class="chat card">
  <h3 class="accent">AI Assistant</h3>
  <div class="chatlog" id="chatlog">Halo, saya asisten portfolio Rafly.</div>
  <input id="chatInput" placeholder="Tanya tentang skill Rafly...">
  <button class="btn" onclick="askAI()">Kirim</button>
</div>

<footer>
  © 2026 Muhammad Rafly Isman. Network Engineer Portfolio.
</footer>

<script>
let token = localStorage.getItem("rafly_token");

function toggleTheme(){ document.body.classList.toggle("light"); }

async function loadProjects(){
  const res = await fetch("/api/projects");
  const data = await res.json();
  projectList.innerHTML = data.map(p => \`
    <div class="card project reveal active">
      <h3>\${p.title}</h3>
      <p><b class="accent">\${p.category}</b></p>
      <p>\${p.description}</p>
    </div>
  \`).join("");
}

async function sendMessage(){
  const res = await fetch("/api/contact",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:msgName.value,email:msgEmail.value,message:msgText.value})
  });
  const data = await res.json();
  msgStatus.innerText = data.message;
  msgName.value = msgEmail.value = msgText.value = "";
}

async function login(){
  const res = await fetch("/api/login",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({email:email.value,password:password.value})
  });
  const data = await res.json();
  loginStatus.innerText = data.message;
  if(data.token){ token=data.token; localStorage.setItem("rafly_token",token); loadDashboard(); }
}

async function loadDashboard(){
  if(!token) return;
  const res = await fetch("/api/dashboard",{headers:{Authorization:"Bearer "+token}});
  const data = await res.json();
  if(data.message) return;
  dashboardBox.style.display="block";
  dashContent.innerHTML = \`
    <p>Total Project: <b>\${data.totalProjects}</b></p>
    <p>Total Pesan Masuk: <b>\${data.totalMessages}</b></p>
    <h3>Pesan Masuk</h3>
    <table><tr><th>Nama</th><th>Email</th><th>Pesan</th><th>Waktu</th></tr>
    \${data.messages.map(m=>\`<tr><td>\${m.name}</td><td>\${m.email}</td><td>\${m.message}</td><td>\${m.created_at}</td></tr>\`).join("")}
    </table>
  \`;
}

async function addProject(){
  const res = await fetch("/api/projects",{
    method:"POST",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
    body:JSON.stringify({title:pTitle.value,category:pCategory.value,description:pDesc.value})
  });
  const data = await res.json();
  alert(data.message);
  loadProjects(); loadDashboard();
}

async function askAI(){
  const text = chatInput.value;
  chatlog.innerHTML += "<p><b>Anda:</b> "+text+"</p>";
  const res = await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text})});
  const data = await res.json();
  chatlog.innerHTML += "<p><b>AI:</b> "+data.reply+"</p>";
  chatInput.value="";
}

const reveals=document.querySelectorAll(".reveal");
function reveal(){ reveals.forEach(el=>{ if(el.getBoundingClientRect().top < innerHeight-80) el.classList.add("active"); }); }
addEventListener("scroll",reveal); addEventListener("load",reveal);

const c=document.getElementById("bg"),x=c.getContext("2d");let w,h,pts=[];
function resize(){w=c.width=innerWidth;h=c.height=innerHeight;pts=Array.from({length:70},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.6,vy:(Math.random()-.5)*.6}))}
function draw(){x.clearRect(0,0,w,h);pts.forEach((p,i)=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;x.beginPath();x.arc(p.x,p.y,2,0,7);x.fillStyle="rgba(0,212,255,.55)";x.fill();for(let j=i+1;j<pts.length;j++){let q=pts[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<130){x.strokeStyle="rgba(0,212,255,"+(1-d/130)*.18+")";x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke();}}});requestAnimationFrame(draw)}
resize();draw();addEventListener("resize",resize);
loadProjects(); loadDashboard();
</script>
</body>
</html>`);
});

app.listen(PORT, () => {
  console.log("Portfolio Rafly Network Engineer berjalan di http://localhost:" + PORT);
});
