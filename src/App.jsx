import { useState, useEffect, useRef, useCallback } from "react";

const BIRTHDAY_DATE = new Date("2026-05-26T00:00:00");

function useCountdown(target) {
  const [time, setTime] = useState({ days: 0, hrs: 0, min: 0 });
  useEffect(() => {
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setTime({ days: 0, hrs: 0, min: 0 }); return; }
      setTime({
        days: Math.floor(diff / 86400000),
        hrs: Math.floor((diff % 86400000) / 3600000),
        min: Math.floor((diff % 3600000) / 60000),
      });
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [target]);
  return time;
}

const pad = n => String(n).padStart(2, "0");

// ── Happy Birthday Song (Web Audio API) ───────────────────────────
function useBirthdaySong() {
  const ctxRef = useRef(null);
  const nodesRef = useRef([]);
  const [playing, setPlaying] = useState(false);

  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return ctxRef.current;
  };

  const NOTES = [
    [392,0.4],[392,0.2],[440,0.6],[392,0.6],[523,0.6],[494,1.2],[0,0.2],
    [392,0.4],[392,0.2],[440,0.6],[392,0.6],[587,0.6],[523,1.2],[0,0.2],
    [392,0.4],[392,0.2],[784,0.6],[659,0.6],[523,0.6],[494,0.6],[440,1.0],[0,0.2],
    [698,0.4],[698,0.2],[659,0.6],[523,0.6],[587,0.6],[523,1.4],
  ];

  const play = useCallback(() => {
    const ctx = getCtx();
    if (ctx.state === "suspended") ctx.resume();
    nodesRef.current.forEach(n => { try { n.stop(); } catch(e) {} });
    nodesRef.current = [];
    const BPM = 100, beat = 60 / BPM;
    let t = ctx.currentTime + 0.05;
    NOTES.forEach(([freq, dur]) => {
      if (freq === 0) { t += dur * beat; return; }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
      gain.gain.setValueAtTime(0.35, t + dur * beat - 0.05);
      gain.gain.linearRampToValueAtTime(0, t + dur * beat);
      osc.start(t); osc.stop(t + dur * beat + 0.01);
      nodesRef.current.push(osc);
      t += dur * beat;
    });
    setPlaying(true);
    const totalDur = NOTES.reduce((s,[,d]) => s + d, 0) * beat * 1000 + 200;
    setTimeout(() => setPlaying(false), totalDur);
  }, []);

  const stop = useCallback(() => {
    nodesRef.current.forEach(n => { try { n.stop(); } catch(e) {} });
    nodesRef.current = [];
    setPlaying(false);
  }, []);

  useEffect(() => () => stop(), []);
  return { play, stop, playing };
}

function MusicBtn({ play, stop, playing }) {
  return (
    <button
      onClick={playing ? stop : play}
      title={playing ? "Song band karo" : "Happy Birthday bajao"}
      style={{
        position:"fixed", bottom:"clamp(14px,3vh,22px)", right:"clamp(14px,4vw,22px)",
        width:"clamp(44px,12vw,54px)", height:"clamp(44px,12vw,54px)",
        borderRadius:"50%", border:"2px solid #ec4899",
        background: playing ? "linear-gradient(135deg,#ec4899,#8b5cf6)" : "#1a0a2edd",
        backdropFilter:"blur(8px)",
        color:"#fff", fontSize:"clamp(18px,5vw,22px)",
        cursor:"pointer", zIndex:100,
        boxShadow: playing ? "0 0 18px #ec489999" : "0 2px 12px #00000066",
        transition:"all .3s",
        display:"flex", alignItems:"center", justifyContent:"center",
        animation: playing ? "musicPulse 1.2s ease-in-out infinite" : "none",
      }}
    >
      {playing ? "🎵" : "🎶"}
      <style>{`@keyframes musicPulse{0%,100%{box-shadow:0 0 14px #ec489999}50%{box-shadow:0 0 28px #ec4899cc}}`}</style>
    </button>
  );
}

