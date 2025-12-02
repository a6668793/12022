import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, Wallet, Trash2, X, Settings, Calendar, Home, 
  PieChart, BarChart3, Camera, Heart, Star, 
  Target, Bell, MessageCircle, ChevronRight, RefreshCw,
  Sparkles, Coffee, Utensils, Bus, ShoppingBag, Gamepad2, 
  Home as HomeIcon, Stethoscope, Smartphone, List, User, Share, 
  Image as ImageIcon, Plane, Gift, TrendingUp, Repeat, CalendarClock,
  Car, GraduationCap, Scissors, Beer, PawPrint, Clock, Globe, CreditCard, ChevronDown, Upload, Edit2, Key, Save, PiggyBank, Briefcase,
  Shield, Users, Music, MoreHorizontal, CheckCircle2, Moon, Sun, AlertTriangle, ChevronLeft
} from 'lucide-react';

// ----------------------------------------------------------------
// Gemini API 設定與工具
// ----------------------------------------------------------------
const apiKey = ""; 

const callGeminiVision = async (base64Image, prompt, userKey) => {
  const keyToUse = userKey || apiKey;
  if (!keyToUse) return null;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${keyToUse}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inlineData: { mimeType: "image/jpeg", data: base64Image } }
            ]
          }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );
    
    if (!response.ok) throw new Error(`API Error: ${response.status}`);

    const data = await response.json();
    if (!data.candidates || data.candidates.length === 0) return {}; 

    const text = data.candidates[0].content.parts[0].text;
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Gemini Vision API Error:", error);
    return {};
  }
};

const callGeminiText = async (prompt, userKey) => {
  const keyToUse = userKey || apiKey;
  if (!keyToUse) return "記帳是愛自己的第一步 ( ˘ ³˘)♥";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${keyToUse}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );
    
    if (!response.ok) return "記帳是愛自己的第一步 ( ˘ ³˘)♥";

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "記帳是愛自己的第一步 ( ˘ ³˘)♥";
  } catch (error) {
    console.error("Gemini Text API Error:", error);
    return "記帳是愛自己的第一步 ( ˘ ³˘)♥"; 
  }
};

// ----------------------------------------------------------------
// 主程式
// ----------------------------------------------------------------

