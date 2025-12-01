import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Bot, CircleAlert, PlayCircle, Cpu, Lock, Trophy, Zap } from 'lucide-react';

// --- Sound Utility ---
let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioContext = new AudioContextClass();
    }
  }
  return audioContext;
};

const playSound = (type: 'click' | 'tick' | 'loss' | 'win') => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const t = ctx.currentTime;

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.1);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, t);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
      osc.start(t);
      osc.stop(t + 0.05);
    } else if (type === 'loss') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.linearRampToValueAtTime(100, t + 0.5);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.5);
      osc.start(t);
      osc.stop(t + 0.5);
    } else if (type === 'win') {
      // Victory fanfare
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.start(t);
      osc.stop(t + 0.15);

      [1600, 2000, 2800].forEach((freq, i) => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.type = 'sine';
        const startT = t + 0.1;
        osc2.frequency.setValueAtTime(freq, startT);
        gain2.gain.setValueAtTime(0.15, startT);
        gain2.gain.exponentialRampToValueAtTime(0.001, startT + 1.2);
        osc2.start(startT);
        osc2.stop(startT + 1.2);
      });
    }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};

// --- Constants & Helpers ---
const TOTAL_NUMBERS = 25;
const MAX_SELECTION = 15;

const generateRange = () => Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);

// Helper to guarantee UTMs are passed to the new URL
const getCheckoutUrl = () => {
  const baseUrl = "https://healthclean.site/loto-front2/";
  
  if (typeof window === 'undefined') return baseUrl;

  try {
    const url = new URL(baseUrl);
    const currentParams = new URLSearchParams(window.location.search);
    
    // Append all current UTM parameters to the destination URL
    currentParams.forEach((value, key) => {
      url.searchParams.set(key, value);
    });

    return url.toString();
  } catch (e) {
    // Fallback in case URL parsing fails (unlikely)
    const separator = baseUrl.includes('?') ? '&' : '?';
    const queryString = window.location.search.substring(1); // Remove leading ?
    if (queryString) {
      return `${baseUrl}${separator}${queryString}`;
    }
    return baseUrl;
  }
};

// --- Components ---

