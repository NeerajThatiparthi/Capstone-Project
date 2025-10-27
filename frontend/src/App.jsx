import React, { useEffect, useMemo, useState } from "react";
import io from "socket.io-client";
import { motion } from "framer-motion";
import { Keyboard, Users, KeyRound, Copy, Check, Github } from "lucide-react";
import Editor from '@monaco-editor/react'

const socket = io("http://localhost:4000");

export default function App() {
  const [joined, setJoined] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [userName, setUserName] = useState("");
  const [copied, setCopied] = useState(false);
  const [language, setLanguage] = useState("javascript");
  const [code,setCode] = useState("// start code here");
  const [users,setUsers] = useState([]);
  const [typing,setUserTyping] = useState("");

  useEffect(() =>{
    socket.on("userJoined", (users) =>{
      setUsers(users);
    })

    socket.on("codeUpdate",(newCode) =>{
      setCode(newCode)
    })

    socket.on("userTyping",(user) =>{
      setUserTyping(`${user.slice(0,12)}... is typing`);
      setTimeout(() => setUserTyping(""),2000);
    })

    socket.on("LanguageUpdate",(newlanguage) =>{
      setLanguage(newLanguage);
    })



    return () =>{
      socket.off("userJoined");
      socket.off("codeUpdate");
      socket.off("userTyping");
      socket.off("LanguageUpdate");
    }
  },[]);

  useEffect(() =>{
    const handleBeforeReload = () =>{
      socket.emit("leaveRoom");
    }

    window.addEventListener("beforeunload",handleBeforeReload);

    return () =>{
      window.removeEventListener("beforeunload",handleBeforeReload);
    }
  },[])

  const handleCodeChange = (newCode) =>{
    setCode(newCode);
    socket.emit("codeChange",{roomId, code : newCode});
    socket.emit("typing",{roomId,userName})
  }

  const handleLanguageChange = (e) =>{
    const newLanguage = e.target.value;
    setLanguage(newLanguage);
    socket.emit("languageChange",{roomId,language : newLanguage});
  }

  const leaveRoom = () =>{
    socket.emit("leaveRoom");
    setJoined(false);
    setRoomId("");
    setUserName("");
    setCode("// start code here");
    setLanguage("javascript");
  }

 
  const canJoin = useMemo(
    () => /^\d{6}$/.test(roomId) && userName.trim().length >= 2 && userName.trim().length <= 15,
    [roomId, userName]
  );

  const joinRoom = () => {
    if (!canJoin) return;
    if (roomId && userName) {
      socket.emit("join", { roomId, userName });
      setJoined(true);
    }
  };

  const createRoom = () => {
    const id = Math.floor(100000 + Math.random() * 900000).toString();
    setRoomId(id);
    setCopied(false);
  };

  const copyRoom = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (e) {}
  };

  if (joined) {
  return (
    <div className="min-h-screen w-full bg-[#0b0f1a] text-white flex">
      {/* Sidebar */}
      <div className="w-64 h-screen bg-white/5 backdrop-blur-lg border-r border-white/10 flex flex-col justify-between p-4">
        <div>
          <h2 className="text-xl font-semibold mb-2">Room Code : {roomId}</h2>
          <h3 className="text-sm mb-2 text-[#aab3c5]">Users in Room</h3>
          <ul className="space-y-1 text-sm">
            {users.map((user,index) =>(
              <li key={index}>{user.slice(0,8)}</li>
            ))}
          </ul>
          <p className="typing-indicator">{typing}</p>
          <div className="mt-6">
            <label className="text-xs text-[#aab3c5]">Language</label>
            <select
              value={language}
              onChange={handleLanguageChange}
              className="w-full mt-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm"
            >
              <option value="javascript">Javascript</option>
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
          </div>
        </div>

        <button
          onClick={leaveRoom}
          className="w-full px-3 py-2 rounded-lg text-sm font-medium cursor-pointer bg-red-500/80 hover:bg-red-500 transition-colors"
        >
          Leave Room
        </button>
      </div>

      {/* Editor Wrapper */}
      <div className="flex-1 h-screen">
        <Editor
          height="100%"
          language={language}
          value={code}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 20,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}


  return (
    <div className="min-h-screen w-full bg-[#0b0f1a]">
      {/* Top Bar */}
      <header className="w-full">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3 select-none">
            <div className="h-9 w-9 rounded-2xl flex items-center justify-center shadow bg-white/5 border border-white/10">
              <Keyboard size={18} className="text-[#4da3ff]" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#e6e9ef]">SynqCode</h1>
              <p className="text-[11px] -mt-0.5 text-[#aab3c5]">Real-time collaborative editor</p>
            </div>
          </div>

          <a href="https://github.com/"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl text-sm flex items-center gap-2 transition-colors bg-white/5 border border-white/10 text-[#e6e9ef]">
            <Github size={16} /> Star on GitHub
          </a>
        </div>
      </header>
      {/* Main */}
      <main className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center pt-6 lg:pt-12">
          {/* Left: Value prop */}
          <section>
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-4xl lg:text-5xl font-semibold leading-tight text-[#e6e9ef]">
              Code together. <span className="text-[#4da3ff]">In sync.</span>
            </motion.h2>
            <p className="mt-4 text-base leading-7 text-[#aab3c5]">
              Join a secure room and collaborate in real-time with zero friction. Transparent inputs, crisp edges, and an industry-grade feel—without a single gradient.
            </p>
            {/* Feature bullets */}
            <ul className="mt-6 space-y-3">
              {[
                { icon: <Users size={16} />, text: "Multi-cursor editing with presence" },
                { icon: <KeyRound size={16} />, text: "Share via secure room ID" },
                { icon: <Keyboard size={16} />, text: "Latency-tuned for fast sessions" },
              ].map((f, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-[#aab3c5]">
                  <div className="h-7 w-7 rounded-xl flex items-center justify-center bg-white/5 border border-white/10">{f.icon}</div>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Right: Join card */}
          <section>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-[#e6e9ef]">Join a Room</h3>
                  <p className="text-xs mt-1 text-[#aab3c5]">Enter the Room ID and a username to begin.</p>
                </div>
                <button
                  onClick={createRoom}
                  className="px-3 py-2 rounded-xl text-xs font-medium transition-transform active:scale-[0.98] bg-white/5 border border-white/10 text-[#e6e9ef]">
                  New Room
                </button>
              </div>

              {/* Form */}
              <div className="mt-6 space-y-5">
                <div>
                  <label className="text-xs text-[#aab3c5]">Room ID</label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={roomId}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^\d{0,6}$/.test(value)) {
                          setRoomId(value);
                        }
                      }}
                      placeholder="6 digit room id"
                      className="w-full px-4 py-3 rounded-xl outline-none text-sm placeholder:opacity-60 focus:ring-2 bg-white/5 border border-white/10 text-[#e6e9ef]"
                    />
                    <button
                      onClick={copyRoom}
                      disabled={!roomId}
                      className="h-[46px] aspect-square rounded-xl flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed bg-white/5 border border-white/10 text-[#e6e9ef]"
                      title="Copy Room ID">
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#aab3c5]">Username</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.length <= 15) {
                        setUserName(value);
                      }
                    }}
                    placeholder="how should others see you?"
                    className="w-full mt-2 px-4 py-3 rounded-xl outline-none text-sm placeholder:opacity-60 focus:ring-2 bg-white/5 border border-white/10 text-[#e6e9ef]"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#aab3c5]">
                  <span>Tip: Press <kbd className="px-1.5 py-0.5 border rounded-md text-[10px] border-white/10 text-[#e6e9ef]">Enter</kbd> to join</span>
                  <span>{roomId ? `${roomId.length} chars` : ""}</span>
                </div>
                <button
                  onClick={joinRoom}
                  disabled={!canJoin}
                  className={`w-full mt-1 px-4 py-3 rounded-xl font-medium transition-transform active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed ${canJoin ? "bg-[#4da3ff] text-[#0b1220] border border-[#4da3ff]" : "bg-white/5 text-[#e6e9ef] border border-white/10"}`}>
                  Join Room
                </button>
              </div>

              {/* T&C */}
              <p className="mt-5 text-[11px] leading-5 text-[#aab3c5]">
                By joining, you consent to ephemeral session logs for diagnostics. We never store your code without consent.
              </p>
            </motion.div>

            {/* Bottom helper */}
            <div className="mt-6 text-xs text-[#aab3c5]">
              Having trouble? Make sure your server runs on <span className="font-medium text-[#e6e9ef]">http://localhost:4000</span> and CORS is enabled.
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#aab3c5]">
          <span>© {new Date().getFullYear()} SynqCode</span>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:underline">Privacy</a>
            <a href="#" className="hover:underline">Terms</a>
            <a href="#" className="hover:underline">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