const BookkeepingApp = () => {
  // --- 狀態管理 ---
  const [showSplash, setShowSplash] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);

  // 主題設定
  const [theme, setTheme] = useState(() => localStorage.getItem('pocketo_theme') || 'light');
  const isDark = theme === 'dark';

  // API Key
  const [userApiKey, setUserApiKey] = useState(() => localStorage.getItem('pocketo_api_key') || '');

  // 帳戶管理
  const [accounts, setAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem('pocketo_accounts');
      return saved ? JSON.parse(saved) : [{ id: 'default', name: '日常錢包' }];
    } catch (e) { return [{ id: 'default', name: '日常錢包' }]; }
  });
  const [currentAccountId, setCurrentAccountId] = useState(() => localStorage.getItem('pocketo_current_account') || 'default');

  // 交易紀錄
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('pocketo_data_v2');
      let data = saved ? JSON.parse(saved) : [];
      if (data.length > 0 && !data[0].accountId) {
        data = data.map(t => ({ ...t, accountId: 'default' }));
      }
      return data;
    } catch (e) { return []; }
  });

  // 存錢目標
  const [goals, setGoals] = useState(() => {
    try {
      const saved = localStorage.getItem('pocketo_goals');
      return saved ? JSON.parse(saved) : [
        { id: 1, name: '日本旅遊基金', target: 50000, current: 12000, type: 'travel', image: null },
        { id: 2, name: '買新包包', target: 80000, current: 45000, type: 'item', image: null }
      ];
    } catch (e) { return []; }
  });

  // 固定收支
  const [recurringItems, setRecurringItems] = useState(() => {
    try {
      const saved = localStorage.getItem('pocketo_recurring');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // 預算管理
  const [budgets, setBudgets] = useState(() => {
    try {
      const saved = localStorage.getItem('pocketo_budgets');
      if (saved) return JSON.parse(saved);
      const oldBudget = localStorage.getItem('pocketo_budget');
      return { 'default': oldBudget ? Number(oldBudget) : 20000 };
    } catch (e) { return { 'default': 20000 }; }
  });

  // 使用者設定
  const [userName, setUserName] = useState(() => {
    try {
        let saved = localStorage.getItem('pocketo_username');
        if (saved && saved.startsWith('"') && saved.endsWith('"')) {
            saved = JSON.parse(saved);
        }
        return saved || 'Connie';
    } catch (e) { return 'Connie'; }
  });
  const [userAvatar, setUserAvatar] = useState(() => localStorage.getItem('pocketo_avatar') || null);

  const [view, setView] = useState('home'); 
  const [isLoading, setIsLoading] = useState(false);
  const [dailyQuote, setDailyQuote] = useState("今天有記帳嗎？⸜(｡˃ ᵕ ˂ )⸝♡");
  const [showNotification, setShowNotification] = useState(true);
  const [motivationTag, setMotivationTag] = useState('努力存錢，買下夢想 ✨');

  // 新增交易表單狀態
  const [newTrans, setNewTrans] = useState({
    type: 'expense',
    amount: '',
    category: '飲食',
    note: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5) 
  });

  // UI 狀態
  const [newGoalData, setNewGoalData] = useState({ name: '', target: '', type: 'travel', image: null });
  const [showAddRecurringModal, setShowAddRecurringModal] = useState(false);
  const [newRecurringData, setNewRecurringData] = useState({ name: '', amount: '', type: 'expense', category: '固定支出', day: 1 });
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [newAccountData, setNewAccountData] = useState({ name: '' });
  
  // 存錢功能狀態
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');

  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [editBudgetValue, setEditBudgetValue] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState(null);

  const currentAccount = accounts.find(a => a.id === currentAccountId) || accounts[0];
  const currentSymbol = '$'; 
  const currentBudget = budgets[currentAccountId] || 0;

  const fileInputRef = useRef(null);
  const goalImageInputRef = useRef(null);
  const avatarInputRef = useRef(null);
  const depositInputRef = useRef(null);

  // --- Effects ---
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => { localStorage.setItem('pocketo_data_v2', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem('pocketo_goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('pocketo_budgets', JSON.stringify(budgets)); }, [budgets]);
  useEffect(() => { localStorage.setItem('pocketo_username', userName); }, [userName]);
  useEffect(() => { localStorage.setItem('pocketo_recurring', JSON.stringify(recurringItems)); }, [recurringItems]);
  useEffect(() => { localStorage.setItem('pocketo_accounts', JSON.stringify(accounts)); }, [accounts]);
  useEffect(() => { localStorage.setItem('pocketo_current_account', currentAccountId); }, [currentAccountId]);
  useEffect(() => { localStorage.setItem('pocketo_api_key', userApiKey); }, [userApiKey]);
  useEffect(() => { 
    if(userAvatar) localStorage.setItem('pocketo_avatar', userAvatar);
    else localStorage.removeItem('pocketo_avatar');
  }, [userAvatar]);
  useEffect(() => { localStorage.setItem('pocketo_theme', theme); }, [theme]);

  useEffect(() => {
    const checkRecurring = () => {
      const today = new Date();
      const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      let hasNewTransactions = false;
      const updatedRecurring = recurringItems.map(item => {
        if (item.lastProcessedMonth !== currentMonthKey && today.getDate() >= item.day) {
          const transDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(item.day).padStart(2, '0')}`;
          setTransactions(prev => [{
            id: Date.now() + Math.random(),
            accountId: currentAccountId, 
            type: item.type,
            amount: Number(item.amount),
            category: item.category,
            note: `[固定] ${item.name}`,
            date: transDate,
            time: '09:00'
          }, ...prev]);
          hasNewTransactions = true;
          return { ...item, lastProcessedMonth: currentMonthKey };
        }
        return item;
      });
      if (hasNewTransactions) setRecurringItems(updatedRecurring);
    };
    if (recurringItems.length > 0) checkRecurring();
  }, [recurringItems, currentAccountId]);

  useEffect(() => {
    const motivationList = ['努力存錢，買下夢想 ✨', '積少成多，財富自由 💰', '堅持就是勝利 💪', '理性消費，快樂加倍 🧠', '小錢也能滾成大財富 📈', '每一塊錢都重要 🪙', '未來的你會感謝現在的你 ❤️', '今日省一筆，明日去旅行 ✈️', '記帳是變有錢的第一步 🚀'];
    setMotivationTag(motivationList[Math.floor(Math.random() * motivationList.length)]);
    if(userApiKey) {
       const fetchQuote = async () => {
          const today = new Date().toDateString();
          const savedQuote = localStorage.getItem('pocketo_quote');
          if (savedQuote && localStorage.getItem('pocketo_quote_date') === today) {
            setDailyQuote(savedQuote);
          } else {
            const quote = await callGeminiText("給我一句關於省錢、理財或記帳的可愛正能量短語，20字內。", userApiKey);
            if (quote) { setDailyQuote(quote); localStorage.setItem('pocketo_quote', quote); localStorage.setItem('pocketo_quote_date', today); }
          }
       };
       fetchQuote();
    }
  }, [userApiKey]);

  // --- Helpers ---
  const accountTrans = transactions.filter(t => t.accountId === currentAccountId || (!t.accountId && currentAccountId === 'default'));
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const monthTrans = accountTrans.filter(t => t.date.startsWith(currentMonthStr));
  const monthExpense = monthTrans.filter(t => t.type === 'expense' && t.category !== '投資').reduce((a, c) => a + Number(c.amount), 0);
  const monthIncome = monthTrans.filter(t => t.type === 'income').reduce((a, c) => a + Number(c.amount), 0);
  const monthInvestment = monthTrans.filter(t => t.category === '投資' && t.type === 'expense').reduce((a, c) => a + Number(c.amount), 0);
  const budgetLeft = currentBudget - monthExpense;
  const budgetAlert = currentBudget > 0 && budgetLeft < (currentBudget * 0.2);

  const categoryConfig = {
    '飲食': { icon: <Utensils size={18} />, color: 'bg-orange-100 text-orange-600' },
    '飲品': { icon: <Coffee size={18} />, color: 'bg-amber-100 text-amber-700' },
    '交通': { icon: <Bus size={18} />, color: 'bg-blue-100 text-blue-600' },
    '開車': { icon: <Car size={18} />, color: 'bg-slate-100 text-slate-600' },
    '服飾': { icon: <ShoppingBag size={18} />, color: 'bg-pink-100 text-pink-600' },
    '美容': { icon: <Scissors size={18} />, color: 'bg-rose-100 text-rose-500' },
    '娛樂': { icon: <Gamepad2 size={18} />, color: 'bg-purple-100 text-purple-600' },
    '聚會': { icon: <Beer size={18} />, color: 'bg-yellow-100 text-yellow-600' },
    '居家': { icon: <HomeIcon size={18} />, color: 'bg-green-100 text-green-600' },
    '寵物': { icon: <PawPrint size={18} />, color: 'bg-orange-50 text-orange-800' },
    '醫療': { icon: <Stethoscope size={18} />, color: 'bg-red-100 text-red-600' },
    '學習': { icon: <GraduationCap size={18} />, color: 'bg-indigo-100 text-indigo-600' },
    '3C':   { icon: <Smartphone size={18} />, color: 'bg-gray-100 text-gray-600' },
    '其他': { icon: <Sparkles size={18} />, color: 'bg-teal-100 text-teal-600' },
    '薪資': { icon: <Wallet size={18} />, color: 'bg-emerald-100 text-emerald-600' },
    '獎金': { icon: <Star size={18} />, color: 'bg-amber-100 text-amber-600' },
    '投資': { icon: <BarChart3 size={18} />, color: 'bg-emerald-100 text-emerald-600' },
    '固定支出': { icon: <Repeat size={18} />, color: 'bg-slate-100 text-slate-600' },
    '固定收入': { icon: <Repeat size={18} />, color: 'bg-emerald-100 text-emerald-600' },
  };

  const getCategories = (type) => type === 'expense' 
    ? ['飲食', '飲品', '交通', '開車', '服飾', '美容', '聚會', '居家', '寵物', '醫療', '學習', '3C', '投資', '其他']
    : ['薪資', '獎金', '投資', '其他', '固定收入'];

  // --- Handlers ---
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!userApiKey) { alert("請先在「設定」中輸入您的 Google Gemini API Key 才能使用 AI 辨識功能喔！"); return; }
    setIsLoading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const result = await callGeminiVision(reader.result.split(',')[1], `分析記帳單據...`, userApiKey);
        if (result && (result.amount || result.category)) {
          setNewTrans(p => ({ ...p, amount: result.amount || p.amount, category: result.category || p.category, note: result.note || p.note, date: result.date || p.date }));
          alert('✨ 掃描成功！');
        } else { alert('🤔 AI 似乎沒看懂這張圖，請手動輸入試試看！'); }
      } catch (e) { console.error(e); alert('嗚嗚，連線發生問題 > <'); } finally { setIsLoading(false); }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTrans.amount) return;
    setTransactions([{ id: Date.now(), accountId: currentAccountId, ...newTrans, amount: Number(newTrans.amount) }, ...transactions]);
    setNewTrans({ type: 'expense', amount: '', category: '飲食', note: '', date: new Date().toISOString().split('T')[0], time: new Date().toTimeString().slice(0, 5) });
    setView('home');
  };

  const handleDelete = (id) => { if(window.confirm('確定刪除？')) setTransactions(transactions.filter(t => t.id !== id)); };
  
  const handleAddGoal = () => {
    if (!newGoalData.name || !newGoalData.target) return;
    setGoals([...goals, { id: Date.now(), name: newGoalData.name, target: Number(newGoalData.target), current: 0, type: newGoalData.type, image: newGoalData.image }]);
    setView('goals');
    setNewGoalData({ name: '', target: '', type: 'travel', image: null });
  };

  const confirmDeleteGoal = (id) => {
    setGoalToDelete(id);
    setShowDeleteConfirm(true);
  };

  const executeDeleteGoal = () => {
    if (goalToDelete) {
      setGoals(prev => prev.filter(g => g.id !== goalToDelete));
      setShowDeleteConfirm(false);
      setGoalToDelete(null);
    }
  };
  
  const handleDeposit = () => {
    if (!depositAmount || selectedGoalId === null) return;
    const amount = Number(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("請輸入有效的金額");
      return;
    }

    setGoals(currentGoals => currentGoals.map(g => {
        if (g.id === selectedGoalId) {
            const current = Number(g.current) || 0;
            return { ...g, current: current + amount };
        }
        return g;
    }));
    
    setShowDepositModal(false);
    setDepositAmount('');
    setShowCelebration(true);
    setTimeout(() => setShowCelebration(false), 1200);
  };

  const openDepositModal = (id) => {
    setSelectedGoalId(id);
    setShowDepositModal(true);
    setTimeout(() => {
        if(depositInputRef.current) depositInputRef.current.focus();
    }, 100);
  };

  const handleAddRecurring = () => {
    if (!newRecurringData.name || !newRecurringData.amount) return;
    setRecurringItems([...recurringItems, { id: Date.now(), ...newRecurringData, lastProcessedMonth: '' }]);
    setShowAddRecurringModal(false);
    setNewRecurringData({ name: '', amount: '', type: 'expense', category: '固定支出', day: 1 });
  };
  const handleDeleteRecurring = (id) => { if(window.confirm('刪除設定？')) setRecurringItems(recurringItems.filter(item => item.id !== id)); };

  const handleAddAccount = () => {
    if (!newAccountData.name) return;
    const newAccount = { id: Date.now().toString(), name: newAccountData.name };
    setAccounts([...accounts, newAccount]);
    setBudgets({ ...budgets, [newAccount.id]: 0 });
    setCurrentAccountId(newAccount.id);
    setShowAccountModal(false);
    setNewAccountData({ name: '' });
  };

  const handleDeleteAccount = (id) => {
    if (accounts.length <= 1) { alert("至少需要保留一個帳戶喔！"); return; }
    if (window.confirm("確定要刪除這個帳戶嗎？")) {
      const newAccounts = accounts.filter(acc => acc.id !== id);
      setAccounts(newAccounts);
      if (currentAccountId === id) setCurrentAccountId(newAccounts[0].id);
      const newBudgets = { ...budgets };
      delete newBudgets[id];
      setBudgets(newBudgets);
    }
  };

  const handleUpdateBudget = () => {
    setBudgets({ ...budgets, [currentAccountId]: Number(editBudgetValue) });
    setIsEditingBudget(false);
  };

  const handleGoalImageUpload = (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onloadend = () => { setNewGoalData(prev => ({ ...prev, image: reader.result })); };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onloadend = () => { setUserAvatar(reader.result); };
    reader.readAsDataURL(file);
  };

  // --- Style Classes ---
  const bgMain = isDark ? 'bg-stone-950' : 'bg-[#FAFAF9]';
  const bgCard = isDark ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-100';
  const textMain = isDark ? 'text-stone-100' : 'text-stone-800';
  const textSub = isDark ? 'text-stone-400' : 'text-stone-500';
  const bgAccent = isDark ? 'bg-stone-800' : 'bg-[#F5F2EB] border-[#EBE5D9]';

  // --- Components ---

  const CelebrationOverlay = () => (
    <div className={`fixed inset-0 z-[100] pointer-events-none flex items-center justify-center transition-opacity duration-300 ${showCelebration ? 'opacity-100' : 'opacity-0'}`}>
      <div className="relative z-10 flex flex-col items-center justify-center scale-150">
         <div className="absolute animate-ping w-32 h-32 rounded-full bg-yellow-200 opacity-20"></div>
         <div className="absolute w-2 h-2 bg-red-400 rounded-full animate-[ping_1s_ease-out_infinite]" style={{top: '-40px', left: '20px'}}></div>
         <div className="absolute w-2 h-2 bg-blue-400 rounded-full animate-[ping_1s_ease-out_infinite_0.2s]" style={{bottom: '-40px', right: '20px'}}></div>
         <div className="absolute w-2 h-2 bg-green-400 rounded-full animate-[ping_1s_ease-out_infinite_0.4s]" style={{top: '0px', right: '50px'}}></div>
         <div className="absolute w-2 h-2 bg-purple-400 rounded-full animate-[ping_1s_ease-out_infinite_0.1s]" style={{bottom: '0px', left: '-50px'}}></div>
         <h2 className="text-4xl font-bold text-stone-800 drop-shadow-lg bg-white/80 px-6 py-2 rounded-full border-2 border-stone-100 animate-bounce">你好棒！✨</h2>
      </div>
    </div>
  );

  const SplashScreen = () => (
    <div className={`fixed inset-0 z-[100] ${bgMain} flex flex-col items-center justify-center transition-opacity duration-1000 ${showSplash ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <div className="relative mb-8">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-[#D9F99D] border-r-[#2DD4BF] border-b-[#D9F99D] border-l-[#FDE047] animate-spin-slow shadow-[0_0_15px_rgba(45,212,191,0.3)]"></div>
          <div className="animate-shake-delay flex items-center justify-center w-full h-full overflow-hidden rounded-full">
             {userAvatar ? (
               <img src={userAvatar} alt="Avatar" className="w-full h-full object-cover" />
             ) : (
               <div className={`text-stone-700 relative ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>
                 <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                   <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" />
                   <path d="M4 6v12c0 1.1.9 2 2 2h14v-4" />
                   <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z" />
                   <path d="M15 12v4" className="opacity-50" strokeWidth="1" strokeDasharray="2 2" /> 
                 </svg>
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-1 -ml-1 text-lg font-serif font-bold">$</div>
               </div>
             )}
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center">
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500&display=swap" rel="stylesheet" />
        <div className="flex items-baseline gap-3 overflow-hidden">
          <h1 className={`text-3xl ${textMain} animate-slide-up-fade tracking-[0.2em]`} style={{ fontFamily: '"Noto Sans TC", sans-serif', fontWeight: 300, animationDelay: '0.5s' }}>
            小口袋
          </h1>
          <h1 className={`text-3xl ${textSub} animate-slide-up-fade tracking-widest`} style={{ fontFamily: '"Noto Sans TC", sans-serif', fontWeight: 400, animationDelay: '1s' }}>
            Pocketo
          </h1>
        </div>
      </div>
    </div>
  );

  const Navbar = () => (
    <nav className={`fixed bottom-0 w-full max-w-md ${isDark ? 'bg-stone-900/90 border-stone-800' : 'bg-white/95 border-stone-100'} backdrop-blur-md border-t px-6 py-3 flex justify-between items-center z-50 safe-area-pb`}>
      <button onClick={() => setView('home')} className={`flex flex-col items-center space-y-1 ${view === 'home' ? (isDark ? 'text-white' : 'text-stone-800') : 'text-stone-400'}`}><HomeIcon size={24} strokeWidth={view==='home'?2.5:2} /><span className="text-[10px] font-bold">首頁</span></button>
      <button onClick={() => setView('stats')} className={`flex flex-col items-center space-y-1 ${view === 'stats' ? (isDark ? 'text-white' : 'text-stone-800') : 'text-stone-400'}`}><PieChart size={24} strokeWidth={view==='stats'?2.5:2} /><span className="text-[10px] font-bold">報表</span></button>
      <div className="relative -top-6"><button onClick={() => setView('add')} className="bg-stone-800 text-white w-14 h-14 rounded-full shadow-lg flex items-center justify-center transform active:scale-95 border-4 border-transparent"><Plus size={28} /></button></div>
      <button onClick={() => setView('goals')} className={`flex flex-col items-center space-y-1 ${view === 'goals' ? (isDark ? 'text-white' : 'text-stone-800') : 'text-stone-400'}`}><Target size={24} strokeWidth={view==='goals'?2.5:2} /><span className="text-[10px] font-bold">存錢目標</span></button>
      <button onClick={() => setView('settings')} className={`flex flex-col items-center space-y-1 ${view === 'settings' ? (isDark ? 'text-white' : 'text-stone-800') : 'text-stone-400'}`}><Settings size={24} strokeWidth={view==='settings'?2.5:2} /><span className="text-[10px] font-bold">設定</span></button>
    </nav>
  );

  const HomeView = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayAmt = accountTrans.filter(t => t.date === todayStr && t.type === 'expense' && t.category !== '投資').reduce((a,c) => a + Number(c.amount), 0);
    const monthSavings = monthIncome - monthExpense;

    return (
      <div className="space-y-6 pb-24 animate-fade-in">
        <div className="flex justify-between items-start pt-2">
          <div className="flex-1 flex items-center gap-4">
            <div onClick={() => setView('settings')} className="cursor-pointer">
              {userAvatar ? (
                <img src={userAvatar} alt="Avatar" className="w-14 h-14 rounded-full object-cover border-2 border-stone-100 shadow-sm" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-stone-100 flex items-center justify-center text-2xl">😊</div>
              )}
            </div>
            
            <div>
              <div className="mb-1">
                <span className={`inline-block px-2 py-0.5 ${isDark ? 'bg-stone-800 text-stone-300' : 'bg-stone-100 text-stone-500'} rounded-full text-[10px] font-bold tracking-wider`}>{motivationTag}</span>
              </div>
              
              <div className="relative inline-block group">
                <button onClick={() => setShowAccountModal(true)} className={`flex items-center gap-2 text-xl font-serif font-bold ${textMain} hover:opacity-70 transition-opacity`}>
                  {currentAccount.name}
                  <ChevronDown size={18} className="text-stone-400" />
                </button>
              </div>
              <p className={`text-[10px] ${textSub} font-sans tracking-[0.2em] font-bold uppercase`}>{userName}</p>
            </div>
          </div>
          
          {showNotification && (
            <div className={`p-3 rounded-2xl rounded-tr-sm max-w-[140px] shadow-sm border relative mt-2 flex-shrink-0 ${isDark ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-200'}`}>
              <button onClick={() => setShowNotification(false)} className={`absolute -top-2 -right-2 rounded-full p-1 ${isDark ? 'bg-stone-700 text-stone-300' : 'bg-stone-100 text-stone-400'}`}><X size={10}/></button>
              <p className={`text-xs leading-relaxed font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>{dailyQuote}</p>
            </div>
          )}
        </div>

        <div className={`rounded-3xl p-6 shadow-sm border relative overflow-hidden group ${bgAccent} ${isDark ? 'border-stone-700' : 'border-[#EBE5D9]'}`}>
          {budgetAlert && <div className="absolute top-12 right-4 animate-bounce bg-red-100 text-red-500 text-xs px-2 py-1 rounded-full shadow-sm"><Bell size={10} className="mr-1 inline"/>預算告急</div>}
          <button onClick={() => { setEditBudgetValue(currentBudget); setIsEditingBudget(true); }} className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-stone-400 hover:text-stone-800 hover:bg-white transition-all z-10"><Edit2 size={16} /></button>
          <div className={`text-xs font-bold tracking-widest uppercase mb-1 ${isDark ? 'text-stone-400' : 'text-stone-400'}`}>本月預算</div>
          <div className="flex items-baseline gap-1 mb-4">
            <span className={`text-3xl font-sans font-black tracking-tight ${textMain}`}>{currentSymbol} {budgetLeft.toLocaleString()}</span>
            <span className={`text-sm font-sans font-bold ${textSub}`}>/ {currentBudget.toLocaleString()}</span>
          </div>
          <div className="h-3 bg-white/50 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-1000 ${budgetAlert ? 'bg-red-400' : 'bg-stone-800'}`} style={{ width: `${currentBudget > 0 ? Math.min(((currentBudget - budgetLeft) / currentBudget) * 100, 100) : 0}%` }}></div>
          </div>
          <div className={`flex justify-between mt-2 text-xs font-bold ${textSub}`}>
            <span>已支 {currentSymbol} {(currentBudget - budgetLeft).toLocaleString()}</span>
            <span>{currentBudget > 0 ? (budgetLeft/currentBudget*100).toFixed(0):0}% Left</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className={`p-4 rounded-2xl border shadow-[0_2px_8px_rgba(0,0,0,0.02)] ${bgCard}`}>
             <div className="flex items-center gap-1.5 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-stone-500"></div><span className={`text-[10px] font-bold uppercase ${textSub}`}>今日消費</span></div>
             <div className={`text-xl font-sans font-black tracking-tight ${textMain}`}>{currentSymbol} {todayAmt.toLocaleString()}</div>
          </div>
          <div className={`p-4 rounded-2xl border shadow-[0_2px_8px_rgba(0,0,0,0.02)] ${bgCard}`}>
             <div className="flex items-center gap-1.5 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div><span className={`text-[10px] font-bold uppercase ${textSub}`}>本月存錢</span></div>
             <div className={`text-xl font-sans font-black tracking-tight ${monthSavings >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
               {monthSavings >= 0 ? '+' : ''}{currentSymbol} {monthSavings.toLocaleString()}
             </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4 px-1">
            <h2 className={`font-bold text-lg flex items-center gap-2 ${textMain}`}><List size={18} /> 近期紀錄</h2>
            <button className={`text-xs font-bold ${textSub}`}>查看全部</button>
          </div>
          <div className="space-y-3">
            {accountTrans.slice(0, 5).map(t => (
              <div key={t.id} className={`p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] border flex justify-between items-center group ${bgCard}`}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${categoryConfig[t.category]?.color || 'bg-gray-100 text-gray-500'}`}>{categoryConfig[t.category]?.icon || <Sparkles size={18}/>}</div>
                  <div><div className={`font-bold text-sm ${textMain}`}>{t.category}</div><div className={`text-xs ${textSub}`}>{t.date} {t.note && `• ${t.note}`}</div></div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-sans font-black text-lg ${t.type === 'income' || t.category === '投資' ? 'text-emerald-500' : textMain}`}>
                    {t.type === 'income' ? '+' : '-'} {currentSymbol} {t.amount}
                  </span>
                  <button onClick={() => handleDelete(t.id)} className="text-stone-300 hover:text-red-500"><Trash2 size={16}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const AddView = () => (
    <div className="h-full flex flex-col pt-2 animate-slide-up">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => setView('home')} className={`p-2 rounded-full shadow-sm ${bgCard}`}><X size={20} className={textMain}/></button>
        <h2 className={`font-bold ${textMain}`}>記一筆 ({currentAccount.name})</h2>
        <div className="w-9"></div> 
      </div>
      <div className={`rounded-3xl p-6 shadow-sm border flex-1 overflow-y-auto ${bgCard}`}>
        <div className="text-center mb-8">
           <div className={`inline-flex p-1 rounded-xl mb-6 ${isDark ? 'bg-stone-800' : 'bg-stone-100'}`}>
             <button onClick={() => setNewTrans({...newTrans, type: 'expense'})} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${newTrans.type === 'expense' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-400'}`}>支出</button>
             <button onClick={() => setNewTrans({...newTrans, type: 'income'})} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${newTrans.type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}>收入</button>
           </div>
           <div className="flex justify-center items-baseline gap-1">
             <span className={`text-4xl font-sans font-black ${textMain}`}>{currentSymbol}</span>
             <input type="number" placeholder="0" className={`text-6xl font-sans font-black bg-transparent focus:outline-none min-w-[2ch] max-w-[250px] text-center ${textMain} placeholder-stone-200`} value={newTrans.amount} onChange={e => setNewTrans({...newTrans, amount: e.target.value})} autoFocus />
           </div>
        </div>
        <div className="flex gap-3 mb-6 bg-indigo-50 p-2 rounded-2xl items-center">
           <button onClick={() => fileInputRef.current?.click()} className="flex-shrink-0 w-12 h-12 bg-indigo-500 text-white rounded-xl flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors" disabled={isLoading}>{isLoading ? <RefreshCw className="animate-spin" size={20}/> : <Camera size={20} />}</button>
           <div className="flex-1 text-xs text-indigo-800 font-bold" onClick={() => fileInputRef.current?.click()}><span className="block text-indigo-400 font-normal mb-0.5 text-[10px] uppercase tracking-wider">AI Scan</span>點擊拍照，自動辨識記帳！</div>
           <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
        </div>
        <div className="mb-6"><label className="text-xs font-bold text-stone-400 mb-3 block tracking-wider uppercase">選擇類別</label><div className="grid grid-cols-4 gap-3">{getCategories(newTrans.type).map(cat => (<button key={cat} onClick={() => setNewTrans({...newTrans, category: cat})} className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all ${newTrans.category === cat ? 'border-stone-800 bg-stone-50 scale-105 shadow-sm' : 'border-transparent hover:bg-stone-50'}`}><div className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 ${newTrans.category === cat ? 'bg-stone-800 text-white' : categoryConfig[cat]?.color || 'bg-gray-100 text-gray-500'}`}>{categoryConfig[cat]?.icon}</div><span className={`text-xs font-bold ${newTrans.category === cat ? textMain : 'text-stone-400'}`}>{cat}</span></button>))}</div></div>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-xs font-bold text-stone-400 mb-1 block">日期</label><input type="date" className={`w-full p-3 rounded-xl focus:outline-none font-sans font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newTrans.date} onChange={e => setNewTrans({...newTrans, date: e.target.value})}/></div>
            <div><label className="text-xs font-bold text-stone-400 mb-1 block">時間 (選填)</label><div className="relative"><input type="time" className={`w-full p-3 rounded-xl focus:outline-none font-sans font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newTrans.time} onChange={e => setNewTrans({...newTrans, time: e.target.value})}/><Clock size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" /></div></div>
          </div>
          <div><label className="text-xs font-bold text-stone-400 mb-1 block">備註</label><input type="text" placeholder="寫點什麼..." className={`w-full p-3 rounded-xl focus:outline-none font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newTrans.note} onChange={e => setNewTrans({...newTrans, note: e.target.value})}/></div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">{['☕ 拿鐵', '🍱 便當', '🚇 捷運', '🧋 手搖'].map(item => (<button key={item} type="button" onClick={() => setNewTrans({...newTrans, note: item.split(' ')[1]})} className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold ${isDark ? 'bg-stone-800 text-stone-300 hover:bg-stone-700' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}>{item}</button>))}</div>
          <div className="mt-8 pt-4 border-t border-stone-100">
             <h3 className="text-xs font-bold text-stone-400 mb-3 block tracking-wider uppercase">今日已記帳</h3>
             <div className="space-y-2">
               {transactions.filter(t => t.date === new Date().toISOString().split('T')[0]).length === 0 ? <p className="text-xs text-stone-300 text-center py-2">今天還沒有紀錄喔</p> : 
                 transactions.filter(t => t.date === new Date().toISOString().split('T')[0]).slice(0, 3).map(t => (
                   <div key={t.id} className={`flex justify-between items-center p-3 rounded-xl group ${isDark ? 'bg-stone-800' : 'bg-stone-50'}`}>
                     <div className="flex items-center gap-3"><div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${categoryConfig[t.category]?.color || 'bg-gray-100 text-gray-500'}`}>{categoryConfig[t.category]?.icon || <Sparkles size={14}/>}</div><div className={`text-sm font-bold ${textMain}`}>{t.category} <span className="text-stone-400 font-normal ml-1 text-xs">{t.note}</span></div></div>
                     <div className="flex items-center gap-2"><span className={`text-sm font-sans font-bold ${t.type === 'income' ? 'text-emerald-500' : textMain}`}>{t.amount}</span><button onClick={() => handleDelete(t.id)} className="text-stone-300 hover:text-red-500 p-1"><Trash2 size={14} /></button></div>
                   </div>
                 ))
               }
             </div>
          </div>
        </div>
        
        <button onClick={handleAdd} className="w-full py-4 bg-stone-800 text-white rounded-2xl font-bold text-lg shadow-lg mt-4">確認儲存</button>
      </div>
    </div>
  );

  const AddGoalView = () => (
    <div className="h-full flex flex-col pt-2 animate-slide-up">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => setView('goals')} className={`p-2 rounded-full shadow-sm ${bgCard}`}><ChevronLeft size={20} className={textMain}/></button>
        <h2 className={`font-bold ${textMain}`}>建立新夢想</h2>
        <div className="w-9"></div> 
      </div>
      <div className={`rounded-3xl p-6 shadow-sm border flex-1 overflow-y-auto ${bgCard}`}>
        <div className="space-y-6">
           <div>
             <label className="text-xs font-bold text-stone-400 mb-3 block tracking-wider uppercase">選擇類型</label>
             <div className="grid grid-cols-4 gap-3">
               <button onClick={() => setNewGoalData({...newGoalData, type: 'item'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'item' ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-stone-200 text-stone-400'}`}><Gift size={20} /><span className="text-[10px] font-bold">物品</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'travel'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'travel' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 text-stone-400'}`}><Plane size={20} /><span className="text-[10px] font-bold">旅遊</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'investment'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'investment' ? 'border-green-500 bg-green-50 text-green-700' : 'border-stone-200 text-stone-400'}`}><TrendingUp size={20} /><span className="text-[10px] font-bold">投資</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'home'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'home' ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-stone-200 text-stone-400'}`}><HomeIcon size={20} /><span className="text-[10px] font-bold">買房</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'car'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'car' ? 'border-zinc-500 bg-zinc-50 text-zinc-700' : 'border-stone-200 text-stone-400'}`}><Car size={20} /><span className="text-[10px] font-bold">買車</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'education'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'education' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-stone-200 text-stone-400'}`}><GraduationCap size={20} /><span className="text-[10px] font-bold">教育</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'love'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'love' ? 'border-pink-500 bg-pink-50 text-pink-700' : 'border-stone-200 text-stone-400'}`}><Heart size={20} /><span className="text-[10px] font-bold">結婚</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'digital'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'digital' ? 'border-gray-500 bg-gray-50 text-gray-700' : 'border-stone-200 text-stone-400'}`}><Smartphone size={20} /><span className="text-[10px] font-bold">3C</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'insurance'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'insurance' ? 'border-red-500 bg-red-50 text-red-700' : 'border-stone-200 text-stone-400'}`}><Shield size={20} /><span className="text-[10px] font-bold">保險</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'family'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'family' ? 'border-yellow-500 bg-yellow-50 text-yellow-700' : 'border-stone-200 text-stone-400'}`}><Users size={20} /><span className="text-[10px] font-bold">家庭</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'concert'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'concert' ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700' : 'border-stone-200 text-stone-400'}`}><Music size={20} /><span className="text-[10px] font-bold">展演</span></button>
               <button onClick={() => setNewGoalData({...newGoalData, type: 'other'})} className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${newGoalData.type === 'other' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-stone-200 text-stone-400'}`}><MoreHorizontal size={20} /><span className="text-[10px] font-bold">其他</span></button>
             </div>
           </div>
           
           <div className="space-y-4">
             <div><label className="text-xs font-bold text-stone-400 mb-1 block">目標名稱</label><input type="text" placeholder="例如：退休基金" className={`w-full p-3 rounded-xl outline-none font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newGoalData.name} onChange={(e) => setNewGoalData({...newGoalData, name: e.target.value})}/></div>
             <div><label className="text-xs font-bold text-stone-400 mb-1 block">目標金額</label><input type="number" placeholder="0" className={`w-full p-3 rounded-xl outline-none font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newGoalData.target} onChange={(e) => setNewGoalData({...newGoalData, target: e.target.value})}/></div>
             <div><label className="text-xs font-bold text-stone-400 mb-1 block">夢想圖片 (選填)</label><button onClick={() => goalImageInputRef.current?.click()} className="w-full h-32 border-2 border-dashed border-stone-200 rounded-xl flex flex-col items-center justify-center text-stone-400 hover:border-stone-400 hover:bg-stone-50 transition-colors overflow-hidden relative">{newGoalData.image ? (<img src={newGoalData.image} alt="Preview" className="w-full h-full object-cover" />) : (<><ImageIcon size={24} className="mb-2" /><span className="text-xs">點擊上傳圖片</span></>)}</button><input type="file" ref={goalImageInputRef} className="hidden" accept="image/*" onChange={handleGoalImageUpload}/></div>
           </div>
           
           <button onClick={handleAddGoal} className="w-full py-4 bg-stone-800 text-white rounded-2xl font-bold text-lg shadow-lg mt-4 mb-4">開始存錢</button>
        </div>
      </div>
    </div>
  );

  const StatsView = () => {
    const expenseTrans = accountTrans.filter(t => t.type === 'expense');
    const catTotal = {};
    expenseTrans.forEach(t => { catTotal[t.category] = (catTotal[t.category] || 0) + t.amount; });
    const sortedCats = Object.entries(catTotal).sort((a,b) => b[1] - a[1]);
    const maxCat = sortedCats[0]?.[1] || 1;

    const todayDate = new Date().toISOString().split('T')[0];
    const todayExpense = expenseTrans.filter(t => t.date === todayDate && t.category !== '投資').reduce((a,c) => a + c.amount, 0);
    const currentMonthExpense = expenseTrans.filter(t => t.category !== '投資').reduce((a,c) => a + c.amount, 0); 
    const monthInvestment = accountTrans.filter(t => t.date.startsWith(currentMonthStr) && t.category === '投資').reduce((a,c) => a + c.amount, 0);

    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const dailyData = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const amount = expenseTrans.filter(t => t.date === dateStr && t.category !== '投資').reduce((a,c) => a + c.amount, 0);
      return { day, amount, dateStr };
    });
    const maxDaily = Math.max(...dailyData.map(d => d.amount), 1);

    return (
      <div className="pb-24 animate-fade-in space-y-8">
         <h1 className={`text-2xl font-serif font-bold ${textMain} mt-2`}>消費報表</h1>
         
         <div className="bg-stone-800 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
            <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-white/5 rounded-full blur-xl"></div>
            <div className="relative z-10"><div className="flex items-center gap-2 text-stone-400 mb-2"><Calendar size={14} /><span className="text-[10px] font-bold tracking-widest uppercase">今日消費 (不含投資)</span></div><div className="text-4xl font-sans font-black mb-4">{currentSymbol} {todayExpense.toLocaleString()}</div><div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs text-stone-300 font-medium"><TrendingUp size={12} /><span>本月已累積 {currentSymbol} {currentMonthExpense.toLocaleString()}</span></div></div>
         </div>

         <div className={`p-6 rounded-3xl border shadow-sm flex items-center justify-between ${bgCard}`}>
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600"><BarChart3 size={20}/></div>
               <div><h3 className={`font-bold text-sm ${textMain}`}>本月投資規劃</h3><p className="text-xs text-stone-400 mt-0.5">累積投入資產</p></div>
            </div>
            <div className="text-xl font-sans font-black text-indigo-600">{currentSymbol} {monthInvestment.toLocaleString()}</div>
         </div>

         <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
            <h3 className={`text-sm font-bold mb-6 flex items-center gap-2 ${textSub}`}><BarChart3 size={16}/> 本月消費趨勢</h3>
            <div className="flex items-end justify-between h-32 gap-1">
              {dailyData.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                  {d.amount > 0 && <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-stone-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">{currentSymbol}{d.amount}</div>}
                  <div className={`w-full rounded-t-sm transition-all ${d.amount > 0 ? 'bg-stone-400 hover:bg-stone-600' : 'bg-stone-200'}`} style={{ height: `${(d.amount / maxDaily) * 100}%`, minHeight: d.amount > 0 ? '4px' : '0' }}></div>
                  {i % 5 === 0 && <span className="text-[9px] text-stone-400">{d.day}</span>}
                </div>
              ))}
            </div>
         </div>
         
         <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
            <h3 className={`text-sm font-bold mb-6 flex items-center gap-2 ${textSub}`}><Calendar size={16}/> 消費日曆</h3>
            <div className="grid grid-cols-7 gap-2 mb-2">{['S','M','T','W','T','F','S'].map((d, i) => <div key={i} className="text-center text-xs text-stone-300 font-bold">{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-2">
              {dailyData.map(d => (
                <div key={d.day} className={`aspect-square rounded-xl flex flex-col items-center justify-center border ${d.amount > 0 ? 'border-stone-800 bg-stone-50' : 'border-transparent'}`}>
                  <span className={`text-[10px] font-bold ${d.amount > 0 ? (isDark ? 'text-stone-200' : 'text-stone-800') : 'text-stone-300'}`}>{d.day}</span>
                  {d.amount > 0 && <span className="text-[8px] text-stone-500 font-sans tracking-tighter">{d.amount > 999 ? `${(d.amount/1000).toFixed(1)}k` : d.amount}</span>}
                </div>
              ))}
            </div>
         </div>

         <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
            <h3 className={`text-sm font-bold text-stone-600 mb-6 flex items-center gap-2 ${textSub}`}><PieChart size={16}/> 分類排行</h3>
            <div className="space-y-4">
              {sortedCats.slice(0, 5).map(([cat, amount], index) => (
                <div key={cat} className="relative">
                  <div className="flex justify-between text-xs mb-1 relative z-10"><span className={`font-bold flex items-center gap-2 ${textMain}`}><span className="w-4 h-4 bg-stone-100 rounded text-[9px] flex items-center justify-center text-stone-500 font-black">{index + 1}</span>{cat}</span><span className={`font-sans font-bold ${textMain}`}>{currentSymbol} {amount.toLocaleString()}</span></div>
                  <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${categoryConfig[cat]?.color.split(' ')[0].replace('bg-', 'bg-') || 'bg-stone-800'}`} style={{ width: `${(amount / maxCat) * 100}%` }}></div></div>
                </div>
              ))}
            </div>
         </div>
      </div>
    );
  };

  const AccountModal = () => (
    <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-6">
      <div className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-6 animate-slide-up ${bgCard}`}>
        <div className="flex justify-between items-center"><h3 className={`text-lg font-bold ${textMain}`}>切換 / 新增帳戶</h3><button onClick={() => setShowAccountModal(false)} className={`p-1 rounded-full ${isDark ? 'bg-stone-800 text-stone-400' : 'bg-stone-100 text-stone-500'}`}><X size={20}/></button></div>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {accounts.map(acc => (
            <div key={acc.id} className="flex items-center gap-2">
              <button onClick={() => { setCurrentAccountId(acc.id); setShowAccountModal(false); }} className={`flex-1 p-3 rounded-xl flex justify-between items-center border ${currentAccountId === acc.id ? 'border-stone-800 bg-stone-50 text-stone-900' : 'border-stone-100 text-stone-500 hover:bg-stone-50'}`}>
                <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-xs font-bold text-stone-600">$</div><span className="font-bold">{acc.name}</span></div>
                {currentAccountId === acc.id && <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>}
              </button>
              <button onClick={() => handleDeleteAccount(acc.id)} className="p-3 rounded-xl border border-stone-100 text-stone-300 hover:bg-red-50 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div className={`border-t pt-4 ${isDark ? 'border-stone-700' : 'border-stone-100'}`}>
          <label className="text-xs font-bold text-stone-400 mb-2 block uppercase">新增帳戶</label>
          <div className="flex gap-2 mb-2"><input type="text" placeholder="帳戶名稱" className={`flex-1 p-2 rounded-lg text-sm font-bold outline-none ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-800'}`} value={newAccountData.name} onChange={e => setNewAccountData({...newAccountData, name: e.target.value})} /></div>
          <button onClick={handleAddAccount} className="w-full py-3 bg-stone-800 text-white rounded-xl font-bold shadow-lg">建立帳戶</button>
        </div>
      </div>
    </div>
  );

  const RecurringView = () => (
    <div className="pb-24 animate-fade-in space-y-6 relative">
      <div className="flex justify-between items-center mt-2">
        <div>
          <h1 className={`text-2xl font-serif font-bold ${textMain}`}>固定收支設定</h1>
          <p className="text-xs text-stone-400 font-bold tracking-wider uppercase mt-1">每月自動記帳</p>
        </div>
        <button onClick={() => setShowAddRecurringModal(true)} className="text-stone-800 hover:text-stone-500 bg-stone-100 p-2 rounded-full">
          <Plus size={24}/>
        </button>
      </div>
      <div className="grid gap-3">
        {recurringItems.map(item => (
          <div key={item.id} className={`p-4 rounded-2xl border shadow-sm flex justify-between items-center ${bgCard}`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold ${item.type === 'expense' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                {item.day}<span className="text-[10px] ml-0.5">日</span>
              </div>
              <div>
                <div className={`font-bold ${textMain}`}>{item.name}</div>
                <div className="text-xs text-stone-400 mt-0.5">每月自動{item.type === 'expense' ? '扣款' : '入帳'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`font-sans font-black text-lg ${item.type === 'expense' ? textMain : 'text-emerald-600'}`}>
                {item.type === 'expense' ? '-' : '+'} {item.amount}
              </span>
              <button onClick={() => handleDeleteRecurring(item.id)} className="p-2 text-stone-300 hover:text-red-500">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {/* Fixed Recurring Modal Structure */}
      {showAddRecurringModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-slide-up space-y-5 ${bgCard}`}>
            <div className="flex justify-between items-center">
              <h3 className={`text-lg font-bold ${textMain}`}>新增固定收支</h3>
              <button onClick={() => setShowAddRecurringModal(false)} className="p-1 bg-stone-100 rounded-full text-stone-500"><X size={20}/></button>
            </div>
            <div className="space-y-4">
              <div className={`flex p-1 rounded-xl ${isDark ? 'bg-stone-800' : 'bg-stone-100'}`}>
                <button onClick={() => setNewRecurringData({...newRecurringData, type: 'expense', category: '固定支出'})} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${newRecurringData.type === 'expense' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-400'}`}>固定支出</button>
                <button onClick={() => setNewRecurringData({...newRecurringData, type: 'income', category: '固定收入'})} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${newRecurringData.type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}>固定收入</button>
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400 mb-1 block">項目名稱</label>
                <input type="text" placeholder="項目名稱" className={`w-full p-3 rounded-xl outline-none font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newRecurringData.name} onChange={(e) => setNewRecurringData({...newRecurringData, name: e.target.value})}/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-400 mb-1 block">金額</label>
                  <input type="number" className={`w-full p-3 rounded-xl outline-none font-bold ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newRecurringData.amount} onChange={(e) => setNewRecurringData({...newRecurringData, amount: e.target.value})}/>
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-400 mb-1 block">每月執行日</label>
                  <div className="relative">
                    <input type="number" min="1" max="31" className={`w-full p-3 rounded-xl outline-none font-bold text-center ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-700'}`} value={newRecurringData.day} onChange={(e) => setNewRecurringData({...newRecurringData, day: Number(e.target.value)})}/>
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-bold">號</span>
                  </div>
                </div>
              </div>
              <button onClick={handleAddRecurring} className="w-full py-3 bg-stone-800 text-white rounded-xl font-bold shadow-lg">設定完成</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const GoalsView = () => (
    <div className="pb-24 animate-fade-in space-y-6 relative">
      <div className="flex justify-between items-center mt-2"><h1 className={`text-2xl font-serif font-bold ${textMain}`}>存錢目標</h1><button onClick={() => setView('add-goal')} className="text-stone-800 hover:text-stone-500 bg-stone-100 p-2 rounded-full"><Plus size={24}/></button></div>
      <div className="grid gap-4">
        {goals.map(goal => {
          const progress = Math.min((goal.current / goal.target) * 100, 100);
          const remaining = goal.target - goal.current;
          const isAchieved = remaining <= 0;

          return (
            <div key={goal.id} className={`rounded-3xl border shadow-sm overflow-hidden flex flex-col relative ${bgCard}`}>
               {/* 修正刪除按鈕：打開確認視窗 */}
               <button 
                 onClick={(e) => { e.stopPropagation(); confirmDeleteGoal(goal.id); }} 
                 className="absolute top-3 right-3 z-50 p-2 bg-white/90 backdrop-blur-sm rounded-full text-stone-400 hover:text-red-500 shadow-sm transition-colors cursor-pointer"
               >
                 <Trash2 size={16} />
               </button>

               {goal.image && (<div className="h-32 w-full bg-stone-200 relative"><img src={goal.image} alt="Dream" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div></div>)}
               <div className="p-5 flex flex-col gap-4">
                  <div className={`flex justify-between items-start ${!goal.image ? 'pr-10' : ''}`}>
                      <div className="flex gap-3"><div className={`w-12 h-12 ${goal.image ? 'bg-white/90 -mt-10 shadow-md relative z-10' : 'bg-[#FBF7F0]'} rounded-2xl flex items-center justify-center text-2xl shadow-inner`}>{goal.type === 'travel' ? '✈️' : goal.type === 'home' ? '🏠' : goal.type === 'car' ? '🚗' : goal.type === 'education' ? '🎓' : goal.type === 'love' ? '💍' : goal.type === 'digital' ? '📱' : goal.type === 'game' ? '🎮' : goal.type === 'investment' ? '📈' : goal.type === 'insurance' ? '🛡️' : goal.type === 'family' ? '👶' : goal.type === 'concert' ? '🎵' : goal.type === 'other' ? '🟢' : '🎁'}</div><div><h3 className={`font-bold ${textMain}`}>{goal.name}</h3><p className="text-xs text-stone-400 mt-0.5 font-sans font-bold">目標: ${goal.target.toLocaleString()}</p></div></div>
                      <div className="text-right"><span className={`block font-sans font-black text-lg ${textMain}`}>${goal.current.toLocaleString()}</span></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-stone-400 mb-1 font-bold">
                      <span className="text-emerald-500">+${goal.current.toLocaleString()} ({progress.toFixed(0)}%)</span>
                      {isAchieved ? 
                        <span className="text-emerald-500 flex items-center gap-1"><CheckCircle2 size={12}/> 已達標！超額 ${Math.abs(remaining).toLocaleString()}</span> : 
                        <span className="text-red-500">還差 ${remaining.toLocaleString()}</span>
                      }
                    </div>
                    <div className="h-4 bg-stone-100 rounded-full overflow-hidden p-0.5"><div className="h-full bg-gradient-to-r from-teal-200 to-teal-400 rounded-full shadow-sm transition-all duration-1000" style={{ width: `${progress}%` }}></div></div>
                  </div>
                  <button onClick={() => openDepositModal(goal.id)} className="w-full py-2 rounded-xl border border-stone-200 text-stone-500 text-xs font-bold hover:bg-stone-50 flex items-center justify-center gap-1" type="button"><Plus size={12} /> 存入一筆</button>
               </div>
            </div>
          );
        })}
      </div>
      
      {showDepositModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-6">
          <div className={`w-full max-w-xs rounded-3xl p-6 shadow-2xl animate-slide-up space-y-4 ${bgCard}`}>
            <h3 className={`text-lg font-bold text-center ${textMain}`}>存入夢想基金</h3>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">$</span>
              <input 
                ref={depositInputRef}
                type="number" 
                placeholder="輸入金額"
                className={`w-full pl-7 p-3 rounded-xl font-bold focus:outline-none text-xl text-center ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-800'}`}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowDepositModal(false)} className="flex-1 py-3 text-stone-400 font-bold text-sm" type="button">取消</button>
              <button onClick={handleDeposit} className="flex-1 py-3 bg-stone-800 text-white rounded-xl font-bold shadow-lg flex items-center justify-center gap-2" type="button"><Save size={18}/> 存入</button>
            </div>
          </div>
        </div>
      )}

      {/* 確認刪除 Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-[70] flex items-center justify-center p-6">
          <div className={`w-full max-w-xs rounded-3xl p-6 shadow-2xl animate-slide-up space-y-4 ${bgCard}`}>
            <div className="flex flex-col items-center text-center">
               <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-3"><AlertTriangle size={24} /></div>
               <h3 className={`text-lg font-bold ${textMain}`}>確定要刪除嗎？</h3>
               <p className="text-xs text-stone-400 mt-1">刪除後無法復原喔</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-3 text-stone-400 font-bold text-sm">保留</button>
              <button onClick={executeDeleteGoal} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg hover:bg-red-600 transition-colors">刪除目標</button>
            </div>
          </div>
        </div>
      )}
      
      {showCelebration && <CelebrationOverlay />}
    </div>
  );

  const SettingsView = () => (
    <div className="pb-24 animate-fade-in space-y-6">
       <h1 className={`text-2xl font-serif font-bold ${textMain} mt-2`}>設定</h1>
       
       {/* Profile Settings (Merged) */}
       <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
           <label className="text-xs font-bold text-stone-400 mb-4 block tracking-wider uppercase">個人資料</label>
           <div className="flex items-center gap-4">
             <div className="relative w-16 h-16 group cursor-pointer">
               {userAvatar ? (
                 <img src={userAvatar} alt="Avatar" className="w-full h-full rounded-full object-cover border-2 border-stone-100" />
               ) : (
                 <div className="w-full h-full rounded-full bg-stone-100 flex items-center justify-center text-2xl">😊</div>
               )}
               <button onClick={() => avatarInputRef.current?.click()} className="absolute bottom-0 right-0 bg-stone-800 text-white p-1.5 rounded-full shadow-md hover:scale-110 transition-transform"><Edit2 size={12}/></button>
               <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={handleAvatarUpload} />
             </div>
             <div className="flex-1">
               <label className="text-[10px] text-stone-400 font-bold mb-1 block">暱稱</label>
               <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} className={`w-full text-lg font-bold border-b-2 border-transparent focus:border-stone-800 focus:outline-none bg-transparent transition-colors ${textMain}`} />
             </div>
           </div>
           <p className="text-[10px] text-stone-400 mt-3">上傳的頭貼將會出現在 App 的開場動畫中喔！</p>
       </div>

       {/* Theme Toggle */}
       <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
           <label className="text-xs font-bold text-stone-400 mb-4 block tracking-wider uppercase">風格選擇</label>
           <div className={`flex p-1 rounded-xl ${isDark ? 'bg-stone-800' : 'bg-stone-100'}`}>
             <button onClick={() => setTheme('light')} className={`flex-1 py-2 flex items-center justify-center gap-2 rounded-lg text-xs font-bold transition-all ${theme === 'light' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-400'}`}><Sun size={16}/> 晨曦白</button>
             <button onClick={() => setTheme('dark')} className={`flex-1 py-2 flex items-center justify-center gap-2 rounded-lg transition-all text-xs font-bold ${theme === 'dark' ? 'bg-stone-600 text-white shadow-sm' : 'text-stone-400'}`}><Moon size={16}/> 星空黑</button>
           </div>
       </div>

       {/* API Key */}
       <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}>
           <label className="text-xs font-bold text-stone-400 mb-2 block tracking-wider uppercase">Google Gemini API Key</label>
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center"><Key size={20} /></div>
             <input type="text" value={userApiKey} onChange={(e) => setUserApiKey(e.target.value)} className={`flex-1 text-sm font-bold border-b-2 border-transparent focus:border-indigo-500 focus:outline-none bg-transparent py-2 ${textMain}`} placeholder="貼上你的 API Key" />
           </div>
           <p className="text-[10px] text-stone-400 mt-2">填入 Key 才能使用 AI 記帳與每日語錄喔！</p>
       </div>

       {/* Data Management */}
       <div className={`p-6 rounded-3xl border shadow-sm ${bgCard}`}><label className="text-xs font-bold text-stone-400 mb-4 block tracking-wider uppercase">資料管理</label><button onClick={() => { if(window.confirm('確定要清除所有資料嗎？此動作無法復原。')) { localStorage.clear(); window.location.reload(); } }} className="w-full py-3 border border-red-100 text-red-500 rounded-xl font-bold hover:bg-red-50 transition-colors flex items-center justify-center gap-2"><Trash2 size={16} /> 重置所有資料</button></div>
       <div className="text-center text-xs text-stone-300 py-4">Pocketo v2.3 • Made with AI</div>
    </div>
  );

  return (
    <div className={`min-h-screen font-sans flex justify-center selection:bg-stone-200 ${bgMain} ${textMain}`}>
      <div className="w-full max-w-md min-h-screen relative flex flex-col shadow-2xl overflow-hidden transition-colors duration-300">
        {showSplash && <SplashScreen />}
        
        <main className="flex-1 p-6 overflow-y-auto scrollbar-hide">
          {view === 'home' && HomeView()}
          {view === 'add' && AddView()} 
          {view === 'stats' && StatsView()}
          {view === 'goals' && GoalsView()}
          {view === 'settings' && SettingsView()}
          {view === 'recurring' && RecurringView()}
          {view === 'add-goal' && AddGoalView()}
        </main>

        {view !== 'add' && view !== 'add-goal' && Navbar()}
        
        {/* Account Modal */}
        {showAccountModal && AccountModal()}
        
        {/* 預算編輯 Modal */}
        {isEditingBudget && (
           <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-6">
              <div className={`w-full max-w-xs rounded-3xl p-6 shadow-2xl animate-slide-up space-y-4 ${bgCard}`}>
                  <h3 className={`text-lg font-bold text-center ${textMain}`}>修改{currentAccount.name}預算</h3>
                  <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold">$</span>
                      <input 
                        type="number" 
                        className={`w-full pl-7 p-3 rounded-xl font-bold focus:outline-none text-xl text-center ${isDark ? 'bg-stone-800 text-white' : 'bg-stone-50 text-stone-800'}`}
                        value={editBudgetValue}
                        onChange={(e) => setEditBudgetValue(e.target.value)}
                        autoFocus
                      />
                  </div>
                  <div className="flex gap-2">
                      <button onClick={() => setIsEditingBudget(false)} className="flex-1 py-3 text-stone-400 font-bold text-sm">取消</button>
                      <button onClick={handleUpdateBudget} className="flex-1 py-3 bg-stone-800 text-white rounded-xl font-bold shadow-lg">儲存</button>
                  </div>
              </div>
           </div>
        )}

        {isLoading && <div className="absolute inset-0 bg-white/80 z-[70] flex flex-col items-center justify-center"><Sparkles className="animate-spin"/><p>AI Processing...</p></div>}
      </div>
      <style>{`
        @keyframes spin-slow { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 8s linear infinite; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-up-fade { animation: slide-up-fade 1s ease-out forwards; opacity: 0; }
        @keyframes shake-delay { 0%, 80% { transform: rotate(0); } 85% { transform: rotate(-10deg); } 90% { transform: rotate(10deg); } 95% { transform: rotate(-5deg); } 100% { transform: rotate(0); } }
        .animate-shake-delay { animation: shake-delay 2.5s ease-in-out infinite; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .animate-fade-in { animation: fadeIn 0.5s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default BookkeepingApp;