function Particles({ count = 40 }) {
  const colors = ["#ff6b9d","#c084fc","#60a5fa","#34d399","#fbbf24","#f87171"];
  const items = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 4}s`,
    dur: `${4 + Math.random() * 5}s`,
    color: colors[i % colors.length],
    size: 5 + Math.random() * 9,
    shape: Math.random() > 0.5 ? "50%" : "2px",
  }));
  return (
    <div style={{ position:"fixed", inset:0, overflow:"hidden", pointerEvents:"none", zIndex:0 }}>
      {items.map(p => (
        <div key={p.id} style={{
          position:"absolute", top:"-20px", left: p.left,
          width: p.size, height: p.size,
          borderRadius: p.shape,
          background: p.color, opacity: 0.75,
          animation: `fall ${p.dur} ${p.delay} linear infinite`,
        }} />
      ))}
      <style>{`@keyframes fall{0%{transform:translateY(-20px) rotate(0deg);opacity:.9}100%{transform:translateY(105vh) rotate(720deg);opacity:0}}`}</style>
    </div>
  );
}

function Lights() {
  const dots = ["#ef4444","#eab308","#38bdf8","#22c55e","#f97316","#a78bfa","#ef4444","#eab308","#38bdf8","#22c55e"];
  return (
    <div style={{ display:"flex", justifyContent:"space-around", alignItems:"center", padding:"clamp(8px,2vh,14px) 16px 4px", position:"relative", flexShrink:0 }}>
      {dots.map((c,i) => (
        <div key={i} style={{
          width:"clamp(10px,3vw,16px)", height:"clamp(10px,3vw,16px)", borderRadius:"50%", background:c,
          boxShadow:`0 0 10px 4px ${c}99`,
          animation:`blink 1.2s ${i*0.15}s ease-in-out infinite alternate`,
        }} />
      ))}
      <style>{`@keyframes blink{from{opacity:.35}to{opacity:1}}`}</style>
    </div>
  );
}

function Bunny({ size = 80 }) {
  return <div style={{ fontSize:`clamp(${size*0.55}px, ${size*0.13}vw + ${size*0.45}px, ${size}px)`, lineHeight:1, userSelect:"none" }}>🐰🐰</div>;
}

function Dots({ total, active }) {
  return (
    <div style={{ display:"flex", gap:8, justifyContent:"center", marginBottom:"clamp(10px,2vh,18px)", flexShrink:0 }}>
      {Array.from({length:total},(_,i) => (
        <div key={i} style={{
          width:10, height:10, borderRadius:"50%",
          background: i === active ? "#ec4899" : "#ffffff33",
          transition:"background .3s",
        }} />
      ))}
    </div>
  );
}

function Btn({ onClick, children, style={} }) {
  return (
    <button
      style={{
        margin:"0 clamp(12px,4vw,28px) clamp(16px,3vh,32px)",
        padding:"clamp(12px,2vh,18px) clamp(18px,5vw,28px)",
        borderRadius:50,
        border:"none",
        background:"linear-gradient(135deg,#ec4899,#8b5cf6)",
        color:"#fff",
        fontWeight:700,
        fontSize:"clamp(14px,4vw,17px)",
        cursor:"pointer",
        boxShadow:"0 4px 24px #ec489966",
        letterSpacing:.5,
        flexShrink:0,
        ...style,
      }}
      onClick={onClick}
    >{children}</button>
  );
}

// ── Screens ──────────────────────────────────────────────────────

function ScreenCountdown({ onNext }) {
  const time = useCountdown(BIRTHDAY_DATE);
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <p style={S.label}>SOMEONE CRAFTED SOMETHING MAGICAL FOR</p>
        <h1 style={S.name}>Neelam<br/>Chaudhary</h1>
        <div style={{ width:60, height:2, background:"#ffffff44", margin:"clamp(14px,3vh,26px) auto" }} />
        <p style={{ ...S.label, marginBottom:"clamp(10px,2vh,18px)" }}>THE MAGIC BEGINS IN</p>
        <div style={{ display:"flex", gap:"clamp(6px,2vw,14px)", justifyContent:"center", alignItems:"flex-start" }}>
          {[["DAYS", time.days],["HRS", time.hrs],["MIN", time.min]].map(([l,v],i) => (
            <div key={i} style={{ textAlign:"center" }}>
              <span style={S.countNum}>{pad(v)}</span>
              {i < 2 && <span style={{ ...S.countNum, opacity:.5, margin:"0 2px" }}>:</span>}
              <p style={{ ...S.label, marginTop:4 }}>{l}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex:1 }} />
      <Btn onClick={onNext}>Can't wait? Peek now 👀</Btn>
    </div>
  );
}

function ScreenBond({ onNext }) {
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <Bunny size={80} />
        <p style={{ ...S.bodyText, marginTop:"clamp(16px,3vh,28px)" }}>
          Our bond in three words —<br/>
          <strong style={{ color:"#f9a8d4" }}>Sweet, Loyal &amp; My Rock</strong>
        </p>
      </div>
      <div style={{ flex:1 }} />
      <Dots total={4} active={0} />
      <Btn onClick={onNext}>Next →</Btn>
    </div>
  );
}

function ScreenHappyBirthday({ onNext }) {
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <div style={{ fontSize:"clamp(60px,18vw,100px)", lineHeight:1 }}>🎉</div>
        <p style={{ ...S.bodyText, marginTop:"clamp(14px,3vh,24px)", fontSize:"clamp(18px,5.5vw,26px)" }}>
          Happy Birthday,<br/>
          <span style={{ color:"#f9a8d4", fontStyle:"italic" }}>Neelam Chaudhary!</span>
        </p>
      </div>
      <div style={{ flex:1 }} />
      <Dots total={4} active={1} />
      <Btn onClick={onNext}>Next →</Btn>
    </div>
  );
}

function ScreenSpecial({ onNext }) {
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <Bunny size={80} />
        <p style={{ ...S.bodyText, marginTop:"clamp(14px,3vh,24px)" }}>
          I made something special<br/>just for you...
        </p>
      </div>
      <div style={{ flex:1 }} />
      <Dots total={4} active={3} />
      <Btn onClick={onNext}>Let's Go! 🎉</Btn>
    </div>
  );
}

function ScreenLights({ onNext }) {
  return (
    <div style={S.screen}>
      <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>
        <p style={{ ...S.bodyText, textAlign:"center", padding:"0 24px" }}>Let's Celebrate! 🎊</p>
      </div>
      <Btn onClick={onNext}>Turn On the Lights 💡</Btn>
    </div>
  );
}

function ScreenBalloons({ onNext }) {
  const words = ["You", "are", "so", "special!"];
  const colors = ["#8b5cf6","#4ade80","#60a5fa","#f472b6"];
  const msgs = [
    "You are one of a kind! 💜",
    "You make everything better! 💚",
    "You light up every room! 💙",
    "You are SO special! 💖",
  ];
  const [popped, setPopped] = useState([false,false,false,false]);
  const [shownMsg, setShownMsg] = useState(null);

  const pop = i => {
    if (popped[i]) return;
    const next = [...popped]; next[i] = true; setPopped(next);
    setShownMsg(msgs[i]);
    setTimeout(() => setShownMsg(null), 2000);
  };

  return (
    <div style={S.screen}>
      <Lights />
      <div style={{ flex:1 }} />

      {shownMsg && (
        <div style={{
          position:"absolute", top:"clamp(60px,14vh,110px)", left:0, right:0,
          textAlign:"center", zIndex:10,
          color:"#fff", fontWeight:700,
          fontSize:"clamp(15px,4.5vw,20px)",
          background:"linear-gradient(135deg,#ec489988,#8b5cf688)",
          backdropFilter:"blur(8px)",
          margin:"0 clamp(16px,5vw,40px)",
          padding:"12px 20px", borderRadius:16,
          animation:"fadeIn .3s ease",
        }}>{shownMsg}</div>
      )}

      <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"center", gap:"clamp(10px,3vw,20px)", padding:"0 clamp(10px,4vw,20px)", minHeight:"clamp(160px,30vh,240px)", flexShrink:0 }}>
        {words.map((w,i) => (
          <div key={i} style={{ display:"flex", flexDirection:"column", alignItems:"center", cursor:"pointer" }} onClick={() => pop(i)}>
            {popped[i]
              ? <div style={{ fontSize:"clamp(22px,7vw,36px)", animation:"popAnim .3s ease" }}>💥</div>
              : (
                <div style={{
                  width:"clamp(55px,16vw,78px)", height:"clamp(65px,19vw,92px)",
                  borderRadius:"50% 50% 50% 50% / 60% 60% 40% 40%",
                  background: colors[i],
                  boxShadow:`0 0 20px ${colors[i]}88`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  transition:"transform .15s",
                }}>
                  <span style={{ color:"#fff", fontWeight:700, fontSize:"clamp(11px,3vw,14px)" }}>{w}</span>
                </div>
              )
            }
            {!popped[i] && <div style={{ width:1, height:"clamp(40px,8vh,65px)", background:"#ffffff44" }} />}
          </div>
        ))}
      </div>

      <div style={{ flex:1 }} />
      <Btn onClick={onNext}>Next →</Btn>
      <style>{`
        @keyframes popAnim{0%{transform:scale(0.5)}100%{transform:scale(1.2)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
      `}</style>
    </div>
  );
}

function ScreenCake({ onNext }) {
  const [blown, setBlown] = useState(false);
  return (
    <div style={S.screen}>
      <Lights />
      <BirthdayBanner />
      <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ fontSize:"clamp(90px,28vw,150px)", filter:"drop-shadow(0 0 30px #8b5cf655)", userSelect:"none" }}>🎂</div>
      </div>
      <Btn onClick={() => { setBlown(true); setTimeout(onNext, 700); }}>
        {blown ? "Candles blown! 🎉" : "Blow the Candles 🕯️"}
      </Btn>
    </div>
  );
}

function ScreenCutCake({ onNext }) {
  const [cut, setCut] = useState(false);
  return (
    <div style={S.screen}>
      <Lights />
      <BirthdayBanner />
      <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ fontSize: cut ? "clamp(80px,22vw,120px)" : "clamp(90px,28vw,150px)", filter:"drop-shadow(0 0 30px #ec489966)", userSelect:"none", transition:"font-size .3s" }}>
          {cut ? "🍰" : "🎂"}
        </div>
      </div>
      <Btn onClick={() => { setCut(true); setTimeout(onNext, 900); }}>
        {cut ? "Enjoy! 🍰" : "Cut the Cake 🔪"}
      </Btn>
    </div>
  );
}

function ScreenEnvelope({ onNext }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <p style={{ ...S.bodyText, marginBottom:"clamp(20px,4vh,36px)" }}>A Message From My Heart 💝</p>
        <div
          onClick={() => { setOpen(true); setTimeout(onNext, 700); }}
          style={{
            fontSize: open ? "clamp(70px,22vw,110px)" : "clamp(80px,25vw,120px)",
            cursor:"pointer",
            transition:"all .4s",
            filter:"drop-shadow(0 0 20px #f9a8d4aa)",
            userSelect:"none",
            display:"inline-block",
            animation: open ? "none" : "float 2s ease-in-out infinite",
          }}
        >
          {open ? "💌" : "✉️"}
        </div>
        <p style={{ color:"#ffffff55", fontSize:"clamp(12px,3.5vw,14px)", marginTop:16 }}>Tap to open</p>
      </div>
      <div style={{ flex:1 }} />
      <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}`}</style>
    </div>
  );
}

