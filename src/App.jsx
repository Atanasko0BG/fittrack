import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://xpmglbskbiqlonymdbou.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhwbWdsYnNrYmlxbG9ueW1kYm91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNzE0NjUsImV4cCI6MjA5NTc0NzQ2NX0.UF_hlan73BePcNO3MQvTeADBa6VdE3OMOoj3VzkPCQ4";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const today = () => new Date().toISOString().split("T")[0];
const fmtDate = (d) => new Date(d).toLocaleDateString("bg-BG", { day: "numeric", month: "short" });
const uid = () => Math.random().toString(36).slice(2, 8);

const HOME_EXERCISES = [
  "Лицеви опори","Клекове","Бурпи","Планк","Набирания",
  "Коремни преси","Мъртва тяга (без тежест)","Изпадания",
  "Напади","Скокове на въже","Велосипед","Хиперекстензии",
  "Диамантени лицеви опори","Широки клекове","Скочи клекове",
];
const MEAL_PRESETS = [
  { name:"Закуска", emoji:"🌅" }, { name:"Обяд", emoji:"☀️" },
  { name:"Вечеря", emoji:"🌙" }, { name:"Снек", emoji:"🍎" },
];
const TABS = [
  { id:"dashboard", label:"Табло",      icon:"⚡" },
  { id:"workout",   label:"Тренировка", icon:"💪" },
  { id:"nutrition", label:"Хранене",    icon:"🥗" },
  { id:"body",      label:"Тяло",       icon:"📊" },
  { id:"ai",        label:"AI Треньор", icon:"🤖" },
];

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) return <Loader text="Зареждане..." />;
  if (!session) return <AuthScreen />;
  return <MainApp session={session} />;
}

function AuthScreen() {
  const [mode, setMode]       = useState("login");
  const [email, setEmail]     = useState("");
  const [pass, setPass]       = useState("");
  const [name, setName]       = useState("");
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(""); setLoading(true);
    if (mode === "login") {
      const { error: e } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (e) setError(e.message);
    } else {
      const { data, error: e } = await supabase.auth.signUp({ email, password: pass });
      if (e) setError(e.message);
      else if (data.user) {
        await supabase.from("profiles").upsert({ id: data.user.id, name: name || "Спортист" });
      }
    }
    setLoading(false);
  };

  return (
    <div style={{ ...S.root, display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh" }}>
      <div style={{ width:"100%", maxWidth:380, padding:24 }}>
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontSize:48, marginBottom:8 }}>💪</div>
          <div style={{ fontSize:32, fontWeight:900, color:"#ADFF2F", letterSpacing:"-1px" }}>FitTrack</div>
          <div style={{ color:"#888", marginTop:4 }}>твоят личен треньор</div>
        </div>
        <div style={S.card}>
          <div style={{ display:"flex", marginBottom:20, background:"#0a0a14", borderRadius:10, padding:4 }}>
            {["login","register"].map(m => (
              <button key={m} style={{ flex:1, padding:"8px", border:"none", borderRadius:8, cursor:"pointer",
                background: mode===m ? "#ADFF2F" : "transparent",
                color: mode===m ? "#0a0a14" : "#888", fontWeight:700, fontSize:13 }}
                onClick={() => setMode(m)}>
                {m === "login" ? "Влез" : "Регистрация"}
              </button>
            ))}
          </div>
          {mode === "register" && (
            <input style={{ ...S.input, marginBottom:10 }} placeholder="Твоето име"
              value={name} onChange={e => setName(e.target.value)} />
          )}
          <input style={{ ...S.input, marginBottom:10 }} placeholder="Имейл" type="email"
            value={email} onChange={e => setEmail(e.target.value)} />
          <input style={{ ...S.input, marginBottom:16 }} placeholder="Парола (мин. 6 символа)" type="password"
            value={pass} onChange={e => setPass(e.target.value)}
            onKeyDown={e => e.key === "Enter" && submit()} />
          {error && <div style={{ color:"#FF6B35", fontSize:13, marginBottom:12 }}>{error}</div>}
          <button style={S.bigBtn} onClick={submit} disabled={loading}>
            {loading ? "..." : mode === "login" ? "Влез" : "Създай акаунт"}
          </button>
        </div>
      </div>
    </div>
  );
}