const Header = ({ balance }: { balance: number }) => (
  <header className="sticky top-0 z-50 w-full bg-[#A33380] text-white shadow-md">
    <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
      <div className="flex items-center">
        <img 
          src="https://i.ibb.co/dJQQ4p1J/Logo-da-Lotoia.png" 
          alt="LotoFácil AI" 
          className="h-10 w-auto object-contain" 
        />
      </div>
      <div className="bg-[#BD549B] px-4 py-1.5 rounded-md border border-[#D67BB6] shadow-inner">
        <span className="font-bold text-sm">
          R$ {balance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
        </span>
      </div>
    </div>
  </header>
);

const NumberGrid = ({ 
  selectedNumbers, 
  aiSuggestion = [], 
  drawnNumbers = [], 
  onToggle, 
  readOnly = false, 
  showAiBadges = false 
}: {
  selectedNumbers: number[];
  aiSuggestion?: number[];
  drawnNumbers?: number[];
  onToggle?: (n: number) => void;
  readOnly?: boolean;
  showAiBadges?: boolean;
}) => {
  const numbers = generateRange();

  return (
    <div className="grid grid-cols-5 gap-3 max-w-sm mx-auto mb-8">
      {numbers.map((num) => {
        const isSelected = selectedNumbers.includes(num);
        const isAiSuggested = aiSuggestion.includes(num);
        const isDrawn = drawnNumbers.length > 0 && drawnNumbers.includes(num);
        const isHit = isSelected && isDrawn;
        const isMiss = isSelected && drawnNumbers.length > 0 && !isDrawn;

        let baseClass = "relative h-14 w-full rounded-xl flex items-center justify-center text-lg font-bold shadow-sm transition-all duration-200 border-2 ";
        let textClass = "text-gray-700";

        if (readOnly) {
          if (isHit) {
            baseClass += "bg-green-500 border-green-600 transform scale-105 z-10 shadow-md";
            textClass = "text-white";
          } else if (isMiss) {
            baseClass += "bg-gray-200 border-gray-300 opacity-50";
            textClass = "text-gray-400";
          } else {
            baseClass += "bg-white border-gray-100 opacity-40";
          }
        } else {
          if (isSelected) {
            baseClass += "bg-[#A33380] border-[#8a2b6c] shadow-md transform scale-105 active:scale-95 cursor-pointer";
            textClass = "text-white";
          } else {
            baseClass += "bg-white border-gray-200 hover:border-[#A33380] cursor-pointer active:scale-95";
            if (showAiBadges && isAiSuggested) {
              baseClass += " border-[#eab308] bg-yellow-50";
            }
          }
        }

        return (
          <button
            key={num}
            onClick={() => !readOnly && onToggle && onToggle(num)}
            disabled={readOnly}
            className={baseClass}
          >
            <span className={textClass}>{num}</span>
            {showAiBadges && isAiSuggested && !isSelected && (
              <div className="absolute -top-2 -right-2 bg-yellow-500 text-white p-[3px] rounded-full shadow-sm z-20 animate-bounce">
                <Bot size={12} fill="white" />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default function App() {
  type Screen = "LANDING" | "MANUAL_SELECTION" | "MANUAL_DRAWING" | "MANUAL_RESULT" | "AI_INTRO" | "AI_SELECTION" | "AI_DRAWING" | "AI_RESULT";
  
  const [screen, setScreen] = useState<Screen>("LANDING");
  const [balance, setBalance] = useState(0);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [aiSuggestion, setAiSuggestion] = useState<number[]>([]);
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [currentDrawIndex, setCurrentDrawIndex] = useState(0);
  const [currentBall, setCurrentBall] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);

  // Sound Context initialization on first interaction
  const initAudio = () => {
    getAudioContext();
  };

  const handleToggleNumber = (num: number) => {
    initAudio();
    if (selectedNumbers.includes(num)) {
      playSound('click');
      setSelectedNumbers(prev => prev.filter(n => n !== num));
    } else if (selectedNumbers.length < MAX_SELECTION) {
      playSound('click');
      setSelectedNumbers(prev => [...prev, num]);
    }
  };

  const confirmManualSelection = () => {
    // Logic to simulate a loss (9 hits)
    const remaining = generateRange().filter(n => !selectedNumbers.includes(n));
    const shuffle = (arr: number[]) => [...arr].sort(() => Math.random() - 0.5);
    
    const hits = shuffle(selectedNumbers).slice(0, 9);
    const misses = shuffle(remaining).slice(0, 6); // 15 drawn total
    const draw = [...hits, ...misses].sort((a, b) => a - b);
    
    setDrawnNumbers(draw);
    setScreen("MANUAL_DRAWING");
    setCurrentDrawIndex(0);
  };

  const startAiSelection = () => {
    setScreen("AI_SELECTION");
    // Generate random winning set for AI
    const aiSet = generateRange().sort(() => Math.random() - 0.5).slice(0, 15).sort((a, b) => a - b);
    setAiSuggestion(aiSet);
    setSelectedNumbers([]);
  };

  const fillAiSuggestion = () => {
    let i = 0;
    const interval = setInterval(() => {
      if (i >= aiSuggestion.length) {
        clearInterval(interval);
        setSelectedNumbers([...aiSuggestion]);
        return;
      }
      const num = aiSuggestion[i];
      setSelectedNumbers(prev => prev.includes(num) ? prev : [...prev, num]);
      playSound('click');
      i++;
    }, 50);
  };

  const confirmAiSelection = () => {
    // Logic to simulate a win (13 hits)
    const shuffle = (arr: number[]) => [...arr].sort(() => Math.random() - 0.5);
    
    // We want 13 hits from the AI suggestion
    const hits = shuffle(aiSuggestion).slice(0, 13);
    
    // And 2 misses (numbers NOT in AI suggestion)
    const notInAi = generateRange().filter(n => !aiSuggestion.includes(n));
    const misses = shuffle(notInAi).slice(0, 2);
    
    const draw = [...hits, ...misses].sort((a, b) => a - b);
    
    setDrawnNumbers(draw);
    setScreen("AI_DRAWING");
    setCurrentDrawIndex(0);
  };

  // Drawing Animation Effect
  useEffect(() => {
    if (screen === "MANUAL_DRAWING" || screen === "AI_DRAWING") {
      if (currentDrawIndex < 15) {
        const timeout = setTimeout(() => {
          setCurrentBall(drawnNumbers[currentDrawIndex]);
          playSound('tick');
          setCurrentDrawIndex(prev => prev + 1);
        }, 200);
        return () => clearTimeout(timeout);
      } else {
        const timeout = setTimeout(() => {
          const nextScreen = screen === "MANUAL_DRAWING" ? "MANUAL_RESULT" : "AI_RESULT";
          setScreen(nextScreen);
          setCurrentBall(null);
          playSound(nextScreen === "MANUAL_RESULT" ? 'loss' : 'win');
        }, 1000);
        return () => clearTimeout(timeout);
      }
    }
  }, [screen, currentDrawIndex, drawnNumbers]);

  // Win Balance Animation
  useEffect(() => {
    if (screen === "AI_RESULT") {
      const startValue = 0;
      const endValue = 569.58;
      const duration = 2000;
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progressRatio = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progressRatio, 4); // EaseOutQuart
        
        setBalance(startValue + (endValue - startValue) * easeOut);

        if (progressRatio < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [screen]);

  // AI Loading Bar
  useEffect(() => {
    if (screen === "AI_INTRO") {
      const t1 = setTimeout(() => setProgress(100), 100);
      const t2 = setTimeout(() => {
        startAiSelection();
        setProgress(0);
      }, 2500);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [screen]);

  const drawnCount = currentDrawIndex;
  const currentHits = selectedNumbers.filter(n => drawnNumbers.slice(0, drawnCount).includes(n)).length;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans pb-20">
      <Header balance={balance} />

      <main className="flex-1 max-w-md mx-auto w-full px-4 pt-6">
        
        {/* LANDING SCREEN */}
        {screen === "LANDING" && (
          <div className="text-center space-y-6 animate-pop">
            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">
              Analista de Dados Cria <span className="text-[#A33380]">IA da Loto</span> que garante <span className="text-[#A33380]">97% de assertividade</span> nos seus jogos.
            </h1>
            <div className="flex justify-center">
              <img 
                src="https://i.ibb.co/MxbnTbZ2/Logo-da-Lotoia11-1.png" 
                alt="LotoIA Illustration" 
                className="w-72 h-72 object-contain mx-auto rounded-[20px] shadow-lg"
              />
            </div>
            <p className="text-base text-gray-600 font-medium">
              <span className="text-[#A33380] font-bold">Você não precisa pensar pra jogar.</span>
              <br />
              Essa IA da Loto entrega os números certos para você lucrar todos os dias.
            </p>
            <div className="pt-2">
              <button 
                onClick={() => { initAudio(); setScreen("MANUAL_SELECTION"); }}
                className="w-full bg-[#A33380] hover:bg-[#8a2b6c] text-white text-lg font-bold py-4 rounded-full shadow-lg transition-transform transform active:scale-95 flex items-center justify-center gap-2 animate-heartbeat"
              >
                Usar IA da Loto Agora Mesmo!
                <ArrowRight size={20} />
              </button>
            </div>
            <div className="text-xs text-gray-400 mt-8">
              *Simulação demonstrativa baseada em algoritmo preditivo.
            </div>
          </div>
        )}

        {/* MANUAL SELECTION */}
        {screen === "MANUAL_SELECTION" && (
          <div className="text-center space-y-4 animate-pop">
            <h2 className="text-2xl font-bold text-slate-800">
              Escolha <span className="text-[#A33380]">15 números</span>
            </h2>
            <div className="inline-block border border-[#A33380] rounded-full px-6 py-2 bg-white">
              <span className="text-[#A33380] font-bold">Selecionados: {selectedNumbers.length}/{MAX_SELECTION}</span>
            </div>
            
            <NumberGrid selectedNumbers={selectedNumbers} onToggle={handleToggleNumber} />

            <button 
              onClick={confirmManualSelection}
              disabled={selectedNumbers.length !== MAX_SELECTION}
              className={`w-full py-4 rounded-full font-bold text-lg shadow-lg transition-all ${
                selectedNumbers.length === MAX_SELECTION 
                ? "bg-[#A33380] text-white hover:bg-[#8a2b6c] transform active:scale-95" 
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              Confirmar escolha
            </button>
          </div>
        )}

        {/* DRAWING ANIMATION (SHARED) */}
        {(screen === "MANUAL_DRAWING" || screen === "AI_DRAWING") && (
          <div className="flex flex-col items-center justify-center space-y-8 py-10">
            <h2 className="text-2xl font-bold text-slate-800">
              {screen === "AI_DRAWING" ? "Sorteio com jogo da IA" : "Sorteio com a sua jogada"}
            </h2>
            
            <div className="relative">
              <div className="w-40 h-40 rounded-full bg-[#00AC47] shadow-[0_0_30px_rgba(0,172,71,0.4)] flex items-center justify-center border-4 border-[#00923C] relative z-10 animate-pop">
                <span className="text-6xl font-bold text-white">{currentBall}</span>
              </div>
              <div className="absolute top-0 left-0 w-full h-full rounded-full bg-green-400 opacity-20 animate-ping"></div>
            </div>

            <div className="text-center">
              <p className="text-lg font-bold text-slate-800 mb-2">
                Números sorteados: {drawnCount}/15
              </p>
              <p className="text-sm text-gray-500 animate-pulse">
                Aguarde o resultado final...
              </p>
            </div>

            <div className="flex flex-wrap gap-2 justify-center max-w-xs">
              {drawnNumbers.slice(0, drawnCount).map((num, i) => (
                <div key={i} className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-bold text-white shadow-sm ${selectedNumbers.includes(num) ? 'bg-green-600' : 'bg-gray-400'}`}>
                  {num}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MANUAL RESULT (LOSS) */}
        {screen === "MANUAL_RESULT" && (
          <div className="text-center space-y-6 animate-pop pt-4">
            <div className="flex justify-center">
              <div className="w-24 h-24 rounded-full bg-red-50 border-4 border-red-400 flex items-center justify-center">
                <CircleAlert className="text-red-500 w-12 h-12" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-red-500 leading-tight">
              Você acertou apenas<br/><span className="text-4xl">9 números!</span>
            </h2>
            <p className="text-gray-600 text-lg">
              Como <span className="text-red-500 font-bold">99% dos apostadores</span>, você não levaria nada hoje.
            </p>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100">
              <p className="text-sm text-red-800 font-medium">
                A LotoFácil tem mais de 3 milhões de combinações. Jogar datas de aniversário ou números aleatórios é jogar dinheiro fora.
              </p>
            </div>
            <button 
              onClick={() => { initAudio(); setScreen("AI_INTRO"); }}
              className="w-full bg-[#A33380] hover:bg-[#8a2b6c] text-white text-lg font-bold py-4 rounded-full shadow-lg transition-transform transform active:scale-95 flex items-center justify-center gap-2"
            >
              <Bot size={24} />
              Use a IA na Prática
            </button>
          </div>
        )}

        {/* AI INTRO & LOADING */}
        {screen === "AI_INTRO" && (
          <div className="text-center space-y-4 animate-pop">
            <div className="fixed inset-0 bg-white z-[100] flex flex-col items-center justify-center p-6 space-y-8">
              <img 
                src="https://i.ibb.co/dJQQ4p1J/Logo-da-Lotoia.png" 
                alt="LotoFácil" 
                className="h-12 w-auto object-contain mb-6" 
              />
              <div className="w-24 h-24 bg-fuchsia-50 rounded-full flex items-center justify-center relative">
                <div className="absolute inset-0 rounded-full border-4 border-fuchsia-100 animate-ping"></div>
                <Cpu className="text-[#A33380] w-12 h-12 animate-pulse" />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Prevendo próximo sorteio...</h2>
                <p className="text-sm text-gray-500">Conectando ao banco de dados...</p>
              </div>
              <div className="w-full max-w-xs bg-gray-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-[#A33380] h-2 rounded-full transition-all duration-[2000ms] ease-out shadow-[0_0_10px_#A33380]"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* AI SELECTION GRID */}
        {screen === "AI_SELECTION" && (
          <div className="text-center space-y-4 animate-pop">
            <div className="bg-fuchsia-100 border border-fuchsia-200 rounded-xl p-3 mb-4">
              <div className="flex items-center justify-center gap-2 text-[#A33380] font-bold mb-1">
                <Zap size={18} /> ANÁLISE EM TEMPO REAL
              </div>
            </div>
            <h2 className="text-xl font-bold text-slate-800">
              A IA indica <span className="text-[#A33380]">exatamente os números</span>.<br/>
              Toque para preencher:
            </h2>
            <div className="inline-block border border-[#A33380] rounded-full px-6 py-2 bg-white mb-2">
              <span className="text-[#A33380] font-bold">
                Indicados: 15/15 | Selecionados: {selectedNumbers.length}/15
              </span>
            </div>

            <NumberGrid 
              selectedNumbers={selectedNumbers} 
              aiSuggestion={aiSuggestion}
              onToggle={handleToggleNumber} 
              showAiBadges={true}
            />

            {selectedNumbers.length < 15 ? (
              <button 
                onClick={fillAiSuggestion}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-white text-lg font-bold py-4 rounded-full shadow-lg transition-transform transform active:scale-95 flex items-center justify-center gap-2"
              >
                <Bot size={20} />
                Preencher Automaticamente
              </button>
            ) : (
              <button 
                onClick={confirmAiSelection}
                className="w-full bg-[#A33380] hover:bg-[#8a2b6c] text-white text-lg font-bold py-4 rounded-full shadow-lg transition-transform transform active:scale-95 animate-pulse"
              >
                Confirmar Jogo da IA
              </button>
            )}
          </div>
        )}

        {/* AI RESULT (WIN) */}
        {screen === "AI_RESULT" && (
          <div className="text-center space-y-6 animate-pop pt-2">
            <div className="bg-gradient-to-r from-yellow-100 to-amber-50 border border-yellow-200 p-6 rounded-2xl shadow-sm">
              <div className="flex justify-center mb-3">
                <Trophy className="text-yellow-600 w-12 h-12" />
              </div>
              <h2 className="text-2xl font-bold text-yellow-800 uppercase tracking-wide">
                Resultado com<br/>Inteligência Artificial
              </h2>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-800">
                Você não precisa pensar pra jogar. utilizar a nossa IA você teria ganhado
              </h3>
              <div className="text-4xl font-black text-green-600 tracking-tight scale-110 transform transition-all">
                R$ {balance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="border-2 border-[#A33380] bg-white rounded-xl p-4 shadow-lg">
              <div className="flex items-center justify-center gap-2 text-[#A33380] font-bold text-xl">
                <Zap className="fill-current" />
                IA acertou 13 pontos!
              </div>
            </div>

            <p className="text-sm text-gray-500">
              Não é sorte, é Matemática com Inteligência Artificial sendo aplicada.
            </p>

            <a 
              href={getCheckoutUrl()}
              className="w-full bg-[#A33380] hover:bg-[#8a2b6c] text-white text-xl font-bold py-5 rounded-full shadow-xl transition-transform transform active:scale-95 flex items-center justify-center gap-2 mt-4 animate-heartbeat no-underline"
            >
              Assistir apresentação de uso
              <PlayCircle size={24} />
            </a>

            <div className="flex justify-center items-center gap-2 text-gray-400 text-xs">
              <Lock size={12} /> Compra Segura e Garantida
            </div>
          </div>
        )}

      </main>
    </div>
  );
}