function ScreenLetter() {
  return (
    <div style={{ ...S.screen, overflowY:"auto" }}>
      <Particles count={25} />
      <div style={{
        margin:"clamp(20px,4vh,36px) clamp(14px,5vw,28px)",
        background:"#fffbf0",
        borderRadius:20,
        border:"2px solid #c9a84c",
        padding:"clamp(20px,4vh,36px) clamp(16px,5vw,28px)",
        color:"#2d1a00",
        fontFamily:"'Georgia', serif",
        fontSize:"clamp(13px,3.8vw,16px)",
        lineHeight:1.9,
        textAlign:"center",
        boxShadow:"0 0 40px #c9a84c44",
        position:"relative", zIndex:1,
      }}>
        <p><em>Dear Neelam Chaudhary,</em></p>
        <p>Happy Birthday to someone truly special! 🎂</p>
        <p>You are <strong>Sweet, Loyal, My rock</strong>, and I'm so grateful to have you in my life.</p>
        <p>You bring so much warmth and sweetness into my world. Every moment with you is precious.</p>
        <p>On your special day, I wish you all the happiness, love, and joy that you deserve. May this year bring you countless beautiful moments and wonderful memories.</p>
        <p>Here's to celebrating you today and always! 🎉</p>
        <br/>
        <p>With love and best wishes,</p>
        <p><strong>Your Special Someone 💝</strong></p>
        <div style={{ fontSize:"clamp(34px,10vw,52px)", marginTop:8 }}>🐰🐰</div>
      </div>
    </div>
  );
}