function MainApp({ session }) {
  const [tab, setTab]           = useState("dashboard");
  const [workouts, setWorkouts] = useState([]);
  const [meals, setMeals]       = useState([]);
  const [bodyStats, setBodyStats] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const userId = session.user.id;

  const loadAll = async () => {
    const [w, m, b] = await Promise.all([
      supabase.from("workouts").select("*").eq("user_id", userId).order("date"),
      supabase.from("meals").select("*").eq("user_id", userId).order("date"),
      supabase.from("body_stats").select("*").eq("user_id", userId).order("date"),
    ]);
    setWorkouts(w.data || []);
    setMeals(m.data || []);
    setBodyStats(b.data || []);
    setDataLoaded(true);
  };

  useEffect(() => { loadAll(); }, []);

  if (!dataLoaded) return <Loader text="Зареждане на данните..." />;

  const data = { workouts, meals, bodyStats };

  return (
    <div style={S.root}>
      <div style={S.bgTexture} />
      <header style={S.header}>
        <div style={S.headerInner}>
          <div>
            <div style={S.logo}>FitTrack 💪</div>
            <div style={S.logoSub}>{session.user.email}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={S.streak}>
              {workouts.some(w => w.date === today()) ? "🔥 Тренирал!" : "⚡ Тренирай"}
            </div>
            <button style={{ ...S.ghostBtn, padding:"6px 12px", fontSize:12 }}
              onClick={() => supabase.auth.signOut()}>Изход</button>
          </div>
        </div>
      </header>
      <main style={S.main}>
        {tab === "dashboard"  && <Dashboard  data={data} setTab={setTab} />}
        {tab === "workout"    && <WorkoutTab  data={data} userId={userId} reload={loadAll} />}
        {tab === "nutrition"  && <NutritionTab data={data} userId={userId} reload={loadAll} />}
        {tab === "body"       && <BodyTab      data={data} userId={userId} reload={loadAll} />}
        {tab === "ai"         && <AICoach      data={data} />}
      </main>
      <nav style={S.nav}>
        {TABS.map(t => (
          <button key={t.id}
            style={{ ...S.navBtn, ...(tab === t.id ? S.navBtnActive : {}) }}
            onClick={() => setTab(t.id)}>
            <span style={S.navIcon}>{t.icon}</span>
            <span style={{ ...S.navLabel, color: tab === t.id ? "#ADFF2F" : "#888" }}>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function Dashboard({ data, setTab }) {
  const { workouts, meals, bodyStats } = data;
  const todayWorkouts = workouts.filter(w => w.date === today());
  const todayMeals    = meals.filter(m => m.date === today());
  const todayKcal     = todayMeals.reduce((s, m) => s + (m.calories || 0), 0);
  const lastStat      = bodyStats[bodyStats.length - 1];
  const totalSets     = todayWorkouts.reduce((s, w) =>
    s + (w.exercises || []).reduce((a, e) => a + (e.sets || []).length, 0), 0);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().split("T")[0];
    return { day: d.toLocaleDateString("bg-BG", { weekday: "short" }), done: workouts.some(w => w.date === ds) };
  });

  return (
    <div style={S.page}>
      <h2 style={S.pageTitle}>Добър ден! 👋</h2>
      <Card>
        <div style={S.cardTitle}>Тази седмица</div>
        <div style={{ display:"flex", gap:8, justifyContent:"center", marginTop:10 }}>
          {weekDays.map((d, i) => (
            <div key={i} style={{ textAlign:"center" }}>
              <div style={{ width:32, height:32, borderRadius:"50%", background: d.done ? "#ADFF2F" : "#2a2a3e", margin:"0 auto", transition:"background 0.3s" }} />
              <div style={{ fontSize:10, color:"#888", marginTop:4 }}>{d.day}</div>
            </div>
          ))}
        </div>
      </Card>
      <div style={S.statGrid}>
        <StatCard icon="💪" label="Серии днес"  value={totalSets}                    color="#ADFF2F" onClick={() => setTab("workout")} />
        <StatCard icon="🔥" label="Ккал днес"   value={todayKcal}                    color="#FF6B35" onClick={() => setTab("nutrition")} />
        <StatCard icon="⚖️" label="Тегло"       value={lastStat ? `${lastStat.weight}кг` : "—"} color="#00D4FF" onClick={() => setTab("body")} />
        <StatCard icon="🏋️" label="Трен. общо"  value={workouts.length}              color="#B44FFF" onClick={() => setTab("workout")} />
      </div>
      {workouts.length > 0 && (
        <Card>
          <div style={S.cardTitle}>Последни тренировки</div>
          {workouts.slice(-3).reverse().map(w => (
            <div key={w.id} style={S.recentRow}>
              <span>💪 {fmtDate(w.date)}</span>
              <span style={{ color:"#ADFF2F" }}>{(w.exercises || []).length} упр.</span>
            </div>
          ))}
        </Card>
      )}
      <button style={S.bigBtn} onClick={() => setTab("workout")}>+ Нова тренировка</button>
    </div>
  );
}

function WorkoutTab({ data, userId, reload }) {
  const [active, setActive]     = useState(null);
  const [exSearch, setExSearch] = useState("");
  const [saving, setSaving]     = useState(false);
  const [history, setHistory]   = useState(false);

  const addExercise = (name) => {
    setActive(w => ({ ...w, exercises: [...w.exercises, { id: uid(), name, sets: [] }] }));
    setExSearch("");
  };
  const addSet = (exId) => setActive(w => ({
    ...w, exercises: w.exercises.map(e => e.id === exId ? { ...e, sets: [...e.sets, { reps: 10, weight: 0 }] } : e)
  }));
  const updateSet = (exId, idx, field, val) => setActive(w => ({
    ...w, exercises: w.exercises.map(e => e.id === exId
      ? { ...e, sets: e.sets.map((s, i) => i === idx ? { ...s, [field]: Number(val) } : s) } : e)
  }));
  const removeExercise = (exId) => setActive(w => ({ ...w, exercises: w.exercises.filter(e => e.id !== exId) }));

  const saveWorkout = async () => {
    if (!active || active.exercises.length === 0) return;
    setSaving(true);
    await supabase.from("workouts").insert({ user_id: userId, date: active.date, exercises: active.exercises });
    await reload();
    setActive(null);
    setSaving(false);
  };

  const filtered = HOME_EXERCISES.filter(e => e.toLowerCase().includes(exSearch.toLowerCase()));

  return (
    <div style={S.page}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <h2 style={S.pageTitle}>Тренировка</h2>
        <button style={S.ghostBtn} onClick={() => setHistory(!history)}>{history ? "← Назад" : "История"}</button>
      </div>

      {history ? (
        <div>
          {data.workouts.slice().reverse().map(w => (
            <Card key={w.id}>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <span style={{ color:"#ADFF2F", fontWeight:600 }}>💪 {fmtDate(w.date)}</span>
                <span style={{ color:"#888" }}>{(w.exercises||[]).length} упр. · {(w.exercises||[]).reduce((s,e)=>s+(e.sets||[]).length,0)} серии</span>
              </div>
              {(w.exercises || []).map(e => (
                <div key={e.id} style={{ marginTop:8, fontSize:13 }}>
                  <span style={{ color:"#fff" }}>{e.name}</span>
                  <span style={{ color:"#888", marginLeft:8 }}>
                    {(e.sets || []).map(s => `${s.reps}×${s.weight}кг`).join(" | ")}
                  </span>
                </div>
              ))}
            </Card>
          ))}
          {data.workouts.length === 0 && <Card><div style={{ textAlign:"center", color:"#888", padding:20 }}>Нямаш тренировки още</div></Card>}
        </div>
      ) : active ? (
        <div>
          <Card>
            <div style={S.cardTitle}>Добави упражнение</div>
            <input style={S.input} placeholder="Търси..." value={exSearch} onChange={e => setExSearch(e.target.value)} />
            <div style={{ maxHeight:160, overflowY:"auto", marginTop:8 }}>
              {filtered.map(ex => <button key={ex} style={S.exItem} onClick={() => addExercise(ex)}>{ex}</button>)}
            </div>
          </Card>
          {active.exercises.map(ex => (
            <Card key={ex.id}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={S.cardTitle}>{ex.name}</div>
                <button style={S.deleteBtn} onClick={() => removeExercise(ex.id)}>✕</button>
              </div>
              {ex.sets.map((s, i) => (
                <div key={i} style={S.setRow}>
                  <span style={{ color:"#888", width:30 }}>#{i+1}</span>
                  <input type="number" style={S.smallInput} value={s.reps} onChange={e => updateSet(ex.id, i, "reps", e.target.value)} />
                  <span style={{ color:"#888", fontSize:12 }}>пов.</span>
                  <input type="number" style={S.smallInput} value={s.weight} onChange={e => updateSet(ex.id, i, "weight", e.target.value)} />
                  <span style={{ color:"#888", fontSize:12 }}>кг</span>
                </div>
              ))}
              <button style={S.addSetBtn} onClick={() => addSet(ex.id)}>+ Серия</button>
            </Card>
          ))}
          <div style={{ display:"flex", gap:10 }}>
            <button style={{ ...S.bigBtn, flex:1 }} onClick={saveWorkout} disabled={saving}>
              {saving ? "Запазване..." : "✅ Запази тренировката"}
            </button>
            <button style={{ ...S.ghostBtn, padding:"14px 16px" }} onClick={() => setActive(null)}>Откажи</button>
          </div>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <button style={S.bigBtn} onClick={() => setActive({ date: today(), exercises: [] })}>+ Нова тренировка</button>
          {data.workouts.length === 0 && <Card><div style={{ textAlign:"center", color:"#888", padding:20 }}>Нямаш тренировки. Натисни горе! 💪</div></Card>}
          {data.workouts.slice(-3).reverse().map(w => (
            <Card key={w.id}>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <span style={{ color:"#ADFF2F", fontWeight:600 }}>💪 {fmtDate(w.date)}</span>
                <span style={{ color:"#888" }}>{(w.exercises||[]).length} упр.</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function NutritionTab({ data, userId, reload }) {
  const [form, setForm]   = useState({ name:"", calories:"", protein:"", carbs:"", fat:"", meal:"Закуска" });
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const todayMeals = data.meals.filter(m => m.date === today());
  const totals = todayMeals.reduce((a, m) => ({
    kcal: a.kcal + (m.calories||0), protein: a.protein + (m.protein||0),
    carbs: a.carbs + (m.carbs||0), fat: a.fat + (m.fat||0),
  }), { kcal:0, protein:0, carbs:0, fat:0 });

  const addMeal = async () => {
    if (!form.name || !form.calories) return;
    setSaving(true);
    await supabase.from("meals").insert({
      user_id: userId, date: today(), ...form,
      calories: +form.calories, protein: +form.protein, carbs: +form.carbs, fat: +form.fat,
    });
    await reload();
    setForm({ name:"", calories:"", protein:"", carbs:"", fat:"", meal:"Закуска" });
    setAdding(false);
    setSaving(false);
  };

  const removeMeal = async (id) => {
    await supabase.from("meals").delete().eq("id", id);
    await reload();
  };

  return (
    <div style={S.page}>
      <h2 style={S.pageTitle}>Хранене</h2>
      <Card>
        <div style={{ textAlign:"center" }}>
          <CalRing value={totals.kcal} goal={2200} />
          <div style={{ color:"#888", marginTop:8, fontSize:13 }}>от 2200 ккал дневна цел</div>
        </div>
        <div style={S.macroRow}>
          <MacroBadge label="Протеин"       value={totals.protein} unit="г" color="#ADFF2F" />
          <MacroBadge label="Въглехидрати"  value={totals.carbs}   unit="г" color="#FF6B35" />
          <MacroBadge label="Мазнини"       value={totals.fat}     unit="г" color="#00D4FF" />
        </div>
      </Card>
      <button style={S.bigBtn} onClick={() => setAdding(!adding)}>{adding ? "Откажи" : "+ Добави храна"}</button>
      {adding && (
        <Card>
          <div style={S.cardTitle}>Нова храна</div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:10 }}>
            {MEAL_PRESETS.map(p => (
              <button key={p.name}
                style={{ ...S.chipBtn, ...(form.meal === p.name ? S.chipBtnActive : {}) }}
                onClick={() => setForm(f => ({ ...f, meal: p.name }))}>
                {p.emoji} {p.name}
              </button>
            ))}
          </div>
          <input style={S.input} placeholder="Наименование" value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <div style={{ display:"flex", gap:8, marginTop:8 }}>
            <input style={{ ...S.input, flex:1 }} type="number" placeholder="Ккал"
              value={form.calories} onChange={e => setForm(f => ({ ...f, calories: e.target.value }))} />
            <input style={{ ...S.input, flex:1 }} type="number" placeholder="Протеин г"
              value={form.protein} onChange={e => setForm(f => ({ ...f, protein: e.target.value }))} />
          </div>
          <div style={{ display:"flex", gap:8, marginTop:8 }}>
            <input style={{ ...S.input, flex:1 }} type="number" placeholder="Въглехидрати г"
              value={form.carbs} onChange={e => setForm(f => ({ ...f, carbs: e.target.value }))} />
            <input style={{ ...S.input, flex:1 }} type="number" placeholder="Мазнини г"
              value={form.fat} onChange={e => setForm(f => ({ ...f, fat: e.target.value }))} />
          </div>
          <button style={{ ...S.bigBtn, marginTop:12 }} onClick={addMeal} disabled={saving}>
            {saving ? "Запазване..." : "Запази"}
          </button>
        </Card>
      )}
      {todayMeals.map(m => (
        <Card key={m.id}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <div style={{ color:"#fff", fontWeight:600 }}>{m.name}</div>
              <div style={{ color:"#888", fontSize:12, marginTop:2 }}>
                {m.meal} · {m.calories} ккал
                {m.protein ? ` · П:${m.protein}г` : ""}
                {m.carbs   ? ` · В:${m.carbs}г`   : ""}
                {m.fat     ? ` · М:${m.fat}г`     : ""}
              </div>
            </div>
            <button style={S.deleteBtn} onClick={() => removeMeal(m.id)}>✕</button>
          </div>
        </Card>
      ))}
      {todayMeals.length === 0 && !adding && (
        <Card><div style={{ textAlign:"center", color:"#888", padding:20 }}>Нямаш храна за днес 🥗</div></Card>
      )}
    </div>
  );
}

function BodyTab({ data, userId, reload }) {
  const [form, setForm]   = useState({ weight:"", waist:"", chest:"", hips:"" });
  const [saving, setSaving] = useState(false);

  const addStat = async () => {
    if (!form.weight) return;
    setSaving(true);
    await supabase.from("body_stats").insert({
      user_id: userId, date: today(),
      weight: +form.weight,
      waist:  form.waist  ? +form.waist  : null,
      chest:  form.chest  ? +form.chest  : null,
      hips:   form.hips   ? +form.hips   : null,
    });
    await reload();
    setForm({ weight:"", waist:"", chest:"", hips:"" });
    setSaving(false);
  };

  const stats  = data.bodyStats;
  const last   = stats[stats.length - 1];
  const prev   = stats[stats.length - 2];
  const diff   = last && prev ? (last.weight - prev.weight).toFixed(1) : null;

  return (
    <div style={S.page}>
      <h2 style={S.pageTitle}>Тяло & Мерки</h2>
      {last && (
        <Card>
          <div style={S.cardTitle}>Последно — {fmtDate(last.date)}</div>
          <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginTop:10 }}>
            <BigStat label="Тегло" value={`${last.weight}кг`} color="#ADFF2F" />
            {last.waist && <BigStat label="Талия" value={`${last.waist}см`} color="#00D4FF" />}
            {last.chest && <BigStat label="Гърди" value={`${last.chest}см`} color="#FF6B35" />}
            {last.hips  && <BigStat label="Ханш"  value={`${last.hips}см`}  color="#B44FFF" />}
          </div>
          {diff !== null && (
            <div style={{ marginTop:10, fontSize:13, color: +diff < 0 ? "#ADFF2F" : "#FF6B35" }}>
              {+diff < 0 ? "▼" : "▲"} {Math.abs(diff)}кг от предишното измерване
            </div>
          )}
        </Card>
      )}
      {stats.length > 1 && <WeightChart stats={stats} />}
      <Card>
        <div style={S.cardTitle}>Добави измерване</div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:8 }}>
          {[["weight","Тегло (кг) *"],["waist","Талия (см)"],["chest","Гърди (см)"],["hips","Ханш (см)"]].map(([f,p]) => (
            <input key={f} style={{ ...S.input, flex:"1 1 120px" }} type="number" placeholder={p}
              value={form[f]} onChange={e => setForm(prev => ({ ...prev, [f]: e.target.value }))} />
          ))}
        </div>
        <button style={{ ...S.bigBtn, marginTop:12 }} onClick={addStat} disabled={saving}>
          {saving ? "Запазване..." : "Запази измерването"}
        </button>
      </Card>
    </div>
  );
}

function AICoach({ data }) {
  const [messages, setMessages] = useState([
    { role:"assistant", text:"Здравей! Аз съм твоят AI треньор 💪 Виждам твоите тренировки, хранене и мерки. Питай ме всичко!" }
  ]);
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const buildContext = () => {
    const lw = data.workouts.slice(-5);
    const tm = data.meals.filter(m => m.date === today());
    const ls = data.bodyStats[data.bodyStats.length - 1];
    return `Потребителят тренира вкъщи. Данни:\n\nПОСЛЕДНИ ТРЕНИРОВКИ:\n${
      lw.map(w => `- ${fmtDate(w.date)}: ${(w.exercises||[]).map(e => `${e.name} (${(e.sets||[]).length} серии)`).join(", ")}`).join("\n") || "Няма"
    }\n\nХРАНЕНЕ ДНЕС:\n${
      tm.map(m => `- ${m.meal}: ${m.name} (${m.calories}ккал)`).join("\n") || "Няма"
    }\n\nМЕРКИ:\n${
      ls ? `Тегло:${ls.weight}кг, Талия:${ls.waist||"—"}см` : "Няма"
    }\n\nОтговаряй на БЪЛГАРСКИ. Бъди конкретен, мотивиращ и практичен.`;
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const msg = input.trim(); setInput("");
    setMessages(m => [...m, { role:"user", text:msg }]);
    setLoading(true);
    try {
      const hist = messages.slice(-6).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.text }));
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          system: buildContext(),
          messages: [...hist, { role:"user", content:msg }],
        }),
      });
      const d = await res.json();
      const text = d.content?.map(c => c.text || "").join("") || "Грешка.";
      setMessages(m => [...m, { role:"assistant", text }]);
    } catch {
      setMessages(m => [...m, { role:"assistant", text:"Грешка. Опитай пак!" }]);
    }
    setLoading(false);
  };

  const quickPrompts = ["Какво да тренирам днес?","Анализирай прогреса ми","План за тази седмица","Как да подобря храненето?"];

  return (
    <div style={{ ...S.page, display:"flex", flexDirection:"column", height:"calc(100vh - 160px)" }}>
      <h2 style={S.pageTitle}>🤖 AI Треньор</h2>
      {messages.length <= 1 && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
          {quickPrompts.map(q => <button key={q} style={S.chipBtn} onClick={() => setInput(q)}>{q}</button>)}
        </div>
      )}
      <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:12, paddingBottom:8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display:"flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth:"85%", padding:"12px 16px", fontSize:14, lineHeight:1.5, whiteSpace:"pre-wrap",
              borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background: m.role === "user" ? "#ADFF2F" : "#1e1e2e",
              color: m.role === "user" ? "#0a0a14" : "#e0e0e0",
              border: m.role === "assistant" ? "1px solid #2a2a3e" : "none",
            }}>{m.text}</div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex" }}>
            <div style={{ background:"#1e1e2e", border:"1px solid #2a2a3e", borderRadius:"18px 18px 18px 4px", padding:"12px 16px", color:"#888" }}>
              Мисля...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div style={{ display:"flex", gap:8, paddingTop:8 }}>
        <input style={{ ...S.input, flex:1 }} placeholder="Питай треньора..."
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()} />
        <button style={{ ...S.bigBtn, padding:"0 20px", margin:0, flexShrink:0, width:"auto" }}
          onClick={send} disabled={loading}>➤</button>
      </div>
    </div>
  );
}

