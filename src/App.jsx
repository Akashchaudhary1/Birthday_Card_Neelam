import { useState, useEffect, useRef, useCallback } from "react";
import ak from "./assets/ak.jpeg"

const BIRTHDAY_DATE = new Date("2026-05-25T00:00:00");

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

  const loopRef = useRef(null);

  const playOnce = useCallback((ctx, startTime) => {
    const BPM = 100, beat = 60 / BPM;
    let t = startTime;
    NOTES.forEach(([freq, dur]) => {
      if (freq === 0) { t += dur * beat; return; }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.02);
      gain.gain.setValueAtTime(0.32, t + dur * beat - 0.05);
      gain.gain.linearRampToValueAtTime(0, t + dur * beat);
      osc.start(t); osc.stop(t + dur * beat + 0.01);
      nodesRef.current.push(osc);
      t += dur * beat;
    });
    return NOTES.reduce((s,[,d]) => s + d, 0) * beat;
  }, []);

  const play = useCallback(() => {
    const ctx = getCtx();
    if (ctx.state === "suspended") ctx.resume();
    nodesRef.current.forEach(n => { try { n.stop(); } catch(e) {} });
    nodesRef.current = [];
    if (loopRef.current) clearTimeout(loopRef.current);

    const scheduleLoop = (startTime) => {
      const dur = playOnce(ctx, startTime);
      loopRef.current = setTimeout(() => {
        nodesRef.current = [];
        scheduleLoop(ctx.currentTime + 0.05);
      }, dur * 1000 - 200);
    };

    scheduleLoop(ctx.currentTime + 0.05);
    setPlaying(true);
  }, [playOnce]);

  const stop = useCallback(() => {
    if (loopRef.current) clearTimeout(loopRef.current);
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

// ── Romantic Image Component for First Page ─────────────────────────
// 👇 APNI IMAGE YAHAN DALEN 👇
// Replace the image URL below with your own photo URL
// Aap yahan apni aur apni wife ki photo ka URL lagayein
function RomanticImage() {
  // 👇 IMAGE URL CHANGE KAREIN - YAHAN APNI PHOTO KA LINK LAGAYEIN 👇
  const YOUR_IMAGE_URL = ak; // <-- Is URL ko apni photo se replace karein
  
  // Agar aapke paas image file hai aur React mein local image use karni hai to:
  // import MyImage from "./your-photo.jpg";  (ye line file ke top pe likhein)
  // const YOUR_IMAGE_URL = MyImage;
  
  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: "clamp(16px, 4vh, 28px)",
      animation: "floatHeart 3s ease-in-out infinite",
    }}>
      <div style={{
        position: "relative",
        width: "clamp(130px, 35vw, 200px)",
        height: "clamp(130px, 35vw, 200px)",
        borderRadius: "50%",
        background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
        padding: "4px",
        boxShadow: "0 0 40px rgba(236, 72, 153, 0.5), 0 0 20px rgba(139, 92, 246, 0.3)",
      }}>
        <img 
          src={YOUR_IMAGE_URL}
          alt="Neelam and my love 💕"
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            objectFit: "cover",
            border: "3px solid rgba(255,255,255,0.4)",
          }}
          onError={(e) => {
            // Agar image load nahi hoti to fallback emoji dikhega
            e.target.style.display = "none";
            e.target.parentElement.style.background = "linear-gradient(135deg, #ec4899, #8b5cf6)";
            e.target.parentElement.innerHTML = '<span style="font-size: clamp(60px, 16vw, 90px); display: flex; align-items: center; justify-content: center; height: 100%;">💕</span>';
          }}
        />
        <div style={{
          position: "absolute",
          top: "-8px",
          right: "-8px",
          fontSize: "clamp(24px, 6vw, 36px)",
          animation: "sparkle 1.5s ease-in-out infinite",
        }}>✨</div>
        <div style={{
          position: "absolute",
          bottom: "-8px",
          left: "-8px",
          fontSize: "clamp(20px, 5vw, 30px)",
          animation: "sparkle 1.5s ease-in-out infinite 0.5s",
        }}>💫</div>
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          fontSize: "clamp(40px, 10vw, 60px)",
          opacity: 0.15,
          pointerEvents: "none",
        }}>❤️</div>
      </div>
      <style>{`
        @keyframes floatHeart {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        @keyframes sparkle {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}

// ── Screens with Romantic Words for Neelam Chaudhary ───────────────────

function ScreenCountdown({ onNext }) {
  const time = useCountdown(BIRTHDAY_DATE);
  return (
    <div style={S.screen}>
      <div style={{ flex:1 }} />
      <div style={{ textAlign:"center", padding:"0 clamp(16px,6vw,40px)" }}>
        <RomanticImage />
        <p style={S.label}>❤️ MY HEART COUNTS EVERY MOMENT UNTIL I CELEBRATE YOU ❤️</p>
        <h1 style={S.name}>Neelam<br/>Chaudhary</h1>
        <div style={{ width:60, height:2, background:"#ffffff44", margin:"clamp(14px,3vh,26px) auto" }} />
        <p style={{ ...S.label, marginBottom:"clamp(10px,2vh,18px)" }}>✨ THE MAGIC OF YOUR LOVE BEGINS IN ✨</p>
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
      <Btn onClick={onNext}>💖 Can't wait? Peek now 💖</Btn>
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
          💕 Our story in three heartbeats 💕<br/>
          <strong style={{ color:"#f9a8d4" }}>Sweet like honey, Loyal like the moon, &amp; My Forever Rock</strong>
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
        <div style={{ fontSize:"clamp(60px,18vw,100px)", lineHeight:1 }}>🎉💖🎉</div>
        <p style={{ ...S.bodyText, marginTop:"clamp(14px,3vh,24px)", fontSize:"clamp(18px,5.5vw,26px)" }}>
          Happy Birthday, My Love 💕<br/>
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
          💝 I built something magical from my soul<br/>just for you, my queen... 💝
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
        <p style={{ ...S.bodyText, textAlign:"center", padding:"0 24px" }}>✨ Let's Celebrate the Light of My Life! ✨ 🎊</p>
      </div>
      <Btn onClick={onNext}>Turn On the Lights 💡</Btn>
    </div>
  );
}

function ScreenBalloons({ onNext }) {
  const words = ["You", "are", "so", "special!"];
  const colors = ["#8b5cf6","#4ade80","#60a5fa","#f472b6"];
  const msgs = [
    "You are the only one my heart beats for! 💜",
    "You make every sunrise better, my love! 💚",
    "You light up my entire world, every room! 💙",
    "You are SO special — my everything! 💖",
  ];
  const [nextToPop, setNextToPop] = useState(0);
  const [popped, setPopped] = useState([false,false,false,false]);
  const [activeMsg, setActiveMsg] = useState(null);

  const pop = i => {
    if (i !== nextToPop || popped[i]) return;
    const newPopped = [...popped]; newPopped[i] = true; setPopped(newPopped);
    setActiveMsg({ text: msgs[i], color: colors[i] });
    setNextToPop(i + 1);
    setTimeout(() => setActiveMsg(null), 2200);
  };

  return (
    <div style={S.screen}>
      <Lights />
      <div style={{ flex:1 }} />

      {activeMsg && (
        <div style={{
          position:"absolute", top:"clamp(55px,12vh,100px)", left:0, right:0,
          textAlign:"center", zIndex:10,
          color:"#fff", fontWeight:700,
          fontSize:"clamp(14px,4.2vw,19px)",
          background: activeMsg.color + "cc",
          backdropFilter:"blur(10px)",
          margin:"0 clamp(12px,4vw,36px)",
          padding:"14px 20px", borderRadius:18,
          animation:"fadeInDown .35s ease",
          boxShadow:"0 4px 20px #00000044",
        }}>{activeMsg.text}</div>
      )}

      <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"center", gap:"clamp(10px,3vw,20px)", padding:"0 clamp(10px,4vw,20px)", minHeight:"clamp(160px,30vh,240px)", flexShrink:0 }}>
        {words.map((w,i) => {
          const isNext = i === nextToPop;
          const isPopped = popped[i];
          const isFuture = i > nextToPop;
          return (
            <div key={i} style={{ display:"flex", flexDirection:"column", alignItems:"center", cursor: isNext ? "pointer" : "default", opacity: isFuture ? 0.45 : 1, transition:"opacity .4s" }}
              onClick={() => pop(i)}>
              {isPopped
                ? <div style={{ fontSize:"clamp(22px,7vw,36px)", animation:"popAnim .4s ease" }}>💥</div>
                : (
                  <div style={{
                    width:"clamp(55px,16vw,78px)", height:"clamp(65px,19vw,92px)",
                    borderRadius:"50% 50% 50% 50% / 60% 60% 40% 40%",
                    background: colors[i],
                    boxShadow: isNext ? `0 0 28px ${colors[i]}cc` : `0 0 12px ${colors[i]}55`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    transition:"all .3s",
                    animation: isNext ? "balloonBounce 1s ease-in-out infinite alternate" : "none",
                  }}>
                    <span style={{ color:"#fff", fontWeight:700, fontSize:"clamp(11px,3vw,14px)" }}>{w}</span>
                  </div>
                )
              }
              {!isPopped && <div style={{ width:1, height:"clamp(40px,8vh,65px)", background:"#ffffff44" }} />}
            </div>
          );
        })}
      </div>

      <p style={{ textAlign:"center", color:"#ffffff66", fontSize:"clamp(11px,3vw,13px)", margin:"8px 0 4px" }}>
        {nextToPop < 4 ? `Tap the glowing balloon! (${4 - nextToPop} left)` : "All popped for you, my love! 🎉"}
      </p>

      <div style={{ flex:1 }} />
      <Btn onClick={onNext}>Next →</Btn>
      <style>{`
        @keyframes popAnim{0%{transform:scale(0.5)}60%{transform:scale(1.3)}100%{transform:scale(1)}}
        @keyframes fadeInDown{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes balloonBounce{from{transform:translateY(0)}to{transform:translateY(-10px)}}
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
        {blown ? "Candles blown! Make a wish, jaan! 🎉" : "Blow the Candles & Make a Wish 🕯️"}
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
        {cut ? "Enjoy a sweet slice, my love! 🍰" : "Cut the Cake with Love 🔪"}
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
        <p style={{ ...S.bodyText, marginBottom:"clamp(20px,4vh,36px)" }}>💌 A Whisper From My Heart to Yours 💌</p>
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
        <p style={{ color:"#ffffff55", fontSize:"clamp(12px,3.5vw,14px)", marginTop:16 }}>Tap to open my heart</p>
      </div>
      <div style={{ flex:1 }} />
      <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}`}</style>
    </div>
  );
}

function ScreenLetter({ onNext }) {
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
        <p><em>My Dearest Neelam Chaudhary,</em></p>
        <p>Happy Birthday, my beautiful wife. Every day with you feels like a celebration, but today — today the universe shines just for you. 🎂</p>
        <p>You are the <strong>sweetest melody of my life, my unwavering anchor, and the most precious part of every morning I wake up.</strong> Loving you is the easiest, most natural thing I've ever done.</p>
        <p>You bring so much warmth, laughter, and tenderness into my world. Every moment spent beside you is a treasure I'll hold forever. Your smile lights up my darkest days, and your love makes me the luckiest husband alive.</p>
        <p>On your special day, I wish you endless happiness, boundless love, and every joy that your beautiful heart desires. May this year wrap you in amazing memories, success, and the feeling of being deeply cherished — because you are, every single second.</p>
        <p>Here's to celebrating you today, tomorrow, and for all the lifetimes to come. 🎉</p>
        <br/>
        <p>With all my soul and forever love,</p>
        <p><strong>Your husband, your biggest cheerleader, yours always 💝</strong></p>
        <div style={{ fontSize:"clamp(34px,10vw,52px)", marginTop:8 }}>🐰🐰</div>
      </div>
      <div style={{ flex:1 }} />
      <button style={{
        margin:"0 clamp(12px,4vw,28px) clamp(16px,3vh,32px)",
        padding:"clamp(12px,2vh,18px) clamp(18px,5vw,28px)",
        borderRadius:50, border:"none",
        background:"linear-gradient(135deg,#ec4899,#8b5cf6)",
        color:"#fff", fontWeight:700, fontSize:"clamp(14px,4vw,17px)",
        cursor:"pointer", boxShadow:"0 4px 24px #ec489966",
      }} onClick={onNext}>Would you like your gift, my queen? 🎁</button>
    </div>
  );
}

// ── Gift Question screen ─────────────────────────────────────────────
function ScreenGiftQuestion({ onNext }) {
  const [yesCount, setYesCount] = useState(0);
  const [yesPos, setYesPos] = useState({ x: 0, y: 0 });
  const [noCount, setNoCount] = useState(0);
  const [noPos, setNoPos] = useState({ x: 0, y: 0 });
  const [missed, setMissed] = useState(false);
  const [yesMissed, setYesMissed] = useState(false);

  const handleYes = () => {
    const count = yesCount + 1;
    setYesCount(count);
    if (count >= 5) {
      onNext();
      return;
    }
    setYesPos({
      x: (Math.random() - 0.5) * 200,
      y: (Math.random() - 0.5) * 140,
    });
  };

  const handleNo = () => {
    const count = noCount + 1;
    setNoCount(count);
    if (count >= 6) { setMissed(true); return; }
    setNoPos({
      x: (Math.random() - 0.5) * 200,
      y: (Math.random() - 0.5) * 140,
    });
  };

  const yesMessages = ["Come to my heart! 😄","Catch this love! 🎯","Almost there, my love! 💚","One more time... 😜","Last chance, my everything! 🫣"];
  const noMessages  = ["Don't run from love! 😂","You can't escape! 🙈","My heart waits... 😅","Haha catch my soul! 😜","Final call! 🫣"];

  return (
    <div style={{ ...S.screen, overflowY:"hidden" }}>
      <Particles count={20} />
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 24px", gap:"clamp(18px,4vh,32px)", position:"relative", zIndex:1 }}>
        <div style={{ fontSize:"clamp(52px,16vw,80px)" }}>🎁</div>
        <p style={{ ...S.bodyText, textAlign:"center", fontSize:"clamp(17px,5vw,22px)", margin:0 }}>
          My love, do you want your gift?
        </p>
        <p style={{ color:"#ffffff66", fontSize:"clamp(12px,3.5vw,14px)", margin:0, textAlign:"center" }}>
          {yesCount > 0 && !missed ? yesMessages[Math.min(yesCount-1, 4)] :
           noCount > 0 && !missed ? noMessages[Math.min(noCount-1, 4)] : "Every tap brings you closer to my heart 👀"}
        </p>

        <div style={{ position:"relative", width:"100%", height:180, overflow:"visible" }}>
          {!yesMissed && (
            <button onClick={handleYes} style={{
              position:"absolute",
              left:"50%", top:"50%",
              transform:`translate(calc(-70% + ${yesPos.x}px), calc(-50% + ${yesPos.y}px))`,
              transition:"transform 0.28s cubic-bezier(.17,.67,.35,1.3)",
              padding:"14px 36px", borderRadius:50, border:"none",
              background:"linear-gradient(135deg,#22c55e,#16a34a)",
              color:"#fff", fontWeight:700, fontSize:"clamp(15px,4.5vw,18px)",
              cursor:"pointer", boxShadow:"0 4px 22px #22c55e77",
              whiteSpace:"nowrap", zIndex:4,
            }}>Yes! 🎉</button>
          )}

          {!missed ? (
            <button onClick={handleNo} style={{
              position:"absolute",
              left:"50%", top:"50%",
              transform:`translate(calc(10% + ${noPos.x}px), calc(-50% + ${noPos.y}px))`,
              transition:"transform 0.28s cubic-bezier(.17,.67,.35,1.3)",
              padding:"14px 28px", borderRadius:50, border:"2px solid #ffffff44",
              background:"transparent", color:"#ffffff99",
              fontWeight:600, fontSize:"clamp(13px,4vw,16px)",
              cursor:"pointer", whiteSpace:"nowrap", zIndex:4,
            }}>No</button>
          ) : (
            <p style={{
              position:"absolute", left:"50%", top:"60%",
              transform:"translate(calc(10% + 0px), -50%)",
              color:"#ffffff55", fontSize:"clamp(11px,3vw,13px)",
              fontStyle:"italic", whiteSpace:"nowrap",
            }}>You can't say no to destiny, my love 🥲</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Gift boxes screen (romantic wishes inside) ────────────────────
function ScreenGifts() {
  const [opened, setOpened] = useState([false, false, false, false]);
  const gifts = [
    { emoji:"🗺️", title:"Nepal Dream ✈️", desc:"My promise — our journey to Nepal! Mountains, monasteries, and endless romance. Just you and me, creating memories. 🏔️", color:"#60a5fa", glow:"#3b82f6" },
    { emoji:"👑", title:"Queen's Keepsake", desc:"A golden memory etched in time — our most precious moments, forever sealed with my devotion. 💛", color:"#fbbf24", glow:"#f59e0b" },
    { emoji:"💎", title:"Surprise of the Soul", desc:"Something extraordinary, handpicked with every beat of my heart, just for you, my everything. 💝", color:"#c084fc", glow:"#9333ea" },
    { emoji:"🌸", title:"Endless Devotion", desc:"My sacred vow — to celebrate you every sunrise, every sunset, every breath of my life. 🌹", color:"#f472b6", glow:"#ec4899" },
  ];

  return (
    <div style={{ ...S.screen, overflowY:"auto" }}>
      <Particles count={30} />
      <div style={{ position:"relative", zIndex:1, padding:"clamp(20px,4vh,32px) clamp(14px,4vw,24px) clamp(24px,4vh,36px)" }}>
        <p style={{ ...S.bodyText, textAlign:"center", fontSize:"clamp(16px,4.5vw,20px)", marginBottom:"clamp(14px,3vh,24px)" }}>
          🎁 Tap each box — each one holds a piece of my heart for you!
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"clamp(10px,3vw,16px)" }}>
          {gifts.map((g, i) => (
            <div key={i} onClick={() => { if(!opened[i]){ const n=[...opened]; n[i]=true; setOpened(n); }}}
              style={{
                borderRadius:20,
                border:`2px solid ${opened[i] ? g.color : g.color+"55"}`,
                background: opened[i] ? `linear-gradient(135deg,${g.color}22,${g.glow}11)` : "#ffffff0d",
                padding:"clamp(14px,3vw,20px) clamp(10px,2.5vw,16px)",
                textAlign:"center",
                cursor: opened[i] ? "default" : "pointer",
                boxShadow: opened[i] ? `0 0 24px ${g.glow}66` : "none",
                transition:"all .4s",
                animation: !opened[i] ? `giftWiggle 2s ${i*0.45}s ease-in-out infinite` : "none",
                minHeight:"clamp(120px,22vw,160px)",
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
              }}>
              <div style={{ fontSize:"clamp(30px,10vw,46px)", marginBottom:6 }}>
                {opened[i] ? g.emoji : "🎁"}
              </div>
              {opened[i] ? (
                <>
                  <p style={{ color:g.color, fontWeight:700, fontSize:"clamp(12px,3.5vw,14px)", margin:"0 0 6px" }}>{g.title}</p>
                  <p style={{ color:"#ffffffcc", fontSize:"clamp(10px,2.8vw,12px)", lineHeight:1.5, margin:0 }}>{g.desc}</p>
                </>
              ) : (
                <p style={{ color:"#ffffff55", fontSize:"clamp(11px,3vw,12px)", margin:0 }}>Tap to open ✨</p>
              )}
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @keyframes giftWiggle{0%,100%{transform:rotate(0deg)}20%{transform:rotate(-5deg)}40%{transform:rotate(5deg)}60%{transform:rotate(-2deg)}80%{transform:rotate(2deg)}}
      `}</style>
    </div>
  );
}

function BirthdayBanner() {
  const text = "HAPPY BIRTHDAY MY WIFE";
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
  ScreenGiftQuestion,
  ScreenGifts,
];

export default function App() {
  const [screen, setScreen] = useState(0);
  const { play, stop, playing } = useBirthdaySong();
  const startedRef = useRef(false);

  const next = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      play();
    }
    setScreen(s => Math.min(s + 1, SCREENS.length - 1));
  };

  const Screen = SCREENS[screen];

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