function BirthdayBanner() {
  const text = "HAPPY BIRTHDAY";
  const colors = ["#ef4444","#f97316","#eab308","#22c55e","#3b82f6","#8b5cf6"];
  return (
    <div style={{ textAlign:"center", padding:"clamp(4px,1vh,8px) 0 0", letterSpacing:"clamp(2px,1vw,5px)", fontSize:"clamp(13px,4vw,19px)", fontWeight:700, flexShrink:0 }}>
      {text.split("").map((c,i) => (
        <span key={i} style={{ color: colors[i%6] }}>{c}</span>
      ))}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────
const S = {
  screen: {
    display:"flex", flexDirection:"column",
    flex:1, minHeight:0,
    position:"relative",
    width:"100%",
  },
  name: {
    fontFamily:"'Georgia', serif",
    fontStyle:"italic",
    fontSize:"clamp(32px,10vw,52px)",
    color:"#fff",
    margin:"clamp(8px,2vh,14px) 0",
    lineHeight:1.1,
  },
  label: {
    color:"#ffffff88",
    fontSize:"clamp(9px,2.5vw,12px)",
    letterSpacing:"clamp(1px,0.8vw,3px)",
    fontFamily:"sans-serif",
    margin:0,
    marginBottom:8,
  },
  countNum: {
    fontSize:"clamp(36px,12vw,58px)",
    fontWeight:700,
    color:"#fff",
    fontFamily:"'Georgia', serif",
  },
  bodyText: {
    color:"#fff",
    fontSize:"clamp(16px,5vw,22px)",
    fontWeight:600,
    lineHeight:1.5,
    margin:0,
  },
};

const SCREENS = [
  ScreenCountdown,
  ScreenBond,
  ScreenHappyBirthday,
  ScreenSpecial,
  ScreenLights,
  ScreenBalloons,
  ScreenCake,
  ScreenCutCake,
  ScreenEnvelope,
  ScreenLetter,
];

export default function App() {
  const [screen, setScreen] = useState(0);
  const next = () => setScreen(s => Math.min(s + 1, SCREENS.length - 1));
  const Screen = SCREENS[screen];
  const { play, stop, playing } = useBirthdaySong();

  return (
    <div style={{
      minHeight:"100dvh",
      width:"100%",
      display:"flex",
      flexDirection:"column",
      background:"linear-gradient(160deg,#0d0d2b 0%,#1a0a2e 100%)",
      overflow:"hidden",
      position:"relative",
    }}>
      <Screen onNext={next} />
      <MusicBtn play={play} stop={stop} playing={playing} />
    </div>
  );
}