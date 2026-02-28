/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { 
  Wallet, 
  Trophy, 
  User, 
  LayoutDashboard, 
  LogOut, 
  TrendingUp, 
  History,
  ShieldCheck,
  Coins,
  ArrowUpCircle,
  ArrowDownCircle,
  RefreshCw,
  Smartphone,
  Lock,
  UserPlus,
  Eye,
  EyeOff,
  ChevronDown,
  CheckCircle2,
  Headset,
  Volume2,
  ChevronLeft,
  Clock,
  Info,
  BarChart3,
  Gift,
  LayoutGrid,
  Send,
  X,
  MessageSquare,
  Check
} from 'lucide-react';

type UserData = {
  id: number;
  phone: string;
  coins: number;
  role: 'user' | 'admin';
};

type Message = {
  role: 'user' | 'model';
  text: string;
};

type GameHistory = {
  id: number;
  period: string;
  number: number;
  color: string;
  size: string;
};

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [view, setView] = useState<'splash' | 'login' | 'signup' | 'game' | 'wallet' | 'account' | 'admin'>('splash');
  const [showSupport, setShowSupport] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([
    { role: 'model', text: 'Hello! I am your INDWIN Support Assistant. How can I help you today?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agree, setAgree] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  
  const [betAmount, setBetAmount] = useState(1);
  const [multiplier, setMultiplier] = useState(1);
  const [gameState, setGameState] = useState<{ period: string; timeLeft: number; history: GameHistory[] }>({
    period: '',
    timeLeft: 30,
    history: []
  });
  const [loading, setLoading] = useState(false);
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [newBalance, setNewBalance] = useState<string>('');
  const [adminNewPassword, setAdminNewPassword] = useState<string>('');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [config, setConfig] = useState<Record<string, number>>({});
  const [showWalletModal, setShowWalletModal] = useState<'deposit' | 'withdraw' | null>(null);
  const [walletAmount, setWalletAmount] = useState<string>('');
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    fetchConfig();
  }, []);

  useEffect(() => {
    if (view === 'admin') {
      fetchAdminUsers();
      fetchConfig();
    }
  }, [view]);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        const numericConfig: Record<string, number> = {};
        Object.keys(data).forEach(key => {
          numericConfig[key] = parseInt(data[key]);
        });
        setConfig(numericConfig);
      }
    } catch (e) {
      console.error('Failed to fetch config');
    }
  };

  const fetchAdminUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data);
      }
    } catch (e) {
      console.error('Failed to fetch users');
    }
  };

  const handleUpdateBalance = async () => {
    if (!editingUser) return;
    try {
      const res = await fetch('/api/admin/update-coins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: editingUser.id, amount: parseInt(newBalance) }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setEditingUser(null);
          setNewBalance('');
          fetchAdminUsers();
        }
      }
    } catch (e) {
      alert('Failed to update balance');
    }
  };

  const handleAdminUpdatePassword = async () => {
    if (!editingUser || !adminNewPassword) return;
    try {
      const res = await fetch('/api/admin/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: editingUser.id, newPassword: adminNewPassword }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          alert('Password updated successfully');
          setAdminNewPassword('');
        } else {
          alert(data.error || 'Failed to update password');
        }
      }
    } catch (e) {
      alert('Failed to update password');
    }
  };

  const handleUpdateConfig = async (key: string, value: string) => {
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          fetchConfig();
        }
      }
    } catch (e) {
      alert('Failed to update config');
    }
  };

  const handleWalletAction = async () => {
    if (!user || !walletAmount || !showWalletModal) return;
    const amount = parseInt(walletAmount);
    
    if (showWalletModal === 'deposit') {
      if (amount < config.min_deposit) return alert(`Minimum deposit is ₹${config.min_deposit}`);
      if (amount > config.max_deposit) return alert(`Maximum deposit is ₹${config.max_deposit}`);
    } else {
      if (amount < config.min_withdraw) return alert(`Minimum withdrawal is ₹${config.min_withdraw}`);
      if (amount > config.max_withdraw) return alert(`Maximum withdrawal is ₹${config.max_withdraw}`);
      if (user.coins < amount) return alert('Insufficient balance');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, amount, type: showWalletModal }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setUser({ ...user, coins: data.newBalance });
          setShowWalletModal(null);
          setWalletAmount('');
          alert(`${showWalletModal === 'deposit' ? 'Deposit' : 'Withdrawal'} successful!`);
        } else {
          alert(data.error || 'Transaction failed');
        }
      } else {
        const data = await res.json();
        alert(data.error || 'Transaction failed');
      }
    } catch (e) {
      alert('Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user) return;
    if (newPasswordInput.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }
    if (newPasswordInput !== confirmNewPasswordInput) {
      alert('Passwords do not match');
      return;
    }

    try {
      const res = await fetch('/api/admin/update-password', { // Reusing the same endpoint for simplicity in this demo
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, newPassword: newPasswordInput }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          alert('Password changed successfully');
          setShowChangePassword(false);
          setNewPasswordInput('');
          setConfirmNewPasswordInput('');
        } else {
          alert(data.error || 'Failed to change password');
        }
      }
    } catch (e) {
      alert('Failed to change password');
    }
  };

  useEffect(() => {
    const checkServer = async (retries = 5) => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error('Server not responding');
        setServerStatus('online');
        setAuthError(null);
      } catch (e) {
        if (retries > 0) {
          setServerStatus('checking');
          setTimeout(() => checkServer(retries - 1), 2000);
        } else {
          setServerStatus('offline');
          setAuthError('Server is currently unavailable. Please try again later.');
        }
      }
    };
    checkServer();

    if (view === 'splash') {
      const timer = setTimeout(() => {
        const savedUser = localStorage.getItem('indwin_user');
        if (savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            fetchUserData(parsed.id);
          } catch (e) {
            console.error('Failed to parse saved user:', e);
            localStorage.removeItem('indwin_user');
            setView('signup');
          }
        } else {
          setView('signup');
        }
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [view]);

  useEffect(() => {
    if (view === 'game') {
      const interval = setInterval(async () => {
        try {
          const res = await fetch('/api/game-state');
          if (res.ok) {
            const data = await res.json();
            setGameState(data);
          }
          
          // Refresh user data occasionally
          if (user) {
            const userRes = await fetch(`/api/user/${user.id}`);
            if (userRes.ok) {
              const userData = await userRes.json();
              setUser(userData);
              localStorage.setItem('indwin_user', JSON.stringify(userData));
            }
          }
        } catch (e) {
          console.error('Failed to fetch game state');
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [view, user]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const handleSupportMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMessage: Message = { role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsTyping(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Support API key is not configured.');
      }
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: chatMessages.concat(userMessage).map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: `You are the INDWIN Support Assistant. INDWIN is a premium color trading and lottery platform. 
          Rules:
          - WinGo 30s: A new game every 30 seconds.
          - Colors: Green (1,3,7,9), Red (2,4,6,8), Violet (0,5).
          - Payouts: Colors 2x (Violet 4.5x), Numbers 9x, Size 2x.
          - Betting closes 5 seconds before the period ends.
          - Users start with 1000 coins.
          Be helpful, professional, and concise. Do not give financial advice. 
          If asked about "INDWIN", explain it is a fair and diverse lottery platform.`,
        },
      });

      const botText = response.text || "I'm sorry, I'm having trouble connecting right now.";
      setChatMessages(prev => [...prev, { role: 'model', text: botText }]);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "Sorry, I encountered an error. Please try again later.";
      setChatMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
    } finally {
      setIsTyping(false);
    }
  };

  const fetchUserData = async (id: number) => {
    if (!id) return setView('login');
    try {
      const res = await fetch(`/api/user/${id}`);
      if (!res.ok) throw new Error('User not found');
      const data = await res.json();
      if (data.id) {
        setUser(data);
        localStorage.setItem('indwin_user', JSON.stringify(data));
        setView('game');
      } else {
        setView('login');
      }
    } catch (e) {
      setView('login');
    }
  };

  const handleAuth = async (isSignup: boolean) => {
    setAuthError(null);
    const cleanPhone = phone.replace(/\D/g, '');
    
    if (cleanPhone.length !== 10) {
      setAuthError('Please enter a valid 10-digit phone number');
      return;
    }
    if (!password || password.length < 6) {
      setAuthError('Password must be at least 6 characters long');
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setAuthError('Passwords do not match');
      return;
    }
    if (isSignup && !agree) {
      setAuthError('Please agree to the privacy agreement');
      return;
    }
    
    setLoading(true);
    try {
      const endpoint = isSignup ? '/api/signup' : '/api/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, password, inviteCode }),
      });
      
      const contentType = res.headers.get("content-type");
      let data;
      
      if (contentType && contentType.includes("application/json")) {
        try {
          data = await res.json();
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          setAuthError(`Server error: ${res.status}. Invalid JSON response.`);
          return;
        }
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        setAuthError(`Server error: ${res.status}. ${text.slice(0, 50)}...`);
        return;
      }

      if (data.success) {
        const userData = data.user || { id: data.userId, phone: cleanPhone, coins: 1000, role: 'user' };
        setUser(userData);
        localStorage.setItem('indwin_user', JSON.stringify(userData));
        setView('game');
      } else {
        setAuthError(data.error || 'Authentication failed');
      }
    } catch (e) {
      console.error('Auth error:', e);
      setAuthError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleBet = async (type: 'color' | 'number' | 'size', choice: string) => {
    if (!user || user.coins < betAmount * multiplier) return alert('Insufficient balance');
    if (gameState.timeLeft <= 5) return alert('Betting closed for this period');
    
    setLoading(true);
    try {
      const res = await fetch('/api/bet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, type, choice, amount: betAmount, multiplier }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setUser({ ...user, coins: data.newBalance });
        } else {
          alert(data.error);
        }
      }
    } catch (e) {
      alert('Betting error');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('indwin_user');
    setUser(null);
    setView('login');
  };

  if (view === 'splash') {
    return (
      <div className="min-h-screen bg-[#1a1a1a] flex flex-col items-center justify-between py-20 px-6 overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="relative w-full max-w-sm flex items-center justify-center"
        >
          <div className="relative">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
              className="w-64 h-64 rounded-full border-4 border-dashed border-[#facc15]/20 flex items-center justify-center"
            >
              <div className="w-48 h-48 rounded-full border-4 border-[#facc15]/40" />
            </motion.div>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="w-24 h-24 bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-2xl flex items-center justify-center shadow-2xl shadow-[#facc15]/20">
                <TrendingUp className="text-[#1a1a1a] w-14 h-14" />
              </div>
              <h1 className="mt-6 text-4xl font-black text-[#facc15] italic tracking-tighter">INDWIN</h1>
            </div>
          </div>
        </motion.div>

        <div className="text-center space-y-8 w-full">
          <p className="text-white/40 text-sm font-medium tracking-widest uppercase">Fair and diverse lottery gameplay</p>
          <div className="w-48 h-1 bg-white/5 mx-auto rounded-full overflow-hidden">
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
              className="w-full h-full bg-[#facc15]"
            />
          </div>
        </div>
      </div>
    );
  }

  if (view === 'login' || view === 'signup') {
    const isSignup = view === 'signup';
    return (
      <div className="min-h-screen bg-[#1a1a1a] text-white font-sans flex flex-col">
        <div className="p-6 flex items-center justify-between">
          <button onClick={() => setView(isSignup ? 'login' : 'signup')} className="text-white">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-lg flex items-center justify-center">
              <TrendingUp className="text-[#1a1a1a] w-5 h-5" />
            </div>
            <span className="text-2xl font-black italic tracking-tighter text-[#facc15]">INDWIN</span>
          </div>
          <div className="w-6" />
        </div>

        <div className="flex items-center justify-center gap-8 pt-10 px-8">
          <button 
            onClick={() => { setView('login'); setAuthError(null); }}
            className={`text-lg font-bold pb-2 border-b-2 transition-all ${!isSignup ? 'text-[#facc15] border-[#facc15]' : 'text-white/40 border-transparent'}`}
          >
            Login
          </button>
          <button 
            onClick={() => { setView('signup'); setAuthError(null); }}
            className={`text-lg font-bold pb-2 border-b-2 transition-all ${isSignup ? 'text-[#facc15] border-[#facc15]' : 'text-white/40 border-transparent'}`}
          >
            Register
          </button>
        </div>

        <div className="flex-1 px-8 pt-6 space-y-6">
          <div className="flex items-center justify-center gap-2">
            <div className={`w-2 h-2 rounded-full ${serverStatus === 'online' ? 'bg-green-500' : serverStatus === 'offline' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'}`} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">
              Server: {serverStatus}
            </span>
          </div>

          {authError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-3 rounded-xl text-sm font-medium flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4" />
                {authError}
              </div>
              {serverStatus === 'offline' && (
                <button 
                  onClick={() => window.location.reload()}
                  className="text-xs font-bold text-[#facc15] hover:underline self-start"
                >
                  Click here to retry
                </button>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-bold text-white/60">Phone number</label>
            <div className="flex gap-2">
              <div className="bg-[#2a2a2a] rounded-xl px-3 py-4 flex items-center gap-2 min-w-[80px]">
                <span className="text-sm font-bold text-[#facc15]">+91</span>
                <ChevronDown className="w-4 h-4 opacity-50" />
              </div>
              <input 
                type="tel" 
                value={phone}
                onChange={(e) => setPhone(e.target.value.slice(0, 10))}
                placeholder="Enter 10-digit number"
                className="flex-1 bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-white/60">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
              />
              <button onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40">
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {!isSignup && (
              <div className="flex justify-end">
                <button 
                  onClick={() => setAuthError('Please contact support to reset your password.')}
                  className="text-xs font-bold text-[#facc15] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}
          </div>

          {isSignup && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-bold text-white/60">Confirm password</label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? 'text' : 'password'} 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
                  />
                  <button onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40">
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-white/60">Invite code (Optional)</label>
                <input 
                  type="text" 
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Enter invite code (if any)"
                  className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
                />
              </div>
            </>
          )}

          {isSignup && (
            <div className="flex items-center gap-2 pt-2">
              <button 
                onClick={() => setAgree(!agree)}
                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${agree ? 'bg-[#facc15] border-[#facc15]' : 'border-white/20'}`}
              >
                {agree && <Check className="w-3 h-3 text-[#1a1a1a]" />}
              </button>
              <span className="text-xs text-white/60">
                I agree to the <span className="text-[#facc15]">Privacy Agreement</span>
              </span>
            </div>
          )}

          <div className="pt-4 space-y-4">
            <button 
              onClick={() => handleAuth(isSignup)}
              disabled={loading}
              className="w-full py-4 rounded-full bg-gradient-to-r from-[#facc15] to-[#eab308] text-[#1a1a1a] font-black text-lg shadow-lg shadow-[#facc15]/20 active:scale-95 transition-all disabled:opacity-50"
            >
              {isSignup ? 'Register' : 'Login'}
            </button>
            <button 
              onClick={() => setView(isSignup ? 'login' : 'signup')}
              className="w-full py-4 rounded-full border border-white/10 text-white font-bold active:scale-95 transition-all"
            >
              {isSignup ? 'Already have an account? Login' : 'New user? Register'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white font-sans pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#1a1a1a] px-4 py-3 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-4">
          <ChevronLeft className="w-6 h-6 text-white/60" />
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <defs>
                  <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#854d0e" />
                  </linearGradient>
                </defs>
                <path d="M20 20 L40 80 L50 50 L60 80 L80 20" fill="none" stroke="url(#goldGrad)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M10 30 L30 90 L50 60 L70 90 L90 30" fill="none" stroke="#22c55e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
              </svg>
            </div>
            <span className="font-black italic tracking-tighter text-[#facc15] text-xl">INDWIN</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowSupport(true)}>
            <Headset className="w-6 h-6 text-white/60" />
          </button>
          <Volume2 className="w-6 h-6 text-white/60" />
        </div>
      </header>

      {/* Account View */}
      {view === 'account' && (
        <div className="px-4 py-6 space-y-6">
          <div className="flex items-center gap-4 bg-[#2a2a2a] p-6 rounded-3xl border border-white/5">
            <div className="w-20 h-20 bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-full flex items-center justify-center">
              <User className="w-10 h-10 text-[#1a1a1a]" />
            </div>
            <div>
              <h3 className="text-xl font-black italic text-[#facc15]">{user?.phone}</h3>
              <p className="text-xs text-white/40 font-bold uppercase tracking-widest">UID: {user?.id}</p>
              <div className="mt-2 inline-block bg-white/5 px-2 py-0.5 rounded text-[10px] font-bold text-[#facc15] uppercase">
                {user?.role}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#2a2a2a] p-4 rounded-2xl border border-white/5">
              <p className="text-[10px] font-bold text-white/40 uppercase mb-1">Total Balance</p>
              <p className="text-xl font-black">₹{user?.coins.toLocaleString()}</p>
            </div>
            <div className="bg-[#2a2a2a] p-4 rounded-2xl border border-white/5">
              <p className="text-[10px] font-bold text-white/40 uppercase mb-1">Total Wins</p>
              <p className="text-xl font-black text-green-500">₹0</p>
            </div>
          </div>

          <div className="space-y-2">
            {user?.role === 'admin' && (
              <button 
                onClick={() => setView('admin')}
                className="w-full flex items-center justify-between p-4 bg-[#2a2a2a] rounded-2xl border border-[#facc15]/20 text-[#facc15]"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="font-bold">Admin Panel</span>
                </div>
                <ChevronLeft className="w-5 h-5 rotate-180" />
              </button>
            )}
            <button className="w-full flex items-center justify-between p-4 bg-[#2a2a2a] rounded-2xl border border-white/5">
              <div className="flex items-center gap-3">
                <History className="w-5 h-5 text-white/60" />
                <span className="font-bold">Betting History</span>
              </div>
              <ChevronLeft className="w-5 h-5 rotate-180 opacity-40" />
            </button>
            <button className="w-full flex items-center justify-between p-4 bg-[#2a2a2a] rounded-2xl border border-white/5">
              <div className="flex items-center gap-3">
                <ArrowUpCircle className="w-5 h-5 text-white/60" />
                <span className="font-bold">Transaction History</span>
              </div>
              <ChevronLeft className="w-5 h-5 rotate-180 opacity-40" />
            </button>
            <button 
              onClick={() => setShowChangePassword(true)}
              className="w-full flex items-center justify-between p-4 bg-[#2a2a2a] rounded-2xl border border-white/5"
            >
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-white/60" />
                <span className="font-bold">Change Password</span>
              </div>
              <ChevronLeft className="w-5 h-5 rotate-180 opacity-40" />
            </button>
            <button onClick={logout} className="w-full flex items-center justify-between p-4 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-500 mt-4">
              <div className="flex items-center gap-3">
                <LogOut className="w-5 h-5" />
                <span className="font-bold">Logout</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Admin View */}
      {view === 'admin' && (
        <div className="px-4 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black italic text-[#facc15]">ADMIN PANEL</h2>
            <button onClick={() => setView('account')} className="text-xs font-bold text-white/40 uppercase">Back</button>
          </div>

          <div className="bg-[#2a2a2a] rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-white/5">
              <h3 className="text-sm font-bold uppercase tracking-widest">System Configuration</h3>
            </div>
            <div className="p-4 space-y-4">
              {['min_deposit', 'max_deposit', 'min_withdraw', 'max_withdraw'].map(key => (
                <div key={key} className="flex items-center justify-between gap-4">
                  <label className="text-[10px] font-bold text-white/40 uppercase flex-1">{key.replace(/_/g, ' ')}</label>
                  <input 
                    type="number"
                    defaultValue={config[key]}
                    onBlur={(e) => handleUpdateConfig(key, e.target.value)}
                    className="w-32 bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-1 text-sm font-bold focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#2a2a2a] rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-white/5">
              <h3 className="text-sm font-bold uppercase tracking-widest">User Management</h3>
            </div>
            <div className="divide-y divide-white/5">
              {allUsers.map(u => (
                <div key={u.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold">{u.phone}</p>
                    <p className="text-[10px] text-white/40">UID: {u.id} | Balance: ₹{u.coins}</p>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingUser(u);
                      setNewBalance(u.coins.toString());
                    }}
                    className="bg-[#facc15] text-[#1a1a1a] px-3 py-1 rounded-lg text-[10px] font-bold uppercase"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>

          {editingUser && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-6">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-[#1a1a1a] w-full max-w-sm rounded-3xl border border-white/10 p-6 space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold">Edit Balance</h3>
                  <button onClick={() => setEditingUser(null)}><X className="w-6 h-6" /></button>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-white/40 font-bold uppercase">User: {editingUser.phone}</p>
                  <label className="text-[10px] font-bold text-white/40 uppercase">Balance</label>
                  <input 
                    type="number" 
                    value={newBalance}
                    onChange={(e) => setNewBalance(e.target.value)}
                    className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-[#facc15]"
                  />
                  <button 
                    onClick={handleUpdateBalance}
                    className="w-full py-3 bg-[#facc15] text-[#1a1a1a] rounded-xl font-black uppercase shadow-lg shadow-[#facc15]/20 mb-4"
                  >
                    Update Balance
                  </button>

                  <div className="pt-4 border-t border-white/5">
                    <label className="text-[10px] font-bold text-white/40 uppercase">Reset Password</label>
                    <input 
                      type="text" 
                      value={adminNewPassword}
                      onChange={(e) => setAdminNewPassword(e.target.value)}
                      placeholder="New password"
                      className="w-full bg-[#2a2a2a] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#facc15] mt-1"
                    />
                    <button 
                      onClick={handleAdminUpdatePassword}
                      className="w-full py-3 border border-[#facc15] text-[#facc15] rounded-xl font-black uppercase mt-2"
                    >
                      Reset Password
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      )}

      {/* Wallet View */}
      {view === 'wallet' && (
        <div className="px-4 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black italic text-[#facc15]">WALLET</h2>
            <button onClick={() => setView('game')} className="text-xs font-bold text-white/40 uppercase">Back</button>
          </div>
          
          <div className="bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-3xl p-8 text-[#1a1a1a] shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest opacity-60 mb-2">Available Balance</p>
            <h3 className="text-5xl font-black tracking-tighter">₹{user?.coins.toLocaleString()}</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => {
                setShowWalletModal('deposit');
                setWalletAmount('');
              }}
              className="bg-[#2a2a2a] p-6 rounded-3xl border border-white/5 flex flex-col items-center gap-3 group active:scale-95 transition-all"
            >
              <div className="w-12 h-12 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-500 group-hover:bg-green-500 group-hover:text-white transition-all">
                <ArrowUpCircle className="w-6 h-6" />
              </div>
              <span className="font-bold">Deposit</span>
            </button>
            <button 
              onClick={() => {
                setShowWalletModal('withdraw');
                setWalletAmount('');
              }}
              className="bg-[#2a2a2a] p-6 rounded-3xl border border-white/5 flex flex-col items-center gap-3 group active:scale-95 transition-all"
            >
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 group-hover:bg-red-500 group-hover:text-white transition-all">
                <ArrowDownCircle className="w-6 h-6" />
              </div>
              <span className="font-bold">Withdraw</span>
            </button>
          </div>
        </div>
      )}

      {/* Game View */}
      {view === 'game' && (
        <>
          {/* Announcement Bar */}
      <div className="px-4 py-2">
        <div className="bg-[#2a2a2a] rounded-full px-4 py-2 flex items-center gap-3 border border-white/5">
          <Volume2 className="w-4 h-4 text-[#facc15]" />
          <div className="flex-1 overflow-hidden">
            <p className="text-[10px] text-white/80 whitespace-nowrap animate-marquee">
              "Coming Soon! 🎉 Something exciting is on the way! Keep an eye out for updates"
            </p>
          </div>
          <button className="bg-[#facc15] text-[#1a1a1a] text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
            <div className="w-1 h-1 bg-[#1a1a1a] rounded-full animate-pulse" />
            Detail
          </button>
        </div>
      </div>

      {/* Balance Card */}
      <div className="px-4 py-4">
        <div className="bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-2xl p-6 text-[#1a1a1a] shadow-xl shadow-[#facc15]/10">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2 bg-black/10 px-3 py-1 rounded-full">
              <Wallet className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Balance</span>
            </div>
            <RefreshCw className="w-5 h-5 opacity-60" />
          </div>
          <h2 className="text-4xl font-black tracking-tighter">₹{user?.coins.toLocaleString()}</h2>
          <div className="flex gap-4 mt-6">
            <button onClick={() => setView('wallet')} className="flex-1 bg-[#1a1a1a] text-[#facc15] py-3 rounded-xl font-bold text-sm">Withdraw</button>
            <button onClick={() => setView('wallet')} className="flex-1 bg-white/20 text-[#1a1a1a] py-3 rounded-xl font-bold text-sm">Deposit</button>
          </div>
        </div>
      </div>

      {/* Game Tabs */}
      <div className="px-4 py-4">
        <div className="grid grid-cols-4 gap-2">
          {['Win Go 30s', 'Win Go 1Min', 'Win Go 3Min', 'Win Go 5Min'].map((tab, i) => (
            <button 
              key={tab}
              className={`p-3 rounded-2xl flex flex-col items-center gap-2 transition-all ${i === 0 ? 'bg-gradient-to-b from-[#facc15] to-[#eab308] text-[#1a1a1a]' : 'bg-[#2a2a2a] text-white/40'}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${i === 0 ? 'bg-white/20' : 'bg-white/5'}`}>
                <Clock className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-center leading-tight">{tab}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Game Board */}
      <div className="px-4 space-y-4">
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 rounded-3xl p-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
          
          <div className="flex justify-between items-start relative z-10">
            <div className="space-y-3">
              <button className="flex items-center gap-2 bg-black/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                <LayoutDashboard className="w-3 h-3 text-white" />
                <span className="text-[10px] font-bold text-white">How to play</span>
              </button>
              
              <div className="space-y-2">
                <p className="text-xs font-bold text-white/80">Win Go 30s</p>
                <div className="flex gap-1.5">
                  {gameState.history.slice(0, 5).map((h, i) => (
                    <div key={i} className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-inner ${h.color === 'green' ? 'bg-green-500' : h.color === 'red' ? 'bg-red-500' : 'bg-purple-500'}`}>
                      {h.number}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-right space-y-2">
              <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest">Time remaining</span>
              <div className="flex gap-1 justify-end">
                {['0', '0', ':', ...gameState.timeLeft.toString().padStart(2, '0').split('')].map((char, i) => (
                  <div key={i} className={`w-7 h-9 rounded-lg flex items-center justify-center text-xl font-black ${char === ':' ? 'text-white bg-transparent w-2' : 'bg-black/40 text-white backdrop-blur-md'}`}>
                    {char}
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-mono text-white/60 mt-2">{gameState.period || '20260301100052274'}</p>
            </div>
          </div>
        </div>

        {/* Betting Panel */}
        <div className="bg-[#2a2a2a] rounded-3xl p-4 border border-white/5 space-y-6">
          {/* Colors */}
          <div className="grid grid-cols-3 gap-3">
            <button onClick={() => handleBet('color', 'green')} className="bg-green-500 py-3 rounded-xl font-black text-sm shadow-lg shadow-green-500/20 active:scale-95">Green</button>
            <button onClick={() => handleBet('color', 'violet')} className="bg-purple-500 py-3 rounded-xl font-black text-sm shadow-lg shadow-purple-500/20 active:scale-95">Violet</button>
            <button onClick={() => handleBet('color', 'red')} className="bg-red-500 py-3 rounded-xl font-black text-sm shadow-lg shadow-red-500/20 active:scale-95">Red</button>
          </div>

          {/* Number Grid */}
          <div className="grid grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => {
              let colorClass = 'bg-red-500';
              if (num === 0) colorClass = 'bg-gradient-to-br from-red-500 to-purple-500';
              else if (num === 5) colorClass = 'bg-gradient-to-br from-green-500 to-purple-500';
              else if ([1, 3, 7, 9].includes(num)) colorClass = 'bg-green-500';
              
              return (
                <button 
                  key={num}
                  onClick={() => handleBet('number', num.toString())}
                  className={`aspect-square rounded-full flex items-center justify-center text-xl font-black shadow-lg active:scale-90 transition-all relative overflow-hidden ${colorClass}`}
                >
                  <div className="absolute inset-0 bg-white/10" />
                  <span className="relative z-10">{num}</span>
                </button>
              );
            })}
          </div>

          {/* Multipliers */}
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            <button className="px-4 py-2 rounded-lg text-[10px] font-bold bg-transparent border border-red-500/50 text-red-500">Random</button>
            {[1, 5, 10, 20, 50, 100].map(m => (
              <button 
                key={m}
                onClick={() => setMultiplier(m)}
                className={`px-4 py-2 rounded-lg text-[10px] font-bold transition-all ${multiplier === m ? 'bg-[#22c55e] text-white' : 'bg-white/5 text-white/40'}`}
              >
                X{m}
              </button>
            ))}
          </div>

          {/* Big/Small */}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => handleBet('size', 'big')} className="bg-[#eab308] py-4 rounded-2xl font-black text-lg text-[#1a1a1a] shadow-lg shadow-[#eab308]/20 active:scale-95">Big</button>
            <button onClick={() => handleBet('size', 'small')} className="bg-blue-500 py-4 rounded-2xl font-black text-lg text-white shadow-lg shadow-blue-500/20 active:scale-95">Small</button>
          </div>
        </div>

        {/* Game History Tabs */}
        <div className="bg-[#2a2a2a] rounded-3xl overflow-hidden border border-white/5">
          <div className="flex p-2 gap-2">
            {['Game history', 'Chart', 'My history'].map((tab, i) => (
              <button 
                key={tab} 
                className={`flex-1 py-3 rounded-xl text-[10px] font-bold transition-all ${i === 0 ? 'text-[#1a1a1a] bg-gradient-to-r from-[#facc15] to-[#eab308]' : 'text-white/40 hover:bg-white/5'}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {gameState.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-xs font-medium py-2 border-b border-white/5 last:border-0">
                <span className="font-mono text-white/40">{h.period}</span>
                <div className="flex items-center gap-4">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${h.color === 'green' ? 'bg-green-500' : h.color === 'red' ? 'bg-red-500' : 'bg-purple-500'}`}>
                    {h.number}
                  </div>
                  <span className={`uppercase font-bold ${h.size === 'big' ? 'text-[#facc15]' : 'text-blue-500'}`}>{h.size}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )}

  {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#1a1a1a] border-t border-white/5 px-4 py-3 z-50">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button className="flex flex-col items-center gap-1 text-white/40">
            <Gift className="w-6 h-6" />
            <span className="text-[10px] font-bold">Promotion</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-white/40">
            <BarChart3 className="w-6 h-6" />
            <span className="text-[10px] font-bold">Activity</span>
          </button>
          <button onClick={() => setView('game')} className="relative -top-6">
            <div className="w-16 h-16 bg-gradient-to-br from-[#facc15] to-[#eab308] rounded-2xl flex items-center justify-center shadow-2xl shadow-[#facc15]/40 rotate-45">
              <LayoutGrid className="text-[#1a1a1a] w-8 h-8 -rotate-45" />
            </div>
          </button>
          <button onClick={() => setView('wallet')} className="flex flex-col items-center gap-1 text-white/40">
            <Wallet className="w-6 h-6" />
            <span className="text-[10px] font-bold">Wallet</span>
          </button>
          <button onClick={() => setView('account')} className="flex flex-col items-center gap-1 text-white/40">
            <User className="w-6 h-6" />
            <span className="text-[10px] font-bold">Account</span>
          </button>
        </div>
      </nav>

      {/* Wallet Action Modal */}
      <AnimatePresence>
        {showWalletModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#1a1a1a] w-full max-w-sm rounded-3xl border border-white/10 p-6 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold uppercase tracking-widest">{showWalletModal}</h3>
                <button onClick={() => setShowWalletModal(null)}><X className="w-6 h-6" /></button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <p className="text-[10px] font-bold text-white/40 uppercase mb-2">
                    {showWalletModal === 'deposit' ? 'Deposit Limits' : 'Withdrawal Limits'}
                  </p>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Min: ₹{showWalletModal === 'deposit' ? config.min_deposit : config.min_withdraw}</span>
                    <span>Max: ₹{showWalletModal === 'deposit' ? config.max_deposit : config.max_withdraw}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/60">Amount (₹)</label>
                  <input 
                    type="number" 
                    value={walletAmount}
                    onChange={(e) => setWalletAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-lg font-bold focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
                  />
                </div>
              </div>

              <button 
                onClick={handleWalletAction}
                disabled={loading}
                className={`w-full py-4 rounded-xl font-black uppercase shadow-lg transition-all active:scale-95 disabled:opacity-50 ${
                  showWalletModal === 'deposit' 
                    ? 'bg-green-500 text-white shadow-green-500/20' 
                    : 'bg-[#facc15] text-[#1a1a1a] shadow-[#facc15]/20'
                }`}
              >
                {loading ? 'Processing...' : `Confirm ${showWalletModal}`}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Change Password Modal */}
      <AnimatePresence>
        {showChangePassword && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#1a1a1a] w-full max-w-sm rounded-3xl border border-white/10 p-6 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Change Password</h3>
                <button onClick={() => setShowChangePassword(false)}><X className="w-6 h-6" /></button>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/60">New Password</label>
                  <input 
                    type="password" 
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/60">Confirm New Password</label>
                  <input 
                    type="password" 
                    value={confirmNewPasswordInput}
                    onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-[#2a2a2a] rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#facc15]/50"
                  />
                </div>
              </div>
              <button 
                onClick={handleChangePassword}
                className="w-full py-4 bg-gradient-to-r from-[#facc15] to-[#eab308] text-[#1a1a1a] rounded-xl font-black uppercase shadow-lg shadow-[#facc15]/20"
              >
                Change Password
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Support Chat Modal */}
      <AnimatePresence>
        {showSupport && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-[100] bg-[#1a1a1a] flex flex-col"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-[#2a2a2a]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#facc15] rounded-full flex items-center justify-center">
                  <Headset className="w-6 h-6 text-[#1a1a1a]" />
                </div>
                <div>
                  <h3 className="font-bold">Support Chat</h3>
                  <p className="text-[10px] text-[#facc15] font-bold uppercase tracking-widest">Online</p>
                </div>
              </div>
              <button onClick={() => setShowSupport(false)} className="p-2 hover:bg-white/5 rounded-full">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-[#facc15] text-[#1a1a1a] rounded-tr-none' : 'bg-[#2a2a2a] text-white rounded-tl-none'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#2a2a2a] p-3 rounded-2xl rounded-tl-none flex gap-1">
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1 h-1 bg-white rounded-full" />
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1 h-1 bg-white rounded-full" />
                    <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1 h-1 bg-white rounded-full" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 border-t border-white/5 bg-[#1a1a1a]">
              <div className="flex gap-2 bg-[#2a2a2a] p-2 rounded-2xl border border-white/5">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSupportMessage()}
                  placeholder="Type your message..."
                  className="flex-1 bg-transparent px-2 py-1 text-sm focus:outline-none"
                />
                <button 
                  onClick={handleSupportMessage}
                  disabled={!chatInput.trim() || isTyping}
                  className="w-10 h-10 bg-[#facc15] rounded-xl flex items-center justify-center text-[#1a1a1a] disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Buttons */}
      <div className="fixed bottom-28 right-6 flex flex-col gap-4 z-[90]">
        <motion.button 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-2xl overflow-hidden border-2 border-blue-500"
        >
          <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-10 h-10 text-white">
              <path d="M20 80 Q50 20 80 80 M30 50 Q50 30 70 50" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
              <circle cx="40" cy="40" r="4" fill="currentColor" />
              <circle cx="60" cy="40" r="4" fill="currentColor" />
            </svg>
          </div>
        </motion.button>

        {!showSupport && (
          <motion.button 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            onClick={() => setShowSupport(true)}
            className="w-14 h-14 bg-blue-500 rounded-full flex items-center justify-center shadow-2xl shadow-blue-500/40 active:scale-90 transition-all"
          >
            <MessageSquare className="w-7 h-7 text-white" />
          </motion.button>
        )}
      </div>
    </div>
  );
}