function Loader({ text }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", background:"#0a0a14", color:"#888", flexDirection:"column", gap:12 }}>
      <div style={{ fontSize:48 }}>💪</div>
      <div>{text}</div>
    </div>
  );
}
function Card({ children, style }) { return <div style={{ ...S.card, ...style }}>{children}</div>; }
function StatCard({ icon, label, value, color, onClick }) {
  return <div style={S.statCard} onClick={onClick}><div style={{ fontSize:28 }}>{icon}</div><div style={{ color, fontSize:22, fontWeight:700, marginTop:4 }}>{value}</div><div style={{ color:"#888", fontSize:11, marginTop:2 }}>{label}</div></div>;
}
function BigStat({ label, value, color }) {
  return <div style={{ textAlign:"center" }}><div style={{ color, fontSize:24, fontWeight:700 }}>{value}</div><div style={{ color:"#888", fontSize:11, marginTop:2 }}>{label}</div></div>;
}
function MacroBadge({ label, value, unit, color }) {
  return <div style={{ textAlign:"center", flex:1 }}><div style={{ color, fontSize:20, fontWeight:700 }}>{value}<span style={{ fontSize:12 }}>{unit}</span></div><div style={{ color:"#888", fontSize:11 }}>{label}</div></div>;
}
function CalRing({ value, goal }) {
  const r=54, cx=64, cy=64, circ=2*Math.PI*r, dash=circ*Math.min(value/goal,1);
  return (
    <svg width="128" height="128" style={{ display:"block", margin:"0 auto" }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e1e2e" strokeWidth="10"/>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FF6B35" strokeWidth="10"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`}/>
      <text x={cx} y={cy-8} textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700">{value}</text>
      <text x={cx} y={cy+12} textAnchor="middle" fill="#888" fontSize="11">ккал</text>
    </svg>
  );
}
function WeightChart({ stats }) {
  const last10=stats.slice(-10), weights=last10.map(s=>s.weight);
  const min=Math.min(...weights)-1, max=Math.max(...weights)+1;
  const W=300, H=100, pad=20;
  const x = i => pad+(i/(last10.length-1))*(W-pad*2);
  const y = v => H-pad-((v-min)/(max-min))*(H-pad*2);
  return (
    <Card>
      <div style={S.cardTitle}>Тегло — последни {last10.length} записа</div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ marginTop:8 }}>
        <polyline points={last10.map((s,i)=>`${x(i)},${y(s.weight)}`).join(" ")} fill="none" stroke="#ADFF2F" strokeWidth="2" strokeLinejoin="round"/>
        {last10.map((s,i)=>(
          <g key={i}>
            <circle cx={x(i)} cy={y(s.weight)} r="4" fill="#ADFF2F"/>
            <text x={x(i)} y={y(s.weight)-8} textAnchor="middle" fill="#888" fontSize="9">{s.weight}</text>
          </g>
        ))}
      </svg>
    </Card>
  );
}

const S = {
  root:{background:"#0a0a14",minHeight:"100vh",fontFamily:"'DM Sans','Segoe UI',sans-serif",color:"#e0e0e0",position:"relative",maxWidth:480,margin:"0 auto"},
  bgTexture:{position:"fixed",inset:0,zIndex:0,background:"radial-gradient(ellipse at 20% 20%,rgba(173,255,47,0.04) 0%,transparent 50%),radial-gradient(ellipse at 80% 80%,rgba(0,212,255,0.04) 0%,transparent 50%)",pointerEvents:"none"},
  header:{background:"rgba(10,10,20,0.95)",borderBottom:"1px solid #1e1e2e",padding:"16px 20px",position:"sticky",top:0,zIndex:10,backdropFilter:"blur(12px)"},
  headerInner:{display:"flex",justifyContent:"space-between",alignItems:"center"},
  logo:{fontSize:20,fontWeight:800,color:"#ADFF2F",letterSpacing:"-0.5px"},
  logoSub:{fontSize:11,color:"#888",marginTop:1},
  streak:{fontSize:12,color:"#FF6B35",fontWeight:600},
  main:{padding:"16px 16px 100px",position:"relative",zIndex:1},
  nav:{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:"rgba(10,10,20,0.97)",borderTop:"1px solid #1e1e2e",display:"flex",backdropFilter:"blur(12px)",zIndex:20},
  navBtn:{flex:1,background:"none",border:"none",padding:"10px 4px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center"},
  navBtnActive:{background:"rgba(173,255,47,0.06)"},
  navIcon:{fontSize:20},
  navLabel:{fontSize:10,marginTop:2},
  page:{display:"flex",flexDirection:"column",gap:12},
  pageTitle:{fontSize:24,fontWeight:800,color:"#fff",margin:0,letterSpacing:"-0.5px"},
  card:{background:"#13131f",border:"1px solid #1e1e2e",borderRadius:16,padding:16},
  cardTitle:{fontSize:12,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:"0.05em"},
  statGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10},
  statCard:{background:"#13131f",border:"1px solid #1e1e2e",borderRadius:16,padding:16,cursor:"pointer"},
  recentRow:{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid #1e1e2e",fontSize:14},
  bigBtn:{background:"#ADFF2F",color:"#0a0a14",border:"none",borderRadius:14,padding:16,fontSize:15,fontWeight:800,cursor:"pointer",width:"100%"},
  ghostBtn:{background:"transparent",color:"#ADFF2F",border:"1px solid #ADFF2F",borderRadius:12,padding:"10px 16px",fontSize:13,fontWeight:600,cursor:"pointer"},
  deleteBtn:{background:"transparent",color:"#FF6B35",border:"none",cursor:"pointer",fontSize:16,padding:"0 4px"},
  input:{background:"#0a0a14",border:"1px solid #2a2a3e",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:14,outline:"none",width:"100%",boxSizing:"border-box"},
  smallInput:{background:"#0a0a14",border:"1px solid #2a2a3e",borderRadius:8,padding:"6px 10px",color:"#fff",fontSize:14,outline:"none",width:64,textAlign:"center"},
  setRow:{display:"flex",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #1e1e2e"},
  addSetBtn:{background:"transparent",border:"1px dashed #2a2a3e",color:"#888",borderRadius:8,padding:"8px 14px",cursor:"pointer",marginTop:8,fontSize:13},
  exItem:{display:"block",width:"100%",background:"transparent",border:"none",borderBottom:"1px solid #1e1e2e",color:"#e0e0e0",padding:"10px 0",cursor:"pointer",textAlign:"left",fontSize:14},
  chipBtn:{background:"#1e1e2e",border:"1px solid #2a2a3e",color:"#e0e0e0",borderRadius:20,padding:"6px 12px",cursor:"pointer",fontSize:12},
  chipBtnActive:{background:"#ADFF2F",color:"#0a0a14",border:"1px solid #ADFF2F"},
  macroRow:{display:"flex",justifyContent:"space-around",marginTop:16,paddingTop:16,borderTop:"1px solid #1e1e2e"},
};
